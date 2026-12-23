// server/index.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const yts = require('yt-search');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
// Setup Socket.io ให้ยอมรับ Connection จากทุกที่ (CORS)
const io = new Server(server, {
    cors: {
        origin: "*", // ยอมรับทุก IP ในวง LAN
        methods: ["GET", "POST"]
    }
});

// --- Memory ชั่วคราว (เก็บคิวเพลงไว้ที่ Server เลย มือถือเครื่องไหนเข้าก็เห็นเหมือนกัน) ---
let globalQueue = [];
let currentPlaying = null;
const stageSockets = new Set(); // จอร้องแยกที่เปิดอยู่ (?view=stage)
let playerState = { isPlaying: false, volume: 100 }; // สถานะล่าสุดจากจอที่เล่นจริง (ไว้ส่งให้รีโมตที่เพิ่งเข้ามา)

// --- กันยิง YouTube รัวๆ (ใช้ร่วมกันทุกเครื่อง) ---
const SEARCH_CACHE_TTL = 60 * 60 * 1000; // คำเดิมภายใน 1 ชม. ใช้ผลเดิม
const SEARCH_CACHE_MAX = 200;
const YOUTUBE_MIN_GAP = 1500; // เว้นระยะระหว่างการยิงแต่ละครั้ง (ms)
const searchCache = new Map(); // keyword -> { videos, expires }
const pendingSearches = new Map(); // keyword -> Promise (คำเดียวกันที่กำลังค้นหาอยู่ ให้รอผลร่วมกัน)
let nextYoutubeAt = 0;

async function fetchVideos(keyword) {
    const now = Date.now();
    const startAt = Math.max(now, nextYoutubeAt);
    nextYoutubeAt = startAt + YOUTUBE_MIN_GAP; // จองคิวไว้เลย คนถัดไปจะได้ต่อท้าย
    if (startAt > now) await new Promise(resolve => setTimeout(resolve, startAt - now));

    // Search: ชื่อเพลง + คำว่า karaoke (ตามสูตรพี่วาว)
    const r = await yts(keyword + " karaoke");
    // กรองเอาเฉพาะ Video และตัดมาแค่ 10-20 อันพอ (ประหยัดแรม)
    const videos = r.videos.slice(0, 20).map(v => ({
        id: v.videoId,
        title: v.title,
        thumbnail: v.thumbnail,
        duration: v.timestamp
    }));
    if (videos.length > 0) {
        searchCache.delete(keyword);
        searchCache.set(keyword, { videos, expires: Date.now() + SEARCH_CACHE_TTL });
        if (searchCache.size > SEARCH_CACHE_MAX) searchCache.delete(searchCache.keys().next().value);
    }
    return videos;
}

function searchVideos(keyword) {
    const cached = searchCache.get(keyword);
    if (cached && cached.expires > Date.now()) return Promise.resolve(cached.videos);
    if (!pendingSearches.has(keyword)) {
        pendingSearches.set(keyword, fetchVideos(keyword).finally(() => pendingSearches.delete(keyword)));
    }
    return pendingSearches.get(keyword);
}

// --- API สำหรับค้นหาเพลง ---
app.get('/api/search', async (req, res) => {
    try {
        const keyword = String(req.query.q || '').trim().replace(/\s+/g, ' ').toLowerCase();
        if (!keyword) return res.json([]);
        res.json(await searchVideos(keyword));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Search failed' });
    }
});

// --- Socket.io Logic (Real-time Communication) ---
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // 1. พอใครเข้ามาใหม่ ส่ง State ปัจจุบันไปให้ดู (Sync ข้อมูล)
    socket.emit('sync-state', { queue: globalQueue, current: currentPlaying, stageCount: stageSockets.size, playerState });

    // 2. รับคำสั่ง "เพิ่มเพลง" จากมือถือ
    socket.on('add-to-queue', (video) => {
        // ใส่ qid ไว้ระบุแต่ละรายการในคิว (เพลงเดียวกันอาจถูกจองซ้ำได้)
        globalQueue.push({ ...video, qid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` });
        // กระจายบอกทุกเครื่องว่า "เฮ้ย คิวอัปเดตนะ"
        io.emit('update-queue', globalQueue);
    });

    // 3. รับคำสั่ง "เล่นเพลงถัดไป" (จาก Player หรือกดข้าม)
    //    endedQid = เพลงที่จบเอง -> ถ้าไม่ใช่เพลงปัจจุบันแล้ว แปลว่ามีจออื่นสั่งข้ามไปก่อน ให้เมิน (กันข้ามซ้ำ)
    socket.on('play-next', (payload) => {
        const endedQid = payload && payload.endedQid; // payload อาจเป็น null ได้ (socket.io แปลง undefined เป็น null)
        if (endedQid && currentPlaying && currentPlaying.qid !== endedQid) return;
        if (globalQueue.length > 0) {
            currentPlaying = globalQueue.shift(); // ดึงตัวแรกออก
            io.emit('play-video', currentPlaying); // สั่ง Player ให้เล่น
            io.emit('update-queue', globalQueue);  // อัปเดตคิวที่เหลือ
        } else {
            currentPlaying = null;
            playerState = { ...playerState, isPlaying: false };
            io.emit('stop-video'); // คิวหมดแล้ว
        }
    });
    
    // 4. รับคำสั่ง "ลบเพลงจากคิว"
    socket.on('remove-queue-item', (index) => {
        globalQueue.splice(index, 1);
        io.emit('update-queue', globalQueue);
    });

    // 5. รับคำสั่ง "สลับ/ย้ายตำแหน่งเพลงในคิว" (from -> to)
    socket.on('move-queue-item', (payload) => {
        const { from, to } = payload || {};
        const len = globalQueue.length;
        if (!Number.isInteger(from) || !Number.isInteger(to)) return;
        if (from < 0 || from >= len || to < 0 || to >= len || from === to) return;
        const [item] = globalQueue.splice(from, 1);
        globalQueue.splice(to, 0, item);
        io.emit('update-queue', globalQueue);
    });

    // 6. จอร้องแยก: ลงทะเบียน / หลุดออก -> บอกทุกเครื่องว่ามีจอร้องเปิดอยู่กี่จอ
    socket.on('register-stage', () => {
        stageSockets.add(socket.id);
        io.emit('stage-status', stageSockets.size);
    });
    socket.on('disconnect', () => {
        if (stageSockets.delete(socket.id)) io.emit('stage-status', stageSockets.size);
    });

    // 7. รีโมต play/pause/restart/เสียง -> ส่งต่อให้จอที่เล่นจริง, และส่งสถานะกลับไปให้จออื่นแสดงผล
    socket.on('player-control', (action) => {
        if (['toggle', 'play', 'pause', 'restart', 'vol-up', 'vol-down'].includes(action)) io.emit('player-control', action);
    });
    socket.on('player-state', (state) => {
        if (!state) return;
        const vol = Number(state.volume);
        playerState = {
            isPlaying: !!state.isPlaying,
            volume: Number.isFinite(vol) ? Math.max(0, Math.min(100, vol)) : playerState.volume
        };
        socket.broadcast.emit('player-state', playerState);
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => { // 0.0.0.0 สำคัญมาก เพื่อให้มือถือเห็น
    console.log(`🎤 Waw Karaoke Server running on port ${PORT}`);
});
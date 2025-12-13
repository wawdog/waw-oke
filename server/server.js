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

// --- API สำหรับค้นหาเพลง ---
app.get('/api/search', async (req, res) => {
    try {
        const keyword = req.query.q;
        // Search: ชื่อเพลง + คำว่า karaoke (ตามสูตรพี่วาว)
        const r = await yts(keyword + " karaoke");
        // กรองเอาเฉพาะ Video และตัดมาแค่ 10-20 อันพอ (ประหยัดแรม)
        const videos = r.videos.slice(0, 20).map(v => ({
            id: v.videoId,
            title: v.title,
            thumbnail: v.thumbnail,
            duration: v.timestamp
        }));
        res.json(videos);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Search failed' });
    }
});

// --- Socket.io Logic (Real-time Communication) ---
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // 1. พอใครเข้ามาใหม่ ส่ง State ปัจจุบันไปให้ดู (Sync ข้อมูล)
    socket.emit('sync-state', { queue: globalQueue, current: currentPlaying });

    // 2. รับคำสั่ง "เพิ่มเพลง" จากมือถือ
    socket.on('add-to-queue', (video) => {
        globalQueue.push(video);
        // กระจายบอกทุกเครื่องว่า "เฮ้ย คิวอัปเดตนะ"
        io.emit('update-queue', globalQueue);
    });

    // 3. รับคำสั่ง "เล่นเพลงถัดไป" (จาก Player หรือกดข้าม)
    socket.on('play-next', () => {
        if (globalQueue.length > 0) {
            currentPlaying = globalQueue.shift(); // ดึงตัวแรกออก
            io.emit('play-video', currentPlaying); // สั่ง Player ให้เล่น
            io.emit('update-queue', globalQueue);  // อัปเดตคิวที่เหลือ
        } else {
            currentPlaying = null;
            io.emit('stop-video'); // คิวหมดแล้ว
        }
    });
    
    // 4. รับคำสั่ง "ลบเพลงจากคิว"
    socket.on('remove-queue-item', (index) => {
        globalQueue.splice(index, 1);
        io.emit('update-queue', globalQueue);
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => { // 0.0.0.0 สำคัญมาก เพื่อให้มือถือเห็น
    console.log(`🎤 Waw Karaoke Server running on port ${PORT}`);
});
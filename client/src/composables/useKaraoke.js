// src/composables/useKaraoke.js
import { ref, computed } from 'vue';
import io from 'socket.io-client';
import axios from 'axios';

// 🤖 สูตรเด็ด: หา IP ของเครื่อง Server อัตโนมัติ!
// ไม่ต้องมานั่งแก้ localhost หรือ 192.168... อีกต่อไป
const hostname = window.location.hostname;
const SERVER_URL = `http://${hostname}:3000`;

// 📺 หน้านี้เป็น "จอร้องแยก" หรือเปล่า (เปิดด้วย ?view=stage)
const isStage = new URLSearchParams(window.location.search).get('view') === 'stage';
const STAGE_URL = `${window.location.origin}${window.location.pathname}?view=stage`;

const socket = io(SERVER_URL);

const queue = ref([]);
const currentVideo = ref(null);
const searchResults = ref([]);
const stageCount = ref(0);     // จำนวนจอร้องแยกที่เปิดอยู่
const isPlaying = ref(false);  // สถานะเล่น/หยุด (sync ระหว่างจอ)
const volume = ref(100);       // ระดับเสียงของจอที่เล่นจริง (0-100)

// 📱 จอเล็ก (มือถือ) = รีโมตอย่างเดียว ไม่เล่นวิดีโอ
const mobileQuery = window.matchMedia('(max-width: 768px)');
const isMobile = ref(mobileQuery.matches);
mobileQuery.addEventListener('change', (e) => { isMobile.value = e.matches; });

// จอนี้เป็นจอที่ "เล่นเสียง/วิดีโอจริง" หรือเปล่า
// - จอร้องแยก: เล่นเสมอ
// - มือถือ: ไม่เล่นเลย (เป็นรีโมต)
// - จอหลัก: เล่นเฉพาะตอนที่ไม่มีจอร้องแยกเปิดอยู่
const isOutput = computed(() => isStage || (!isMobile.value && stageCount.value === 0));

// --- ลงทะเบียน listener ครั้งเดียวพอ (ไม่ผูกกับ component) ---
socket.on('connect', () => {
    console.log('Connected to server:', SERVER_URL);
    if (isStage) socket.emit('register-stage');
});

socket.on('sync-state', (data) => {
    console.log('Syncing data...', data);
    queue.value = data.queue;
    currentVideo.value = data.current;
    stageCount.value = data.stageCount || 0;
    if (data.playerState && !isOutput.value) {
        isPlaying.value = !!data.playerState.isPlaying;
        volume.value = data.playerState.volume ?? volume.value;
    }
});

socket.on('update-queue', (newQueue) => {
    queue.value = newQueue;
});

socket.on('play-video', (video) => {
    currentVideo.value = video;
});

socket.on('stop-video', () => {
    currentVideo.value = null;
    isPlaying.value = false;
});

socket.on('stage-status', (count) => {
    stageCount.value = count;
});

socket.on('player-state', (state) => {
    // เชื่อสถานะจากจอที่เล่นจริงเท่านั้น
    if (isOutput.value) return;
    isPlaying.value = !!state.isPlaying;
    if (typeof state.volume === 'number') volume.value = state.volume;
});

let latestSearch = 0; // กันผลค้นหาเก่าที่ตอบช้ามาทับผลล่าสุด

export function useKaraoke() {

    const searchSong = async (keyword) => {
        const id = ++latestSearch;
        try {
            // ยิงไปที่ IP เดียวกับ Socket
            const res = await axios.get(`${SERVER_URL}/api/search`, { params: { q: keyword } });
            if (id === latestSearch) searchResults.value = res.data;
        } catch (e) {
            console.error("Search error:", e);
        }
    };

    const clearSearch = () => {
        latestSearch++; // ผลที่ยังค้างอยู่ ไม่ต้องเอามาแสดงแล้ว
        searchResults.value = [];
    };

    const addToQueue = (video) => {
        socket.emit('add-to-queue', video);
        clearSearch();
    };

    // endedQid: ใส่มาเมื่อเพลงจบเอง เพื่อกันหลายจอสั่งข้ามซ้ำ
    const playNext = (endedQid) => {
        if (typeof endedQid === 'string') socket.emit('play-next', { endedQid });
        else socket.emit('play-next');
    };

    const removeQueueItem = (index) => {
        socket.emit('remove-queue-item', index);
    }

    const moveQueueItem = (from, to) => {
        if (from === to || to < 0 || to >= queue.value.length) return;
        // ขยับในเครื่องก่อนเลยให้ลื่น แล้วค่อยให้ Server sync กลับมา
        const list = [...queue.value];
        const [item] = list.splice(from, 1);
        list.splice(to, 0, item);
        queue.value = list;
        socket.emit('move-queue-item', { from, to });
    }

    // --- รีโมตสั่งจอที่เล่นจริง (play/pause) ---
    const sendPlayerControl = (action) => socket.emit('player-control', action);
    const reportPlayerState = (playing, vol) => {
        isPlaying.value = playing;
        if (typeof vol === 'number') volume.value = vol;
        socket.emit('player-state', { isPlaying: playing, volume: volume.value });
    };
    const onPlayerControl = (cb) => {
        socket.on('player-control', cb);
        return () => socket.off('player-control', cb);
    };

    const openStage = () => {
        window.open(STAGE_URL, 'waw-oke-stage', 'popup,width=1280,height=720');
    };

    return {
        queue,
        currentVideo,
        searchResults,
        isPlaying,
        volume,
        isStage,
        isMobile,
        isOutput,
        stageCount,
        searchSong,
        clearSearch,
        addToQueue,
        playNext,
        removeQueueItem,
        moveQueueItem,
        sendPlayerControl,
        reportPlayerState,
        onPlayerControl,
        openStage,
        STAGE_URL,
        SERVER_URL // ส่งออกไปใช้เจน QR Code ได้ด้วย
    };
}

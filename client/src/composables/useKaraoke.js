// src/composables/useKaraoke.js
import { ref, onMounted } from 'vue';
import io from 'socket.io-client';
import axios from 'axios';

// 🤖 สูตรเด็ด: หา IP ของเครื่อง Server อัตโนมัติ!
// ไม่ต้องมานั่งแก้ localhost หรือ 192.168... อีกต่อไป
const hostname = window.location.hostname; 
const SERVER_URL = `http://${hostname}:3000`;

const socket = io(SERVER_URL);

const queue = ref([]);
const currentVideo = ref(null);
const searchResults = ref([]);

export function useKaraoke() {
    
    onMounted(() => {
        // พอเชื่อมต่อได้ ให้ขอข้อมูลล่าสุดทันที
        socket.on('connect', () => {
            console.log('Connected to server:', SERVER_URL);
        });

        socket.on('sync-state', (data) => {
            console.log('Syncing data...', data);
            queue.value = data.queue;
            currentVideo.value = data.current;
        });

        socket.on('update-queue', (newQueue) => {
            queue.value = newQueue;
        });

        socket.on('play-video', (video) => {
            currentVideo.value = video;
        });
    });

    const searchSong = async (keyword) => {
        try {
            // ยิงไปที่ IP เดียวกับ Socket
            const res = await axios.get(`${SERVER_URL}/api/search?q=${keyword}`);
            searchResults.value = res.data;
        } catch (e) {
            console.error("Search error:", e);
        }
    };

    const addToQueue = (video) => {
        socket.emit('add-to-queue', video);
        searchResults.value = []; 
    };

    const playNext = () => {
        socket.emit('play-next');
    };
    
    const removeQueueItem = (index) => {
        socket.emit('remove-queue-item', index);
    }

    return {
        queue,
        currentVideo,
        searchResults,
        searchSong,
        addToQueue,
        playNext,
        removeQueueItem,
        SERVER_URL // ส่งออกไปใช้เจน QR Code ได้ด้วย
    };
}
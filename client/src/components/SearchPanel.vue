<script setup>
import { ref } from 'vue';
import { useKaraoke } from '../composables/useKaraoke';
import QrcodeVue from 'qrcode.vue';

// ดึง SERVER_URL มาใช้ทำ QR Code (ใช้สูตร Auto Detect ที่เราคุยกันล่าสุด)
const { searchResults, searchSong, addToQueue, SERVER_URL } = useKaraoke();
const searchText = ref('');
const isSearching = ref(false);

// สร้างลิงก์ QR จาก SERVER_URL (เปลี่ยน port 3000 -> 5173)
const connectUrl = SERVER_URL.replace(':3000', ':5173');

const handleSearch = async () => {
  if (!searchText.value.trim()) return;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  
  isSearching.value = true;
  try { 
    await searchSong(searchText.value); 
  } finally { 
    isSearching.value = false; 
  }
}

const handleAddToQueue = (video) => {
  addToQueue(video);
  searchText.value = '';
}
</script>

<template>
  <div class="search-section">
    <div class="search-box">
      <input 
        type="search" 
        v-model="searchText" 
        :disabled="isSearching"
        placeholder="พิมพ์ชื่อเพลง..." 
        @keyup.enter="handleSearch"
      />
      <button @click="handleSearch" class="search-btn" :disabled="isSearching">
         <span v-if="!isSearching" class="search-icon">🔎</span>
         <span v-else class="loader"></span>
      </button>
    </div>

    <div class="list-area" v-if="isSearching || searchResults.length > 0">
      <div v-if="isSearching" class="loading-state">
        <div class="loader-big"></div>
        <p>กำลังค้นหา...</p>
      </div>
      <div v-else>
        <h3 class="section-title">ผลการค้นหา <small>(แตะเพื่อเพิ่ม)</small></h3>
        <ul class="song-list">
          <li v-for="video in searchResults" :key="video.id" @click="handleAddToQueue(video)">
            <img :src="video.thumbnail" class="thumb"/>
            <div class="info">
              <div class="title">{{ video.title }}</div>
              <div class="duration">{{ video.duration }}</div>
            </div>
            <button class="btn-add">➕</button>
          </li>
        </ul>
      </div>
    </div>

    <div class="qr-section">
       <div class="qr-card">
          <qrcode-vue :value="connectUrl" :size="150" level="L" background="#fff" foreground="#000" />
          <div class="qr-text"><span>SCAN ME</span></div>
          <div style="font-size: 0.8rem; color: #555; margin-top: 5px;">{{ connectUrl }}</div>
       </div>
    </div>
  </div>
</template>

<style scoped>
/* --- Base Styles (มือถือใช้ค่าพวกนี้) --- */
.search-section { display: flex; flex-direction: column; flex: 1; overflow: hidden; }

.search-box { 
  padding: 15px; background: rgba(0,0,0,0.3); z-index: 10; display: flex; gap: 10px; align-items: center; 
}
.search-box input { 
  flex: 1; padding: 12px 15px; border-radius: 50px; border: 2px solid rgba(255,255,255,0.1); 
  font-size: 1rem; /* มือถือ: ตัวเท่าเดิม */
  background: rgba(255,255,255,0.1); color: white; outline: none; transition: 0.3s; 
  -webkit-appearance: none;
}
.search-box input:focus { background: rgba(255,255,255,0.2); border-color: #00d2ff; }

.search-btn { background: transparent; border: none; cursor: pointer; color: #fff; padding: 0 10px; }
.search-icon { font-size: 1.5rem; }

.list-area { flex: 1; overflow-y: auto; padding: 10px; background: rgba(0,0,0,0.5); }

.song-list li { 
  display: flex; align-items: center; gap: 10px; padding: 8px; margin-bottom: 8px; 
  background: rgba(255,255,255,0.05); border-radius: 8px; cursor: pointer; border: 1px solid transparent; 
}
.song-list li:hover { background: rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.3); }

.thumb { 
  width: 80px; height: 45px; /* มือถือ: รูปเล็กเท่าเดิม */
  object-fit: cover; border-radius: 4px; 
}
.info { flex: 1; min-width: 0; }
.title { 
  font-weight: 600; font-size: 0.9rem; /* มือถือ: ชื่อเพลงเท่าเดิม */
  color: #e0e0e0; 
}
.duration { font-size: 0.75rem; color: #aaa; }

.btn-add { background: #00c6ff; color: white; border: none; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; font-weight: bold; }
.section-title { margin-top: 0; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.1); color: #00d2ff; font-size: 1rem; }

/* QR Styles */
.qr-section { padding: 20px; background: rgba(0,0,0,0.5); display: flex; justify-content: center; border-top: 1px solid rgba(255,255,255,0.1); }
.qr-card { background: white; padding: 20px; border-radius: 15px; display: flex; flex-direction: column; align-items: center; }
.qr-text { margin-top: 8px; color: #333; font-weight: bold; font-size: 1rem; }

/* Loader */
.loader { border: 3px solid rgba(255,255,255,0.3); border-top: 3px solid #00d2ff; border-radius: 50%; width: 25px; height: 25px; animation: spin 1s linear infinite; }
.loader-big { border: 5px solid rgba(255,255,255,0.1); border-top: 5px solid #00d2ff; border-radius: 50%; width: 50px; height: 50px; animation: spin 1s linear infinite; margin-bottom: 15px; }
.loading-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px; color: #aaa; }
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

/* 🔥🔥 DESKTOP OVERRIDES: โหมดคนแก่ (จอใหญ่กว่า 768px) 🔥🔥 */
@media (min-width: 769px) {
  /* 1. ช่องพิมพ์ ใหญ่สะใจ */
  .search-box input {
    font-size: 1.8rem; /* ตัวหนังสือใหญ่เกือบ 2 เท่า */
    padding: 20px 25px; 
    border-width: 3px;
  }
  .search-icon { font-size: 2.5rem; }

  /* 2. รายการเพลง ขยายร่าง */
  .song-list li {
    padding: 15px; /* เพิ่มช่องว่าง */
    gap: 20px;
  }

  /* 3. รูปปก ใหญ่เบิ้ม */
  .thumb {
    width: 180px;  /* จาก 80 -> 180 */
    height: 100px; /* จาก 45 -> 100 */
  }

  /* 4. ชื่อเพลง ชัดแจ๋ว */
  .title {
    font-size: 1.4rem; /* ใหญ่ขึ้นเยอะ */
    margin-bottom: 5px;
  }
  .duration {
    font-size: 1rem;
  }

  /* 5. ปุ่มบวก ใหญ่ตาม */
  .btn-add {
    width: 50px;
    height: 50px;
    font-size: 1.5rem;
  }
  
  .section-title { font-size: 1.5rem; margin-bottom: 15px; }
}

/* ซ่อน QR ในมือถือเหมือนเดิม */
@media (max-width: 768px) {
  .qr-section { display: none !important; }
}
</style>
<script setup>
import { ref, computed, watch, nextTick, onUnmounted } from 'vue';
import { useKaraoke } from '../composables/useKaraoke';
import QrcodeVue from 'qrcode.vue';

const { searchResults, searchSong, clearSearch, addToQueue, SERVER_URL } = useKaraoke();
const searchText = ref('');
const isSearching = ref(false);
const noResult = ref(false);
// กำลังค้นหาอยู่ -> ซ่อน QR ให้รายการเพลงได้พื้นที่เต็ม
const isActive = computed(() => !!searchText.value.trim() || isSearching.value || searchResults.value.length > 0);
const inputRef = ref(null); // 1. สร้าง Reference ไปหาช่อง Input

// Event ที่จะส่งบอก App.vue
const emit = defineEmits(['close-panel']);

const connectUrl = SERVER_URL.replace(':3000', ':5173');

// 2. ฟังก์ชันเปิดช่องค้นหา (ให้ App.vue เรียกใช้)
const focusInput = () => {
  nextTick(() => {
    if(inputRef.value) inputRef.value.focus();
  });
}

// 3. ฟังก์ชันเติมตัวอักษรแรก (กรณีพิมพ์แล้วเปิด)
const appendText = (char) => {
  if (char && char.length === 1) {
    searchText.value += char;
  }
}

// เปิดเผยฟังก์ชันให้ App.vue มองเห็น
defineExpose({ focusInput, appendText });

// หยุดพิมพ์ครู่เดียว -> ค้นหาให้อัตโนมัติ (ฝั่ง server มี cache + เว้นจังหวะยิง YouTube อีกชั้น)
const AUTO_SEARCH_DELAY = 800;
const AUTO_SEARCH_MIN_CHARS = 2;
let autoSearchTimer = null;
let lastSearched = '';
let searchId = 0;

const runSearch = async () => {
  clearTimeout(autoSearchTimer);
  const keyword = searchText.value.trim();
  if (!keyword) return;
  if (isSearching.value && keyword === lastSearched) return; // คำนี้กำลังค้นหาอยู่แล้ว
  lastSearched = keyword;

  const id = ++searchId;
  noResult.value = false;
  isSearching.value = true;
  try { await searchSong(keyword); } finally {
    if (id === searchId) {
      isSearching.value = false;
      noResult.value = searchResults.value.length === 0;
    }
  }
}

// กด Enter / ปุ่มค้นหาเอง -> หุบคีย์บอร์ดด้วย (แบบอัตโนมัติไม่หุบ จะได้พิมพ์ต่อได้)
const handleSearch = () => {
  if (!searchText.value.trim()) return;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  runSearch();
}

watch(searchText, (text) => {
  clearTimeout(autoSearchTimer);
  noResult.value = false;
  const keyword = text.trim();
  if (!keyword) { // ลบคำค้นหมด -> ล้างผลค้นหา กลับไปหน้า QR
    lastSearched = '';
    searchId++;
    isSearching.value = false;
    clearSearch();
    return;
  }
  if (keyword === lastSearched || keyword.length < AUTO_SEARCH_MIN_CHARS) return;
  autoSearchTimer = setTimeout(runSearch, AUTO_SEARCH_DELAY);
});
onUnmounted(() => clearTimeout(autoSearchTimer));

const handleAddToQueue = (video) => {
  addToQueue(video);
  searchText.value = '';
  // 4. เพิ่มเพลงเสร็จ บอกให้หุบจอ!
  emit('close-panel'); 
}
</script>

<template>
  <div class="search-section">
    <div class="search-box">
      <div class="search-field">
        <input 
          ref="inputRef"
          type="search" 
          :value="searchText"
          @input="searchText = $event.target.value"
          placeholder="พิมพ์ชื่อเพลง หรือชื่อศิลปิน" 
          @keyup.enter="handleSearch"
        />
        <button @click="handleSearch" class="search-btn" :disabled="isSearching" aria-label="ค้นหา">
          <span v-if="isSearching" class="loader"></span>
          <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        </button>
      </div>
    </div>

    <div class="list-area" v-if="isSearching || noResult || searchResults.length > 0">
      <div v-if="isSearching" class="loading-state">
        <div class="loader-big"></div><p>กำลังค้นหา...</p>
      </div>
      <div v-else-if="searchResults.length === 0" class="loading-state">
        <p>ไม่พบเพลง ลองพิมพ์คำอื่นดูครับ</p>
      </div>
      <template v-else>
        <h3 class="section-title">ผลการค้นหา <small>แตะเพลงเพื่อเพิ่มเข้าคิว</small></h3>
        <ul class="song-list">
          <li v-for="video in searchResults" :key="video.id" :title="video.title" @click="handleAddToQueue(video)">
            <div class="thumb">
              <img :src="video.thumbnail" alt="" loading="lazy" />
              <span v-if="video.duration" class="duration">{{ video.duration }}</span>
            </div>
            <div class="title">{{ video.title }}</div>
            <button class="btn-add" aria-label="เพิ่มเข้าคิว">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </li>
        </ul>
      </template>
    </div>

    <div class="qr-section" v-if="!isActive">
       <div class="qr-card">
          <qrcode-vue :value="connectUrl" :size="180" level="L" background="#fff" foreground="#000" />
          <div class="qr-text">สแกนเพื่อจองเพลงจากมือถือ</div>
          <div class="qr-url">{{ connectUrl }}</div>
       </div>
    </div>
  </div>
</template>

<style scoped>
.search-section { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden; }

.search-box { flex: 0 0 auto; padding: 12px; }
.search-field { position: relative; }
.search-field input { width: 100%; height: 48px; padding: 0 54px 0 20px; border-radius: 24px; border: 2px solid rgba(255,255,255,0.15); font-size: 1.1rem; font-family: inherit; background: rgba(255,255,255,0.1); color: #fff; color-scheme: dark; outline: none; transition: border-color 0.2s, background 0.2s; -webkit-appearance: none; appearance: none; }
.search-field input::placeholder { color: rgba(255,255,255,0.5); }
.search-field input:focus { background: rgba(255,255,255,0.15); border-color: #00d2ff; }
.search-btn { position: absolute; top: 6px; right: 6px; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; padding: 0; border: none; border-radius: 50%; background: #00c6ff; color: #06202b; cursor: pointer; }
.search-btn:disabled { background: transparent; cursor: default; }

.list-area { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 12px 16px; color-scheme: dark; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.25) transparent; }
.section-title { display: flex; align-items: baseline; gap: 8px; margin: 4px 4px 10px; color: #fff; font-size: 1rem; font-weight: 600; }
.section-title small { color: rgba(255,255,255,0.6); font-size: 0.8rem; }

.song-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.song-list li { display: flex; align-items: center; gap: 12px; padding: 8px; background: rgba(255,255,255,0.06); border-radius: 12px; cursor: pointer; transition: background 0.15s; }
.song-list li:hover { background: rgba(0,210,255,0.16); }
.song-list li:active { background: rgba(0,210,255,0.28); }
.thumb { position: relative; flex: 0 0 auto; width: 120px; aspect-ratio: 16 / 9; border-radius: 8px; overflow: hidden; background: #222; }
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.duration { position: absolute; right: 4px; bottom: 4px; padding: 0 5px; border-radius: 4px; background: rgba(0,0,0,0.8); color: #fff; font-size: 0.75rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
.title { flex: 1; min-width: 0; font-weight: 600; font-size: 0.95rem; line-height: 1.5; color: #fff; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.btn-add { flex: 0 0 auto; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; padding: 0; border: none; border-radius: 50%; background: rgba(0,198,255,0.18); color: #4fdcff; cursor: pointer; transition: background 0.15s, color 0.15s; }
.song-list li:hover .btn-add { background: #00c6ff; color: #06202b; }

.qr-section { flex: 1; min-height: 0; padding: 20px; display: flex; align-items: center; justify-content: center; }
.qr-card { background: #fff; padding: 24px; border-radius: 16px; display: flex; flex-direction: column; align-items: center; }
.qr-text { margin-top: 12px; color: #222; font-weight: 600; font-size: 1rem; }
.qr-url { color: #555; font-size: 0.85rem; }

.loader { border: 3px solid rgba(255,255,255,0.3); border-top-color: #00d2ff; border-radius: 50%; width: 24px; height: 24px; animation: spin 1s linear infinite; }
.loader-big { border: 5px solid rgba(255,255,255,0.1); border-top-color: #00d2ff; border-radius: 50%; width: 50px; height: 50px; animation: spin 1s linear infinite; margin-bottom: 15px; }
.loading-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 20px; color: #bbb; text-align: center; }
@keyframes spin { to { transform: rotate(360deg); } }

/* จอใหญ่: มองจากระยะไกลขึ้น */
@media (min-width: 769px) {
  .search-box { padding: 16px; }
  .search-field input { height: 56px; border-radius: 28px; padding-left: 24px; padding-right: 62px; font-size: 1.3rem; }
  .search-btn { width: 42px; height: 42px; top: 7px; right: 7px; }
  .list-area { padding: 4px 16px 20px; }
  .section-title { font-size: 1.1rem; }
  .thumb { width: 144px; }
  .title { font-size: 1.05rem; }
  .btn-add { width: 40px; height: 40px; }
}
@media (max-width: 768px) {
  .qr-section { display: none; }
}
</style>

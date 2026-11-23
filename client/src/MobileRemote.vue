<script setup>
// 📱 หน้ามือถือ = รีโมต: ค้นหา/เพิ่มเพลง + ดูคิว/สลับคิว + ปุ่มควบคุม (ไม่มีจอวิดีโอ)
import { computed } from 'vue';
import SearchPanel from './components/SearchPanel.vue';
import QueueList from './components/QueueList.vue';
import { useKaraoke } from './composables/useKaraoke';

const { currentVideo, queue, searchResults, isPlaying, volume, playNext, sendPlayerControl } = useKaraoke();

const hasResults = computed(() => searchResults.value.length > 0);
const thumb = computed(() => {
  const v = currentVideo.value;
  if (!v) return null;
  return v.thumbnail || `https://i.ytimg.com/vi/${v.id || v.videoId}/mqdefault.jpg`;
});

const togglePlay = () => {
  if (!currentVideo.value) { if (queue.value.length > 0) playNext(); return; }
  sendPlayerControl('toggle');
};
const clearResults = () => { searchResults.value = []; };
</script>

<template>
  <div class="mobile-remote">
    <div class="m-search" :class="{ expanded: hasResults }">
      <SearchPanel />
      <button v-if="hasResults" class="btn-back" @click="clearResults">✕ ปิดผลค้นหา กลับไปดูคิว</button>
    </div>

    <template v-if="!hasResults">
      <!-- กำลังเล่น + ปุ่มควบคุม -->
      <div class="now">
        <div class="now-top">
          <img v-if="thumb" :src="thumb" class="now-thumb" alt="" />
          <div v-else class="now-thumb empty">🎤</div>
          <div class="now-info">
            <div class="now-label">{{ currentVideo ? (isPlaying ? '🔴 กำลังเล่น' : '⏸ หยุดชั่วคราว') : 'ยังไม่มีเพลงเล่น' }}</div>
            <div class="now-title">{{ currentVideo ? currentVideo.title : (queue.length ? 'กด ▶ เพื่อเริ่มเพลงแรก' : 'ค้นหาแล้วแตะเพลงเพื่อจองคิว') }}</div>
          </div>
        </div>
        <div class="now-controls">
          <button class="c-btn" @click="sendPlayerControl('vol-down')" title="ลดเสียง">🔉</button>
          <button class="c-btn" @click="sendPlayerControl('restart')" :disabled="!currentVideo" title="ร้องใหม่">⏮</button>
          <button class="c-btn main" @click="togglePlay" :disabled="!currentVideo && !queue.length">{{ isPlaying ? '⏸' : '▶' }}</button>
          <button class="c-btn skip" @click="playNext()" :disabled="!currentVideo && !queue.length" title="ข้ามเพลง">⏭</button>
          <button class="c-btn" @click="sendPlayerControl('vol-up')" title="เพิ่มเสียง">🔊</button>
        </div>
        <div class="vol-bar"><div class="vol-fill" :style="{ width: volume + '%' }"></div></div>
      </div>

      <QueueList />
    </template>
  </div>
</template>

<style scoped>
.mobile-remote { height: 100dvh; display: flex; flex-direction: column; overflow: hidden; background: linear-gradient(135deg, #0f0c29, #302b63, #24243e); color: #fff; font-family: 'Prompt', sans-serif; }
.m-search { flex: 0 0 auto; display: flex; flex-direction: column; min-height: 0; }
.m-search.expanded { flex: 1; }
.btn-back { flex: 0 0 auto; margin: 0; padding: 14px; border: none; background: #ff4757; color: #fff; font-weight: bold; font-size: 1rem; font-family: inherit; }

.now { flex: 0 0 auto; margin: 10px 12px 0; padding: 12px; border-radius: 14px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); }
.now-top { display: flex; gap: 12px; align-items: center; }
.now-thumb { width: 96px; height: 54px; flex: 0 0 auto; border-radius: 8px; object-fit: cover; background: #000; }
.now-thumb.empty { display: flex; align-items: center; justify-content: center; font-size: 1.6rem; }
.now-info { flex: 1; min-width: 0; }
.now-label { font-size: 0.75rem; color: #00ff9d; font-weight: bold; margin-bottom: 2px; }
.now-title { font-size: 0.95rem; font-weight: bold; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.now-controls { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
.c-btn { width: 48px; height: 48px; border-radius: 50%; border: none; background: rgba(255,255,255,0.12); color: #fff; font-size: 1.2rem; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.c-btn:active:not(:disabled) { transform: scale(0.92); }
.c-btn:disabled { opacity: 0.3; }
.c-btn.main { width: 62px; height: 62px; background: #fff; color: #000; font-size: 1.6rem; }
.c-btn.skip { background: #ff4757; }
.vol-bar { margin-top: 10px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.15); overflow: hidden; }
.vol-fill { height: 100%; background: #00d2ff; transition: width 0.2s; }

/* คิวใช้พื้นที่ที่เหลือทั้งหมด */
.mobile-remote :deep(.queue-section) { flex: 1; min-height: 0; }
</style>

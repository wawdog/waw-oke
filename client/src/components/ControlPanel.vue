<script setup>
// 🎛️ แผงควบคุม — แสดงบนจอหลักตอนที่มีจอร้องแยกเปิดอยู่ (จอหลักไม่เล่นวิดีโอเอง)
import { computed } from 'vue';
import { useKaraoke } from '../composables/useKaraoke';

const { currentVideo, queue, isPlaying, volume, stageCount, playNext, sendPlayerControl, openStage } = useKaraoke();

const nextSong = computed(() => queue.value[0] || null);
const thumb = computed(() => {
  const v = currentVideo.value;
  if (!v) return null;
  return v.thumbnail || `https://i.ytimg.com/vi/${v.id || v.videoId}/hqdefault.jpg`;
});

const togglePlay = () => {
  if (!currentVideo.value) { if (queue.value.length > 0) playNext(); return; }
  sendPlayerControl('toggle');
};
</script>

<template>
  <div class="control-panel">
    <div class="stage-status">
      <span class="dot"></span> จอร้องเชื่อมต่ออยู่ {{ stageCount }} จอ
      <button class="btn-link" @click="openStage">เปิดจอร้องอีกครั้ง</button>
    </div>

    <div class="now-card">
      <div class="cover">
        <img v-if="thumb" :src="thumb" alt="" />
        <div v-else class="cover-empty">🎤</div>
        <div class="badge" v-if="currentVideo">{{ isPlaying ? '🔴 กำลังเล่น' : '⏸ หยุดชั่วคราว' }}</div>
      </div>
      <div class="now-title">{{ currentVideo ? currentVideo.title : (nextSong ? 'พร้อมเริ่มเพลงแรก' : 'ยังไม่มีเพลง — กดพิมพ์เพื่อค้นหา') }}</div>

      <div class="transport">
        <button class="btn round" @click="sendPlayerControl('restart')" :disabled="!currentVideo" title="ร้องใหม่ตั้งแต่ต้น">⏮</button>
        <button class="btn round big" @click="togglePlay" :disabled="!currentVideo && !nextSong" :title="isPlaying ? 'หยุดชั่วคราว' : 'เล่น'">
          {{ isPlaying ? '⏸' : '▶' }}
        </button>
        <button class="btn round skip" @click="playNext()" :disabled="!currentVideo && !nextSong" title="ข้ามไปเพลงถัดไป">⏭</button>
      </div>

      <div class="volume">
        <button class="btn small" @click="sendPlayerControl('vol-down')" title="ลดเสียง">🔉</button>
        <div class="vol-bar"><div class="vol-fill" :style="{ width: volume + '%' }"></div></div>
        <button class="btn small" @click="sendPlayerControl('vol-up')" title="เพิ่มเสียง">🔊</button>
        <span class="vol-num">{{ volume }}</span>
      </div>
    </div>

    <div class="next-line" v-if="nextSong">⏭ ถัดไป: <b>{{ nextSong.title }}</b></div>
    <div class="hint">Spacebar = เล่น/หยุด · พิมพ์อะไรก็ได้เพื่อค้นหาเพลง</div>
  </div>
</template>

<style scoped>
.control-panel { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding: 70px 30px 30px; box-sizing: border-box; overflow-y: auto; }
.stage-status { display: flex; align-items: center; gap: 8px; color: #00ff9d; font-size: 0.95rem; }
.dot { width: 9px; height: 9px; border-radius: 50%; background: #00ff9d; box-shadow: 0 0 8px #00ff9d; }
.btn-link { background: none; border: none; color: #888; text-decoration: underline; cursor: pointer; font-size: 0.85rem; margin-left: 6px; }
.btn-link:hover { color: #fff; }

.now-card { width: 100%; max-width: 520px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 18px; padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 16px; box-sizing: border-box; }
.cover { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden; background: #000; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.cover-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 4rem; background: radial-gradient(circle, #1d1a40, #000); }
.badge { position: absolute; left: 10px; bottom: 10px; padding: 4px 10px; border-radius: 20px; background: rgba(0,0,0,0.7); font-size: 0.85rem; font-weight: bold; }
.now-title { font-size: 1.15rem; font-weight: bold; text-align: center; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.transport { display: flex; align-items: center; gap: 18px; }
.btn { border: none; cursor: pointer; font-weight: bold; transition: transform 0.1s, background 0.2s; }
.btn:active:not(:disabled) { transform: scale(0.94); }
.btn:disabled { opacity: 0.3; cursor: default; }
.round { width: 54px; height: 54px; border-radius: 50%; font-size: 1.3rem; background: rgba(255,255,255,0.12); color: #fff; }
.round:hover:not(:disabled) { background: rgba(255,255,255,0.22); }
.round.big { width: 72px; height: 72px; font-size: 1.8rem; background: #fff; color: #000; }
.round.skip { background: #ff4757; }
.round.skip:hover:not(:disabled) { background: #ff6b78; }

.volume { display: flex; align-items: center; gap: 10px; width: 100%; max-width: 340px; }
.small { width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,0.1); color: #fff; font-size: 1rem; }
.vol-bar { flex: 1; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.15); overflow: hidden; }
.vol-fill { height: 100%; background: #00d2ff; transition: width 0.2s; }
.vol-num { width: 28px; text-align: right; color: #aaa; font-size: 0.85rem; }

.next-line { color: #aaa; text-align: center; max-width: 520px; }
.next-line b { color: #00ff9d; }
.hint { color: #555; font-size: 0.8rem; }

@media (max-width: 768px) {
  .control-panel { padding: 20px 16px; justify-content: flex-start; }
  .hint { display: none; }
}
</style>

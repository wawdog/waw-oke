<script setup>
// 📺 จอร้องแยก (เปิดด้วย ?view=stage) — โชว์แค่วิดีโอเต็มจอ ไว้ลากไปจอทีวี/จอที่ 2
import { ref, computed, onMounted, onUnmounted } from 'vue';
import QrcodeVue from 'qrcode.vue';
import PlayerScreen from './components/PlayerScreen.vue';
import { useKaraoke } from './composables/useKaraoke';

const { queue, currentVideo, isPlaying, SERVER_URL } = useKaraoke();

// บราวเซอร์มักบล็อกเล่นอัตโนมัติจนกว่าจะคลิกหน้าเว็บสักครั้ง -> คลิกจอเพื่อเริ่มเล่น
const onStageClick = () => {
  if (currentVideo.value && !isPlaying.value) playerRef.value?.togglePlay();
};
const playerRef = ref(null);
const connectUrl = SERVER_URL.replace(':3000', ':5173');
const nextSong = computed(() => queue.value[0] || null);

// ปุ่มเต็มจอ: ซ่อนเองเมื่อไม่ขยับเมาส์
const showUi = ref(true);
const isFullscreen = ref(false);
let hideTimer = null;
const poke = () => {
  showUi.value = true;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { showUi.value = false; }, 2500);
};
// รองรับทั้งแบบมาตรฐานและแบบ webkit (Safari รุ่นเก่า)
const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const fsHint = ref('');
let hintTimer = null;
const showFsHint = () => {
  const isMac = /Mac/i.test(navigator.platform || navigator.userAgent);
  fsHint.value = `บราวเซอร์นี้ไม่ยอมให้เต็มจอจากปุ่ม — กด ${isMac ? '⌃ Control + ⌘ Command + F หรือปุ่มเขียว 🟢 มุมซ้ายบนของหน้าต่าง' : 'F11'} แทนได้ครับ`;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { fsHint.value = ''; }, 5000);
};
const toggleFullscreen = async () => {
  const el = document.documentElement;
  try {
    if (fsElement()) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return showFsHint();
      // บางบราวเซอร์ (เช่น หน้าต่าง popup) ไม่ error แต่ก็ไม่เต็มจอ -> เช็คซ้ำอีกที
      await Promise.race([req.call(el), new Promise(r => setTimeout(r, 800))]);
      await new Promise(r => setTimeout(r, 300));
      if (!fsElement()) {
        console.warn('Fullscreen request was ignored by the browser');
        showFsHint();
      }
    }
  } catch (err) {
    console.warn('Fullscreen failed:', err);
    showFsHint();
  }
};
const onFsChange = () => { isFullscreen.value = !!fsElement(); };

const onKey = (e) => {
  if (e.key === ' ') { e.preventDefault(); playerRef.value?.togglePlay(); }
  if (e.key === 'f' || e.key === 'F') toggleFullscreen();
};

onMounted(() => {
  document.title = 'วาว โอเกะ — จอร้อง';
  window.addEventListener('mousemove', poke);
  window.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  poke();
});
onUnmounted(() => {
  clearTimeout(hideTimer);
  clearTimeout(hintTimer);
  window.removeEventListener('mousemove', poke);
  window.removeEventListener('keydown', onKey);
  document.removeEventListener('fullscreenchange', onFsChange);
  document.removeEventListener('webkitfullscreenchange', onFsChange);
});
</script>

<template>
  <div class="stage-root" :class="{ 'hide-cursor': !showUi }" @click="onStageClick" @dblclick="toggleFullscreen">
    <PlayerScreen ref="playerRef" stage />

    <!-- ยังไม่มีเพลง: โชว์ QR ให้สแกนจองเพลง -->
    <div class="idle" v-if="!currentVideo">
      <div class="idle-title">🎤 วาว โอเกะ</div>
      <div class="qr"><QrcodeVue :value="connectUrl" :size="220" level="M" /></div>
      <div class="idle-sub">สแกนเพื่อเลือกเพลง · {{ connectUrl }}</div>
      <div class="idle-next" v-if="nextSong">เพลงถัดไป: {{ nextSong.title }}</div>
    </div>

    <!-- ระหว่างร้อง: บอกเพลงถัดไปมุมขวาบน -->
    <div class="next-badge" v-else-if="nextSong">
      ⏭ ถัดไป: {{ nextSong.title }}
      <span v-if="queue.length > 1" class="more">+{{ queue.length - 1 }}</span>
    </div>

    <button class="btn-fs" :class="{ visible: showUi }" @click.stop="toggleFullscreen" @dblclick.stop>
      {{ isFullscreen ? '🗗 ออกจากเต็มจอ' : '⛶ เต็มจอ (F / ดับเบิลคลิก)' }}
    </button>
    <div class="fs-hint" v-if="fsHint">{{ fsHint }}</div>
  </div>
</template>

<style scoped>
.stage-root { position: fixed; inset: 0; background: #000; color: #fff; font-family: 'Prompt', sans-serif; display: flex; flex-direction: column; }
.stage-root.hide-cursor { cursor: none; }
.idle { position: absolute; inset: 0 0 34px 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; background: linear-gradient(135deg, #0f0c29, #302b63, #24243e); }
.idle-title { font-size: 3rem; font-weight: bold; color: #ff00cc; letter-spacing: 2px; }
.qr { background: #fff; padding: 14px; border-radius: 14px; line-height: 0; }
.idle-sub { color: #aaa; font-size: 1.1rem; }
.idle-next { margin-top: 10px; color: #00ff9d; font-size: 1.4rem; font-weight: bold; text-align: center; padding: 0 20px; }
.next-badge { position: absolute; top: 16px; right: 16px; z-index: 20; max-width: 45%; padding: 8px 16px; border-radius: 30px; background: rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.2); font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; backdrop-filter: blur(4px); }
.more { margin-left: 6px; color: #00d2ff; }
.btn-fs { position: absolute; top: 16px; left: 16px; z-index: 30; padding: 6px 14px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.1); color: #fff; cursor: pointer; opacity: 0; transition: opacity 0.3s; pointer-events: none; }
.btn-fs.visible { opacity: 1; pointer-events: auto; }
.fs-hint { position: absolute; top: 60px; left: 16px; z-index: 30; max-width: calc(100% - 32px); padding: 8px 14px; border-radius: 10px; background: rgba(255,71,87,0.9); color: #fff; font-size: 0.9rem; font-weight: bold; }
</style>

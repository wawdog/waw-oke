<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue';
import { useKaraoke } from '../composables/useKaraoke';

const props = defineProps({
  stage: { type: Boolean, default: false } // โหมดจอร้องแยก: วิดีโอเต็มจอ ไม่มีแถบปุ่ม
});

const {
  queue, currentVideo, playNext, isPlaying, isOutput, stageCount,
  sendPlayerControl, reportPlayerState, onPlayerControl
} = useKaraoke();
let ytPlayer = null;

// สถานะของ YouTube player: -1 ยังไม่เริ่ม, 0 จบ, 1 เล่น, 2 หยุด, 3 โหลด, 5 พร้อมเล่น
const ytState = ref(-1);
// 🛡️ ม่านบังวิดีโอ: กันหน้า "วิดีโอแนะนำ" ของ YouTube ตอนจบเพลง / ตอนกดหยุด
const coverMode = computed(() => {
  if (!isOutput.value || !currentVideo.value) return null;
  if (ytState.value === 0) return 'ended';
  if (ytState.value === 2) return 'paused';
  return null;
});

const marqueeText = computed(() => {
  if (currentVideo.value) return `🎵 กำลังเล่น: ${currentVideo.value.title} 🎵`;
  if (queue.value.length > 0) return `🎵 เพลงถัดไป: ${queue.value[0].title} ... เตรียมตัวเลย!`;
  return "✨ ยินดีต้อนรับ! สแกน QR Code เพื่อเลือกเพลงได้เลยครับ ✨";
});
const showControls = computed(() => currentVideo.value || queue.value.length > 0);

const playerReady = () => ytPlayer && typeof ytPlayer.loadVideoById === 'function';

const loadCurrent = () => {
  if (!playerReady() || !isOutput.value) return;
  const v = currentVideo.value;
  if (!v) { ytPlayer.stopVideo(); return; }
  // เช็คทั้ง 2 แบบ (ถ้าไม่มี id ให้ใช้ videoId)
  const videoId = v.id || v.videoId;
  if (videoId) {
    ytPlayer.loadVideoById(videoId);
  } else {
    console.error("Video ID not found!", v);
    playNext(v.qid); // ถ้าหาไม่เจอจริงๆ ให้ข้ามเพลงไปเลย
  }
};

// 🚫 ปิดซับไตเติล/คำบรรยายอัตโนมัติ (CC) ของ YouTube — คลิปคาราโอเกะมีเนื้อร้องในวิดีโออยู่แล้ว
// YouTube จะโหลดโมดูลซับใหม่ทุกครั้งที่เปลี่ยนเพลง เลยต้องสั่งปิดซ้ำทุกรอบ
const hideCaptions = () => {
  if (!ytPlayer || typeof ytPlayer.unloadModule !== 'function') return;
  try {
    ytPlayer.setOption?.('captions', 'track', {});
    ytPlayer.unloadModule('captions');
    ytPlayer.unloadModule('cc');
  } catch (e) { /* ไม่มีซับก็ไม่เป็นไร */ }
};

const initPlayer = () => {
  if (ytPlayer) return;
  
  ytPlayer = new YT.Player('player', {
    height: '100%', width: '100%',
    playerVars: { 
      'autoplay': 1, 
      'controls': 0,      
      'disablekb': 1,     
      'fs': 0,            
      'iv_load_policy': 3,
      'cc_load_policy': 0, // ไม่บังคับเปิดซับ
      'rel': 0,           
      'modestbranding': 1,
      'origin': window.location.origin 
    },
    events: {
      // เข้ามาตอนมีเพลงค้างอยู่แล้ว (เช่น เปิดจอร้องกลางเพลง) -> เล่นต่อเลย
      'onReady': () => { hideCaptions(); loadCurrent(); },
      // โมดูลซับถูกโหลดเข้ามา (เกิดหลังเริ่มเล่นแต่ละเพลง) -> ปิดทันที
      'onApiChange': () => hideCaptions(),
      'onStateChange': (e) => {
          ytState.value = e.data;
          if (!isOutput.value) return; // จอนี้เป็นแค่รีโมต ไม่ต้องรายงานอะไร
          if (e.data === YT.PlayerState.PLAYING) { hideCaptions(); reportPlayerState(true, ytPlayer.getVolume()); }
          if (e.data === YT.PlayerState.PAUSED) reportPlayerState(false, ytPlayer.getVolume());
          if (e.data === YT.PlayerState.ENDED) { reportPlayerState(false); playNext(currentVideo.value?.qid); }
      },
      'onError': (e) => {
        if (!isOutput.value) return;
        const qid = currentVideo.value?.qid;
        if ([100, 101, 150].includes(e.data)) setTimeout(() => playNext(qid), 1000);
      }
    }
  });
};

// รับคำสั่งจากรีโมต (จอหลัก/จออื่น) -> ทำเฉพาะจอที่เล่นจริง
const doControl = (action) => {
  if (!isOutput.value || !playerReady()) return;
  const playing = ytPlayer.getPlayerState() === 1;

  if (action === 'vol-up' || action === 'vol-down') {
    const vol = Math.max(0, Math.min(100, ytPlayer.getVolume() + (action === 'vol-up' ? 10 : -10)));
    ytPlayer.setVolume(vol);
    if (ytPlayer.isMuted()) ytPlayer.unMute();
    reportPlayerState(playing, vol);
    return;
  }

  if (!currentVideo.value) { if (queue.value.length > 0) playNext(); return; }
  if (action === 'restart') { ytPlayer.seekTo(0, true); ytPlayer.playVideo(); return; }
  if (action === 'pause' || (action === 'toggle' && playing)) ytPlayer.pauseVideo();
  else ytPlayer.playVideo();
};
let offControl = null;

onMounted(() => {
  offControl = onPlayerControl(doControl);
  if (window.YT && window.YT.Player) {
    initPlayer();
  } else {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); initPlayer(); };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
  }
});
onUnmounted(() => {
  if (offControl) offControl();
  // เปลี่ยนไปโหมดมือถือ/ปิดหน้า -> ทำลาย player กันเสียงค้าง
  if (ytPlayer && typeof ytPlayer.destroy === 'function') ytPlayer.destroy();
  ytPlayer = null;
});

const togglePlay = () => {
  if (!currentVideo.value) { if (queue.value.length > 0) playNext(); return; }
  if (isOutput.value) doControl('toggle');
  else sendPlayerControl('toggle'); // มีจอร้องแยกอยู่ -> สั่งไปที่จอนั้น
};

const skip = () => playNext();

// ร้องใหม่ตั้งแต่ต้น
const restart = () => {
  if (!currentVideo.value) return;
  if (isOutput.value) doControl('restart');
  else sendPlayerControl('restart');
};

defineExpose({ togglePlay });

watch(currentVideo, (newVal, oldVal) => {
  if (newVal?.qid && newVal.qid === oldVal?.qid) return;
  if (!newVal) reportPlayerState(false);
  loadCurrent();
});

// เปิด/ปิดจอร้องแยก -> จอหลักหยุดเล่นเอง หรือกลับมาเล่นต่อ
watch(isOutput, (out) => {
  if (!playerReady()) return;
  if (out) loadCurrent();
  else ytPlayer.stopVideo();
});
</script>

<template>
  <div class="video-section" :class="{ stage: props.stage }">
    <div class="video-wrapper">
      <div id="player"></div>
      
      <div class="click-blocker"></div> 

      <div class="yt-cover" :class="coverMode" v-if="coverMode">
        <template v-if="coverMode === 'paused'">
          <div class="cover-icon">⏸</div>
          <div>หยุดชั่วคราว</div>
        </template>
        <template v-else>
          <div class="cover-icon">🎤</div>
          <div>{{ queue.length ? 'กำลังไปเพลงถัดไป...' : 'จบเพลงแล้ว' }}</div>
        </template>
      </div>

      <div class="remote-overlay" v-if="!isOutput">
        <div class="remote-icon">📺</div>
        <div>กำลังเล่นบนจอร้องแยก ({{ stageCount }} จอ)</div>
        <div class="remote-sub">ใช้ปุ่มด้านล่างควบคุมได้เลย</div>
      </div>
    </div>

    <div class="marquee-container"><div class="marquee-text">{{ marqueeText }}</div></div>
    
    <div class="now-playing-bar" v-if="showControls && !props.stage">
       <div class="playing-info">
         <span class="pulse" v-if="isPlaying">🔴</span> 
         <span class="song-name">{{ currentVideo ? currentVideo.title : 'พร้อม...' }}</span>
       </div>
       <div class="controls">
         <button @click="restart" class="btn-control btn-restart" :disabled="!currentVideo" title="ร้องใหม่ตั้งแต่ต้น">⏮</button>
         <button @click="togglePlay" class="btn-control btn-play">{{ isPlaying ? '⏸' : '▶️' }}</button>
         <button @click="skip" class="btn-control btn-skip">⏭</button>
       </div>
    </div>
  </div>
</template>

<style scoped>
.video-section { flex: 0 0 auto; background: #000; position: relative; width: 100%; }
.video-wrapper { position: relative; width: 100%; height: 0; padding-bottom: 56.25%; background: #000; }

/* 🛡️ CSS เกราะป้องกัน */
.click-blocker {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 10; /* บัง YouTube ไว้ */
  background: transparent; 
  /* pointer-events: auto; <-- ค่า default คือรับคลิกอยู่แล้ว (ไม่ต้องใส่ก็ได้) */
}

.yt-cover { position: absolute; inset: 0; z-index: 11; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: radial-gradient(circle, #1d1a40, #000); color: #fff; font-weight: bold; font-size: 1.4rem; text-align: center; }
.cover-icon { font-size: 3.5rem; }
.remote-overlay { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; background: radial-gradient(circle, #1d1a40, #000); color: #00d2ff; font-weight: bold; font-size: 1.2rem; text-align: center; }
.remote-icon { font-size: 3rem; }
.remote-sub { color: #888; font-size: 0.9rem; font-weight: normal; }

/* 📺 โหมดจอร้องแยก: วิดีโอเต็มหน้าจอ */
.video-section.stage { display: flex !important; flex-direction: column; height: 100%; }
.video-section.stage .video-wrapper { flex: 1; height: auto; padding-bottom: 0; }

/* ... CSS เดิม ... */
.marquee-container { background: #000; color: #00ff9d; padding: 5px 0; overflow: hidden; white-space: nowrap; font-family: 'Courier New', monospace; font-weight: bold; }
.marquee-text { display: inline-block; padding-left: 100%; animation: marquee-scroll 20s linear infinite; }
.now-playing-bar { padding: 10px 15px; background: #151515; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #333; }
.playing-info { display: flex; align-items: center; flex: 1; min-width: 0; margin-right: 10px; }
.song-name { font-size: 1rem; font-weight: bold; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pulse { animation: pulse-red 2s infinite; display: inline-block; margin-right: 8px; }
.controls { display: flex; gap: 8px; }
.btn-control { border: none; padding: 8px 15px; border-radius: 30px; cursor: pointer; font-weight: bold; font-size: 0.9rem; }
.btn-play { background: #fff; color: #000; }
.btn-restart { background: rgba(255,255,255,0.15); color: #fff; }
.btn-control:disabled { opacity: 0.3; cursor: default; }
.btn-skip { background: #ff4757; color: white; }
@keyframes marquee-scroll { 0% { transform: translate(0, 0); } 100% { transform: translate(-100%, 0); } }
@keyframes pulse-red { 0% { transform: scale(0.95); opacity: 0.7; } 50% { transform: scale(1); opacity: 1; } 100% { transform: scale(0.95); opacity: 0.7; } }

@media (max-width: 768px) {
  .video-section { display: none !important; }
}
</style>
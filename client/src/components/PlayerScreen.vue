<script setup>
import { ref, watch, onMounted, computed } from 'vue';
import { useKaraoke } from '../composables/useKaraoke';

const { queue, currentVideo, playNext } = useKaraoke();
const isPlaying = ref(false);
let ytPlayer = null;

const marqueeText = computed(() => {
  if (currentVideo.value) return `🎵 กำลังเล่น: ${currentVideo.value.title} 🎵`;
  if (queue.value.length > 0) return `🎵 เพลงถัดไป: ${queue.value[0].title} ... เตรียมตัวเลย!`;
  return "✨ ยินดีต้อนรับ! สแกน QR Code เพื่อเลือกเพลงได้เลยครับ ✨";
});

const showControls = computed(() => currentVideo.value || queue.value.length > 0);

onMounted(() => {
  const tag = document.createElement('script');
  tag.src = "https://www.youtube.com/iframe_api";
  const firstScriptTag = document.getElementsByTagName('script')[0];
  firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

  window.onYouTubeIframeAPIReady = () => {
    ytPlayer = new YT.Player('player', {
      height: '100%', width: '100%',
      playerVars: { 'autoplay': 1, 'controls': 1, 'origin': window.location.origin },
      events: {
        'onStateChange': (e) => {
            if (e.data === YT.PlayerState.PLAYING) isPlaying.value = true;
            if (e.data === YT.PlayerState.PAUSED) isPlaying.value = false;
            if (e.data === YT.PlayerState.ENDED) { isPlaying.value = false; playNext(); }
        },
        'onError': (e) => { if ([100, 101, 150].includes(e.data)) setTimeout(() => playNext(), 1000); }
      }
    });
  };
});

const togglePlay = () => {
  if (!ytPlayer) return;
  if (!currentVideo.value && queue.value.length > 0) { playNext(); return; }
  ytPlayer.getPlayerState() === 1 ? (ytPlayer.pauseVideo(), isPlaying.value = false) : (ytPlayer.playVideo(), isPlaying.value = true);
};

watch(currentVideo, (newVal) => {
    if (newVal && ytPlayer && ytPlayer.loadVideoById) {
        ytPlayer.loadVideoById(newVal.id); isPlaying.value = true;
    }
});
</script>

<template>
  <div class="video-section">
    <div class="video-wrapper"><div id="player"></div></div>
    <div class="marquee-container"><div class="marquee-text">{{ marqueeText }}</div></div>
    
    <div class="now-playing-bar" v-if="showControls">
       <div class="playing-info">
         <span class="pulse" v-if="isPlaying">🔴</span> 
         <span class="song-name">{{ currentVideo ? currentVideo.title : 'พร้อม...' }}</span>
       </div>
       <div class="controls">
         <button @click="togglePlay" class="btn-control btn-play">{{ isPlaying ? '⏸' : '▶️' }}</button>
         <button @click="playNext" class="btn-control btn-skip">⏭</button>
       </div>
    </div>
  </div>
</template>

<style scoped>
/* CSS Player เดิม */
.video-section { flex: 0 0 auto; background: #000; position: relative; }
.video-wrapper { position: relative; width: 100%; height: 0; padding-bottom: 56.25%; background: #000; }
.marquee-container { background: #000; color: #00ff9d; padding: 5px 0; overflow: hidden; white-space: nowrap; font-family: 'Courier New', monospace; font-weight: bold; }
.marquee-text { display: inline-block; padding-left: 100%; animation: marquee-scroll 20s linear infinite; }
.now-playing-bar { padding: 10px 15px; background: #151515; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #333; }
.playing-info { display: flex; align-items: center; flex: 1; min-width: 0; margin-right: 10px; }
.song-name { font-size: 1rem; font-weight: bold; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pulse { animation: pulse-red 2s infinite; display: inline-block; margin-right: 8px; }
.controls { display: flex; gap: 8px; }
.btn-control { border: none; padding: 8px 15px; border-radius: 30px; cursor: pointer; font-weight: bold; font-size: 0.9rem; }
.btn-play { background: #fff; color: #000; }
.btn-skip { background: #ff4757; color: white; }
@keyframes marquee-scroll { 0% { transform: translate(0, 0); } 100% { transform: translate(-100%, 0); } }
@keyframes pulse-red { 0% { transform: scale(0.95); opacity: 0.7; } 50% { transform: scale(1); opacity: 1; } 100% { transform: scale(0.95); opacity: 0.7; } }

@media (max-width: 768px) {
  .video-section { display: none !important; }
}
</style>
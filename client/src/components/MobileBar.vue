<script setup>
import { useKaraoke } from '../composables/useKaraoke';
const { currentVideo } = useKaraoke();
</script>

<template>
  <div class="mobile-player-bar" v-if="currentVideo">
     <div class="mobile-bar-content">
        <div class="mobile-icon pulse">🎵</div>
        <div class="mobile-track-info">
           <div class="mobile-marquee"><span>กำลังเล่น: {{ currentVideo.title }}</span></div>
        </div>
     </div>
  </div>
</template>

<style scoped>
.mobile-player-bar { display: none; position: fixed; bottom: 0; left: 0; width: 100%; background: rgba(20, 20, 30, 0.95); border-top: 1px solid rgba(255,255,255,0.1); padding: 10px 15px; z-index: 999; backdrop-filter: blur(10px); box-shadow: 0 -5px 20px rgba(0,0,0,0.5); }
.mobile-bar-content { display: flex; align-items: center; gap: 15px; overflow: hidden; }
.mobile-icon { font-size: 1.5rem; }
.mobile-track-info { flex: 1; overflow: hidden; white-space: nowrap; color: #00d2ff; font-weight: bold; font-size: 0.95rem; }
.mobile-marquee { display: inline-block; padding-left: 100%; animation: marquee-mobile 10s linear infinite; }
.pulse { animation: pulse-red 2s infinite; }
@keyframes marquee-mobile { 0% { transform: translateX(0); } 100% { transform: translateX(-100%); } }
@keyframes pulse-red { 0% { transform: scale(0.95); opacity: 0.7; } 50% { transform: scale(1); opacity: 1; } 100% { transform: scale(0.95); opacity: 0.7; } }

@media (max-width: 768px) {
  .mobile-player-bar { display: block; }
}
</style>
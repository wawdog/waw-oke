<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import SearchPanel from './components/SearchPanel.vue';
import PlayerScreen from './components/PlayerScreen.vue';
import QueueList from './components/QueueList.vue';
import MobileBar from './components/MobileBar.vue';

const isPanelOpen = ref(false);     
const isQueueOpen = ref(true); 
const searchPanelRef = ref(null);
const playerScreenRef = ref(null); // 1. อ้างอิงไปหา PlayerScreen

const handleGlobalKeydown = (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.target.tagName === 'INPUT') {
    if (e.key === 'Escape') isPanelOpen.value = false;
    return;
  }

  // 2. ถ้ากด Spacebar และไม่ได้เปิดค้นหา -> สั่ง Play/Pause
  if (e.key === ' ') {
    if (!isPanelOpen.value) {
      e.preventDefault(); // กัน Spacebar เลื่อนหน้าจอ
      if (playerScreenRef.value) playerScreenRef.value.togglePlay();
    }
    return;
  }

  // ถ้าพิมพ์ตัวอักษร -> เปิดค้นหา
  if (e.key.length === 1) {
    if (!isPanelOpen.value) {
      e.preventDefault(); 
      isPanelOpen.value = true;
      if (searchPanelRef.value) {
        searchPanelRef.value.focusInput();
        searchPanelRef.value.appendText(e.key);
      }
    } else {
      if (searchPanelRef.value) searchPanelRef.value.focusInput();
    }
  }
};

onMounted(() => window.addEventListener('keydown', handleGlobalKeydown));
onUnmounted(() => window.removeEventListener('keydown', handleGlobalKeydown));

const closePanel = () => { isPanelOpen.value = false; }
</script>

<template>
  <div class="app-container">
    
    <div class="left-panel" :class="{ 'collapsed': !isPanelOpen }">
      <SearchPanel ref="searchPanelRef" @close-panel="closePanel" />
      <button v-if="isPanelOpen" @click="closePanel" class="btn-close-panel">✕ ปิด</button>
    </div>

    <div class="right-panel">
      <button class="btn-toggle-queue" @click="isQueueOpen = !isQueueOpen" :class="{ 'active': isQueueOpen }">
        {{ isQueueOpen ? '👉 ซ่อนคิว' : '👈 แสดงคิว' }}
      </button>

      <div class="content-row">
        <div class="player-wrapper">
          <PlayerScreen ref="playerScreenRef" />
        </div>

        <div class="queue-sidebar" :class="{ 'open': isQueueOpen }">
          <div class="queue-inner">
             <QueueList />
          </div>
        </div>
      </div>
    </div>

    <MobileBar />
  </div>
</template>

<style scoped>
.app-container { display: flex; height: 100vh; background: linear-gradient(135deg, #0f0c29, #302b63, #24243e); color: #fff; font-family: 'Prompt', sans-serif; overflow: hidden; }
.left-panel { flex: 0 0 30%; border-right: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; background: rgba(0,0,0,0.9); backdrop-filter: blur(10px); z-index: 30; transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); width: 30%; opacity: 1; position: relative; }
.left-panel.collapsed { flex: 0 0 0%; width: 0%; padding: 0; border: none; opacity: 0; overflow: hidden; }
.btn-close-panel { position: absolute; top: 10px; right: 10px; background: #ff4757; color: white; border: none; border-radius: 20px; padding: 5px 12px; cursor: pointer; z-index: 20; font-weight: bold; font-size: 0.8rem; }
.right-panel { flex: 1; display: flex; flex-direction: column; background: rgba(0,0,0,0.4); position: relative; overflow: hidden; }
.content-row { display: flex; flex: 1; width: 100%; height: 100%; overflow: hidden; }
.player-wrapper { flex: 1; display: flex; flex-direction: column; transition: all 0.4s ease; min-width: 0; justify-content: center; }
.queue-sidebar { width: 0; opacity: 0; overflow: hidden; transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1); background: rgba(0, 0, 0, 0.6); border-left: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; }
.queue-sidebar.open { width: 350px; opacity: 1; }
.queue-inner { width: 350px; height: 100%; display: flex; flex-direction: column; }
.btn-toggle-queue { position: absolute; top: 15px; right: 20px; z-index: 50; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.3); color: #fff; padding: 6px 14px; border-radius: 20px; font-size: 0.9rem; cursor: pointer; backdrop-filter: blur(4px); transition: 0.3s; }
.btn-toggle-queue:hover, .btn-toggle-queue.active { background: #00d2ff; color: #000; border-color: #00d2ff; }
@media (max-width: 768px) {
  .app-container { flex-direction: column; }
  .left-panel { flex: 0 0 auto; width: 100%; border-right: none; }
  .left-panel.collapsed { flex: 0 0 auto; width: 100%; display: flex; opacity: 1; }
  .btn-close-panel, .btn-toggle-queue { display: none; }
  .right-panel { flex: 1; width: 100%; padding-bottom: 60px; }
  .queue-sidebar { display: none; }
  .player-wrapper { width: 100%; }
}
</style>

<style>
/* Global Reset */
body { margin: 0; padding: 0; width: 100vw; height: 100vh; overflow: hidden; background: #000; }
#app { max-width: 100% !important; margin: 0 !important; padding: 0 !important; width: 100%; height: 100%; display: block !important; }
iframe#player { position: absolute; top: 0; left: 0; width: 100% !important; height: 100% !important; border: none; }
</style>
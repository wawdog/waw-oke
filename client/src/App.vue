<script setup>
import SearchPanel from './components/SearchPanel.vue';
import PlayerScreen from './components/PlayerScreen.vue';
import QueueList from './components/QueueList.vue';
import MobileBar from './components/MobileBar.vue';
</script>

<template>
  <div class="app-container">
    
    <div class="left-panel">
      <SearchPanel />
    </div>

    <div class="right-panel">
      <PlayerScreen />
      <QueueList />
    </div>

    <MobileBar />

  </div>
</template>

<style scoped>
.app-container { display: flex; height: 100vh; background: linear-gradient(135deg, #0f0c29, #302b63, #24243e); color: #fff; font-family: 'Prompt', sans-serif; overflow: hidden; }
.left-panel { flex: 0 0 25%; border-right: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; background: rgba(0,0,0,0.3); backdrop-filter: blur(10px); z-index: 5; }
.right-panel { flex: 1; display: flex; flex-direction: column; background: rgba(0,0,0,0.4); }

@media (max-width: 768px) {
  .app-container { flex-direction: column; }
  .left-panel { flex: 0 0 auto; width: 100%; border-right: none; background: transparent; backdrop-filter: none; }
  .right-panel { flex: 1; width: 100%; background: transparent; padding-bottom: 60px; }
}
</style>

<style>
/* Global Reset */
body { margin: 0; padding: 0; width: 100vw; height: 100vh; overflow: hidden; background: #000; }
#app { max-width: 100% !important; margin: 0 !important; padding: 0 !important; width: 100%; height: 100%; display: block !important; }
iframe#player { position: absolute; top: 0; left: 0; width: 100% !important; height: 100% !important; border: none; }
</style>
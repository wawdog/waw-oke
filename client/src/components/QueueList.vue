<script setup>
import { useKaraoke } from '../composables/useKaraoke';
const { queue, removeQueueItem, searchResults } = useKaraoke();
</script>

<template>
  <div class="queue-section" v-show="searchResults.length === 0">
    <div class="queue-header">
       <h3>📋 คิวเพลง ({{ queue.length }})</h3>
    </div>
    <ul class="song-list queue-list">
      <li v-for="(video, index) in queue" :key="index">
        <div class="number">{{ index + 1 }}.</div>
        <div class="info"><div class="title">{{ video.title }}</div></div>
        <button @click="removeQueueItem(index)" class="btn-del">❌</button>
      </li>
      <li v-if="queue.length === 0" class="queue-empty">คิวว่างจ้า... 😴</li>
    </ul>
  </div>
</template>

<style scoped>
.queue-section { flex: 1; overflow-y: auto; padding: 15px; background: rgba(0,0,0,0.2); }
.queue-header h3 { margin: 0 0 10px 0; color: #ff00cc; letter-spacing: 1px; }
.song-list li { display: flex; align-items: center; gap: 10px; padding: 8px; margin-bottom: 8px; background: rgba(255,255,255,0.05); border-radius: 8px; cursor: pointer; border: 1px solid transparent; }
.song-list li:hover { background: rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.3); }
.info { flex: 1; min-width: 0; }
.title { font-weight: 600; font-size: 0.9rem; color: #e0e0e0; }
.number { font-size: 1.1rem; font-weight: bold; color: #555; width: 25px; text-align: center; }
.btn-del { background: transparent; border: 1px solid #666; color: #666; width: 28px; height: 28px; border-radius: 50%; cursor: pointer; }
.btn-del:hover { border-color: #ff4757; color: #ff4757; }
.queue-empty { text-align: center; margin-top: 40px; color: #777; }

@media (max-width: 768px) {
  .btn-del { display: none !important; }
}
</style>
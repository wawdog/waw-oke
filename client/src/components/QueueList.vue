<script setup>
import { ref, onUnmounted } from 'vue';
import { useKaraoke } from '../composables/useKaraoke';
const { queue, removeQueueItem, moveQueueItem, isMobile } = useKaraoke();

// --- Drag & Drop สลับคิว ---
const dragIndex = ref(null);
const overIndex = ref(null);

const onDragStart = (index, e) => {
  dragIndex.value = index;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', String(index)); // Firefox ต้องมี data ถึงจะลากได้
};
const onDragOver = (index) => { overIndex.value = index; };
const onDrop = (index) => {
  if (dragIndex.value !== null) moveQueueItem(dragIndex.value, index);
  onDragEnd();
};
const onDragEnd = () => { dragIndex.value = null; overIndex.value = null; };

// --- 📱 ลากวางด้วยนิ้ว (มือถือ) : จับที่ ⋮⋮ แล้วลาก ---
// HTML5 drag & drop ใช้กับจอสัมผัสไม่ได้ เลยทำเองด้วย Pointer Events
const sectionRef = ref(null);
const dragOffset = ref(0);   // ระยะที่แถวถูกลาก (px) ไว้ให้แถวลอยตามนิ้ว
let touchDrag = null;        // { pointerId, startY, startScroll, lastY, raf }

const findIndexAt = (x, y) => {
  // ข้ามแถวที่กำลังลากอยู่ (มันลอยอยู่ใต้นิ้วพอดี)
  for (const el of document.elementsFromPoint(x, y)) {
    const li = el.closest && el.closest('li[data-index]');
    if (li && !li.classList.contains('dragging')) return Number(li.dataset.index);
  }
  return null;
};

const autoScroll = () => {
  if (!touchDrag) return;
  const box = sectionRef.value;
  if (box) {
    const r = box.getBoundingClientRect();
    const edge = 60;
    let speed = 0;
    if (touchDrag.lastY < r.top + edge) speed = -Math.ceil((r.top + edge - touchDrag.lastY) / 6);
    else if (touchDrag.lastY > r.bottom - edge) speed = Math.ceil((touchDrag.lastY - (r.bottom - edge)) / 6);
    if (speed) { box.scrollTop += speed; updateTouchDrag(); }
  }
  touchDrag.raf = requestAnimationFrame(autoScroll);
};

const updateTouchDrag = () => {
  const box = sectionRef.value;
  dragOffset.value = touchDrag.lastY - touchDrag.startY + ((box ? box.scrollTop : 0) - touchDrag.startScroll);
  const idx = findIndexAt(touchDrag.lastX, touchDrag.lastY);
  if (idx !== null) overIndex.value = idx;
};

const onHandleDown = (index, e) => {
  if (e.pointerType === 'mouse') return; // เมาส์ใช้ drag & drop ปกติ
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  dragIndex.value = index;
  overIndex.value = index;
  dragOffset.value = 0;
  touchDrag = { pointerId: e.pointerId, startY: e.clientY, lastY: e.clientY, lastX: e.clientX, startScroll: sectionRef.value ? sectionRef.value.scrollTop : 0, raf: 0 };
  touchDrag.raf = requestAnimationFrame(autoScroll);
  if (navigator.vibrate) navigator.vibrate(15);
};
const onHandleMove = (e) => {
  if (!touchDrag || e.pointerId !== touchDrag.pointerId) return;
  touchDrag.lastX = e.clientX;
  touchDrag.lastY = e.clientY;
  updateTouchDrag();
};
const endTouchDrag = (commit) => {
  if (!touchDrag) return;
  cancelAnimationFrame(touchDrag.raf);
  touchDrag = null;
  if (commit && dragIndex.value !== null && overIndex.value !== null) moveQueueItem(dragIndex.value, overIndex.value);
  dragOffset.value = 0;
  onDragEnd();
};
const onHandleUp = (e) => { if (touchDrag && e.pointerId === touchDrag.pointerId) endTouchDrag(true); };
const onHandleCancel = (e) => { if (touchDrag && e.pointerId === touchDrag.pointerId) endTouchDrag(false); };
onUnmounted(() => endTouchDrag(false));
</script>

<template>
  <div class="queue-section" ref="sectionRef">
    <div class="queue-header">
       <h3>📋 คิวเพลง ({{ queue.length }})</h3>
    </div>
    <ul class="song-list queue-list">
      <li
        v-for="(video, index) in queue"
        :key="video.qid || index"
        :data-index="index"
        :draggable="!isMobile"
        :class="{ dragging: dragIndex === index, 'touch-dragging': dragIndex === index && isMobile, 'drag-over': overIndex === index && dragIndex !== index }"
        :style="dragIndex === index && isMobile ? { transform: `translateY(${dragOffset}px) scale(1.03)` } : null"
        @dragstart="onDragStart(index, $event)"
        @dragover.prevent="onDragOver(index)"
        @drop.prevent="onDrop(index)"
        @dragend="onDragEnd"
      >
        <div
          class="handle"
          title="ลากเพื่อย้ายคิว"
          @pointerdown="onHandleDown(index, $event)"
          @pointermove="onHandleMove"
          @pointerup="onHandleUp"
          @pointercancel="onHandleCancel"
        >⋮⋮</div>
        <div class="number">{{ index + 1 }}.</div>
        <div class="info"><div class="title">{{ video.title }}</div></div>
        <div class="move-btns">
          <button @click.stop="moveQueueItem(index, index - 1)" :disabled="index === 0" class="btn-move" title="เลื่อนขึ้น">▲</button>
          <button @click.stop="moveQueueItem(index, index + 1)" :disabled="index === queue.length - 1" class="btn-move" title="เลื่อนลง">▼</button>
        </div>
        <button @click.stop="removeQueueItem(index)" class="btn-del">❌</button>
      </li>
      <li v-if="queue.length === 0" class="queue-empty">คิวว่างจ้า... 😴</li>
    </ul>
  </div>
</template>

<style scoped>
.queue-section { color-scheme: dark; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.25) transparent; flex: 1; overflow-y: auto; padding: 15px; background: rgba(0,0,0,0.2); }
.queue-header h3 { margin: 0 0 10px 0; color: #ff00cc; letter-spacing: 1px; }
.song-list { list-style: none; padding: 0; margin: 0; }
.song-list li { display: flex; align-items: center; gap: 10px; padding: 8px; margin-bottom: 8px; background: rgba(255,255,255,0.05); border-radius: 8px; cursor: grab; border: 1px solid transparent; transition: background 0.15s, border-color 0.15s, opacity 0.15s; }
.song-list li:hover { background: rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.3); }
.song-list li.dragging { opacity: 0.4; }
.song-list li.touch-dragging { opacity: 1; position: relative; z-index: 5; background: #2b2660; border-color: #ff00cc; box-shadow: 0 10px 25px rgba(0,0,0,0.6); transition: none; }
.song-list li.drag-over { border-color: #00d2ff; background: rgba(0,210,255,0.12); }
.handle { color: #666; font-size: 0.9rem; letter-spacing: -2px; user-select: none; -webkit-user-select: none; touch-action: none; cursor: grab; }
.info { flex: 1; min-width: 0; }
.title { font-weight: 600; font-size: 0.9rem; color: #e0e0e0; }
.number { font-size: 1.1rem; font-weight: bold; color: #555; width: 25px; text-align: center; }
.move-btns { display: flex; flex-direction: column; gap: 2px; }
.btn-move { background: transparent; border: 1px solid #555; color: #888; width: 24px; height: 16px; font-size: 0.6rem; line-height: 1; padding: 0; border-radius: 4px; cursor: pointer; }
.btn-move:hover:not(:disabled) { border-color: #00d2ff; color: #00d2ff; }
.btn-move:disabled { opacity: 0.25; cursor: default; }
.btn-del { background: transparent; border: 1px solid #666; color: #666; width: 28px; height: 28px; border-radius: 50%; cursor: pointer; }
.btn-del:hover { border-color: #ff4757; color: #ff4757; }
.queue-empty { text-align: center; margin-top: 40px; color: #777; cursor: default !important; }

@media (max-width: 768px) {
  .btn-del { display: none !important; }
  .song-list li { cursor: default; }
  .handle { font-size: 1.3rem; padding: 10px 6px 10px 2px; margin: -8px 0 -8px -4px; color: #888; }
  .move-btns { flex-direction: row; gap: 6px; }
  .btn-move { width: 36px; height: 32px; font-size: 0.85rem; border-radius: 8px; }
}
</style>

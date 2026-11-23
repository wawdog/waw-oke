import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import StageView from './StageView.vue'

// ?view=stage = จอร้องแยก (โชว์แค่วิดีโอ), ไม่งั้นเป็นจอหลักปกติ
const isStage = new URLSearchParams(window.location.search).get('view') === 'stage'

createApp(isStage ? StageView : App).mount('#app')

import { createApp } from 'vue'
import MotadataUI from '@/index.js'
import { registerIcons } from './icons'
import App from './App.vue'
import './playground.less'

registerIcons()

createApp(App).use(MotadataUI).mount('#app')

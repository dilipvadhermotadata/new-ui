<template>
  <div>
    <div class="timer">{{ formattedTime }}</div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

defineOptions({
  name: 'CallTimer',
})

// Props
const props = defineProps({
  startTime: { type: [Number, String], default: undefined },
  type: { type: String, default: 'increment' },
})

// Emits
const emit = defineEmits(['time-up'])

// Reactive state - match Vue 2 structure
const isRunning = ref(true)
const hours = ref(0)
const minutes = ref(0)
const secondes = ref(0)
const time = ref(0)
const timer = ref(null)

// Computed properties - match Vue 2 exactly
const prettyTime = computed(() => {
  const d = Number(time.value)
  const h = Math.floor(d / 3600)
  const m = Math.floor((d % 3600) / 60)
  const s = Math.floor((d % 3600) % 60)

  const hDisplay = h > 0 ? h : 0
  const mDisplay = m > 0 ? m : 0
  const sDisplay = s > 0 ? s : 0
  return hDisplay + ':' + mDisplay + ':' + sDisplay
})

// Apply prettify formatting like Vue 2 filter
const formattedTime = computed(() => {
  const data = prettyTime.value.split(':')
  let hours = data[0]
  let minutes = data[1]
  let seconds = data[2]

  if (hours < 10) {
    hours = '0' + hours
  }
  if (minutes < 10) {
    minutes = '0' + minutes
  }
  if (seconds < 10) {
    seconds = '0' + seconds
  }

  return hours + ':' + minutes + ':' + seconds
})

// Watch for startTime changes - match Vue 2 exactly
watch(
  () => props.startTime,
  (newValue) => {
    if (newValue) {
      if (typeof newValue === 'string') {
        const timeArray = newValue.split(':')
        const h = Math.floor(timeArray[0] * 60 * 60)
        const m = Math.floor(timeArray[1] * 60)
        const s = Math.floor(timeArray[2])
        time.value = h + m + s
      }
      if (typeof newValue === 'number') {
        time.value = newValue / 1000
      }
    }
  },
  { immediate: true }
)

// Methods
const start = () => {
  isRunning.value = true
  timer.value = setInterval(() => {
    if (props.type === 'increment') {
      time.value++
    } else if (props.type === 'decrement') {
      if (time.value > 0) {
        time.value--
      } else {
        emit('time-up')
        end()
      }
    }
  }, 1000)
}

const end = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
}

// Lifecycle hooks
onMounted(() => {
  start()
})

onBeforeUnmount(() => {
  end()
})

// Expose methods for external access if needed
defineExpose({
  start,
  end,
  time: time.value,
  isRunning: isRunning.value,
  hours: hours.value,
  minutes: minutes.value,
  secondes: secondes.value,
})
</script>

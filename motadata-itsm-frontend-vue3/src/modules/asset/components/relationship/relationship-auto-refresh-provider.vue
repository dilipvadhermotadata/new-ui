<template>
  <slot />
</template>
<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'

defineOptions({ name: 'AutoRefreshProvider' })

const props = defineProps({
  interval: { type: Number, default: 0, validator: (v) => v >= 0 },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'timer-count-change'])

const timer = ref(null)

const timerCounter = computed(() => {
  if (props.interval && props.interval > 0) {
    return props.interval * 60 * 1000
  }
  return null
})

const removeTimer = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
}

const updateTimer = (minutes) => {
  removeTimer()
  if (minutes === 0 || props.disabled || !minutes) {
    emit('timer-count-change', 0)
  } else {
    const intervalMs = minutes * 60 * 1000
    emit('timer-count-change', timerCounter.value)
    timer.value = setInterval(() => {
      emit('timer-count-change', timerCounter.value)
      emit('refresh')
    }, intervalMs)
  }
}

watch(
  () => props.interval,
  (newValue) => updateTimer(newValue),
  { immediate: true }
)

watch(
  () => props.disabled,
  (newValue) => {
    if (newValue) removeTimer()
    else updateTimer(props.interval)
  },
  { immediate: true }
)

onBeforeUnmount(removeTimer)

// expose
// eslint-disable-next-line no-unused-vars
const exposed = { timerCounter }
</script>

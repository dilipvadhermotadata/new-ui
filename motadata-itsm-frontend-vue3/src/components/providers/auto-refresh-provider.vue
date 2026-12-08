<template>
  <slot />
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import Bus from '@utils/emitter'

// Component name
defineOptions({
  name: 'AutoRefreshProvider',
})

// Props
const props = defineProps({
  moduleName: {
    type: String,
    required: true,
  },
  interval: {
    type: Number,
    default: null, // null means use preference store value
    validator: (value) => value === null || value >= 0,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['timer-count-change', 'refresh'])

// Stores
const preferenceStore = usePreferenceStore()

// Local state
const timer = ref(null)

// Computed properties
const autoRefreshInterval = computed(() => {
  // Use prop interval if provided, otherwise get from preferences
  if (props.interval !== null) {
    return props.interval
  }
  return preferenceStore.autoRefreshIntervalTime(props.moduleName) || 0
})

const timerCounter = computed(() => {
  if (autoRefreshInterval.value && autoRefreshInterval.value > 0) {
    return autoRefreshInterval.value * 60 * 1000 // Convert minutes to milliseconds (match Vue 2)
  }
  return 0
})

// Methods
const updateTimer = (minutes) => {
  removeTimer()

  if (!minutes || minutes === 0 || props.disabled) {
    emit('timer-count-change', 0)
  } else {
    const intervalMs = minutes * 60 * 1000
    // Emit initial timer count in milliseconds (match Vue 2)
    emit('timer-count-change', timerCounter.value)

    // Set up the interval
    timer.value = setInterval(() => {
      // Emit timer count for display update
      emit('timer-count-change', timerCounter.value)
      // Emit refresh event
      emit('refresh')
      // Also emit bus event for module refresh
      Bus.emit(`app:${props.moduleName}:list:refresh`)
    }, intervalMs)
  }
}

const removeTimer = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
}

// Watchers
watch(
  autoRefreshInterval,
  (newValue) => {
    updateTimer(newValue)
  },
  { immediate: true }
)

watch(
  () => props.disabled,
  (newValue) => {
    if (newValue) {
      removeTimer()
      emit('timer-count-change', 0)
    } else {
      updateTimer(autoRefreshInterval.value)
    }
  }
)

// Cleanup
onBeforeUnmount(() => {
  removeTimer()
})
</script>

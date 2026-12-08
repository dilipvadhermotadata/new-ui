<template>
  <div ref="observerTarget" class="observer-target"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

defineOptions({
  name: 'IntersectionObserverCmp',
})

// Props
const props = defineProps({
  root: {
    type: [HTMLElement, Object],
    default: null,
  },
  rootMargin: {
    type: String,
    default: '0px',
  },
  threshold: {
    type: [Number, Array],
    default: 0,
  },
})

// Emits
const emit = defineEmits(['isVisible'])

// Refs
const observerTarget = ref(null)
let observer = null

// Methods
const handleIntersect = (entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      emit('isVisible', true)
    }
  })
}

// Lifecycle
onMounted(() => {
  const options = {
    root: props.root,
    rootMargin: props.rootMargin,
    threshold: props.threshold,
  }

  observer = new IntersectionObserver(handleIntersect, options)

  if (observerTarget.value) {
    observer.observe(observerTarget.value)
  }
})

onUnmounted(() => {
  if (observer && observerTarget.value) {
    observer.unobserve(observerTarget.value)
    observer.disconnect()
  }
})
</script>

<style scoped>
.observer-target {
  width: 100%;
  height: 1px;
}
</style>

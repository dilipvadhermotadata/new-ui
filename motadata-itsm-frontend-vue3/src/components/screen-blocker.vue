<template>
  <div class="flex flex-1 flex-col min-h-0 bg-[var(--page-background-color)]">
    <div :class="[{ blur: isBlocked }, innerClass]" class="flex flex-1 flex-col min-h-0">
      <slot />
    </div>
    <div v-if="isBlocked" class="blocker flex items-center justify-center flex-col flex-1">
      <!-- <MLoader height="150" width="150" /> -->
      <h4 class="inline-block text-primary">{{ message }}</h4>
    </div>
  </div>
</template>

<script setup>
import { ref, provide, computed } from 'vue'

defineOptions({
  name: 'ScreenBlocker',
})

// Props
const props = defineProps({
  innerClass: {
    type: [Object, String],
    default: undefined,
  },
})

// Reactive data
const isBlocked = ref(false)
const message = ref('Loading...')

// Methods
const block = (newMessage = 'Loading...') => {
  isBlocked.value = true
  message.value = newMessage
}

const unblock = () => {
  isBlocked.value = false
}

// Provide context for child components
const ScreenBlockerContext = {
  block,
  unblock,
  isBlocked: computed(() => isBlocked.value),
}

provide('ScreenBlockerContext', ScreenBlockerContext)
</script>

<style lang="less" scoped>
.blocker {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 999999;
  color: var(--neutral-dark);
  background: rgba(255, 255, 255, 0.3);

  h1 {
    margin-top: 0;
    margin-bottom: 0;
    color: var(--neutral-dark);
  }
}

.blur {
  filter: blur(3px);
}
</style>

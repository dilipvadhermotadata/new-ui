<template>
  <span
    class="ai-gradient-icon inline-block w-4 h-4 bg-contain bg-no-repeat bg-center"
    :class="[variantClass, iconClass]"
    v-bind="$attrs"
    :aria-label="ariaLabel || undefined"
    :role="ariaLabel ? 'img' : undefined"
  />
</template>

<script setup>
import { computed } from 'vue'

defineOptions({ name: 'AiGradientIcon' })

// We keep the old props for compatibility with existing usages.
// "name" controls which fixed gradient icon variant we show.
const props = defineProps({
  name: { type: String, default: 'default' },
  iconClass: { type: [String, Array, Object], default: '' },
  ariaLabel: { type: String, default: '' },
})

const variantClass = computed(() => `ai-gradient-icon--${props.name || 'default'}`)
</script>

<style scoped lang="less">
// Default / fallback icon
.ai-gradient-icon--ai-enhance,
.ai-gradient-icon--default {
  background-image: url('@/assets/icons/ai-enhance.svg');
}

// Current variants using the same gradient asset
.ai-gradient-icon--response-generator {
  background-image: url('@/assets/icons/response-generator.svg');
}

.ai-gradient-icon--ai-solution {
  background-image: url('@/assets/icons/ai-enhance.svg');
}

.ai-gradient-icon--ai-summarizer {
  background-image: url('@/assets/icons/ai-summarizer.svg');
}

// Chat variant for AI chatbot
.ai-gradient-icon--chat {
  background-image: url('@/assets/icons/ai-enhance.svg');
}

.ai-gradient-icon--ask-ai {
  background-image: url('@/assets/icons/ask-ai.svg');
}

// When you add more gradient SVG assets, map them here, e.g.
// .ai-gradient-icon--summarizer {
//   background-image: url("@/assets/icons/ai-summarizer.svg");
// }
</style>

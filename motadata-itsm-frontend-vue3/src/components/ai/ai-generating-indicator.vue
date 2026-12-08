<template>
  <div
    v-if="visible"
    :class="[
      'ai-generating-indicator transition-all duration-500 ease-in-out fade',
      variant === 'editor'
        ? 'ai-generating-indicator--editor absolute left-3 bottom-1.25 z-[5] pointer-events-none'
        : '',
      variant === 'inline' ? 'ai-generating-indicator--inline inline-block' : '',
    ]"
  >
    <div class="ai-generating-content flex items-center gap-2 relative rounded-lg px-3.5 py-2.5">
      <MIcon :name="iconName" />
      <span
        class="ai-generating-text text-[13px] font-medium whitespace-nowrap text-[var(--page-text-color)]"
      >
        {{ text }}
      </span>
      <div class="ai-generating-dots flex items-center gap-[3px]">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  visible: {
    type: Boolean,
    default: true,
  },
  text: {
    type: String,
    default: 'Generating',
  },
  iconName: {
    type: String,
    default: 'tone-enhancer',
  },
  // editor: positioned bottom-left of editor; inline: normal flow
  variant: {
    type: String,
    default: 'editor',
  },
})

defineOptions({
  name: 'AiGeneratingIndicator',
})
</script>

<style scoped>
.ai-generating-indicator--editor {
  background: var(--page-background-color);
  animation: ai-fade-in 0.3s ease-out;
}

@keyframes ai-fade-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* The AI brand gradient (blue → purple → pink), not the older
   --ai-color-primary/secondary/tertiary blue → cyan → teal set. Stops and angle
   come from the shared --ai-gradient-* tokens so this pill matches Ask AI, the
   Summary card and every other AI surface in both themes. */
.ai-generating-content {
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ai-gradient-start) 8%, transparent) 0%,
    color-mix(in srgb, var(--ai-gradient-mid) 8%, transparent) 41.49%,
    color-mix(in srgb, var(--ai-gradient-end) 8%, transparent) 100%
  );
  border: 1px solid transparent;
  background-clip: padding-box;
  box-shadow: 0 4px 12px color-mix(in srgb, var(--ai-gradient-mid) 15%, transparent);
}

.ai-generating-content::before {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: 8px;
  padding: 1px;
  background: var(--ai-gradient-border);
  -webkit-mask:
    linear-gradient(var(--white-regular) 0 0) content-box,
    linear-gradient(var(--white-regular) 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(var(--white-regular) 0 0) content-box,
    linear-gradient(var(--white-regular) 0 0);
  mask-composite: exclude;
  pointer-events: none;
  z-index: -1;
}

.ai-generating-content :deep(.anticon) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  animation: ai-pulse 2s ease-in-out infinite;
}

.ai-generating-content :deep(.anticon svg) {
  display: block;
}

@keyframes ai-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
}

.ai-generating-dots span {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--ai-gradient-border);
  animation: ai-dot-bounce 1.4s ease-in-out infinite;
}

.ai-generating-dots span:nth-child(1) {
  animation-delay: 0s;
}

.ai-generating-dots span:nth-child(2) {
  animation-delay: 0.2s;
}

.ai-generating-dots span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes ai-dot-bounce {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.7;
  }
  30% {
    transform: translateY(-6px);
    opacity: 1;
  }
}
</style>

<template>
  <div class="split-btn inline-flex" :class="{ 'is-open': open }">
    <MButton
      :variant="variant"
      :shadow="false"
      class="split-btn__main !inline-flex items-center gap-1.5 !px-3"
      :disabled="disabled"
      @click="emit('click')"
    >
      <slot />
    </MButton>
    <!-- mx-0: antd puts an 8px margin on either side of an icon that follows a text span -->
    <MButton
      :variant="variant"
      :shadow="false"
      class="split-btn__caret !inline-flex items-center gap-1 !px-1.5 [&>.anticon]:!mx-0"
      :disabled="disabled"
      :aria-label="caretLabel"
      :aria-expanded="open"
      @click="emit('toggle')"
    >
      <slot name="caret" />
      <MIcon name="lucide-chevron-down" :size="caretSize" :class="{ 'rotate-180': open }" />
    </MButton>
  </div>
</template>

<script setup>
defineOptions({
  name: 'SplitButton',
})

defineProps({
  /** Rotates the caret and lets the consumer show a pressed state. */
  open: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  caretLabel: { type: String, default: undefined },
  caretSize: { type: String, default: 'md' },
  variant: { type: String, default: 'neutral-lighter' },
})

const emit = defineEmits(['click', 'toggle'])
</script>

<style scoped>
.split-btn__main {
  border-start-end-radius: 0 !important;
  border-end-end-radius: 0 !important;
}

.split-btn__caret {
  margin-inline-start: -1px;
  border-start-start-radius: 0 !important;
  border-end-start-radius: 0 !important;
}

/* keeps a hovered half's border above its neighbour's on the shared seam */
.split-btn__main:hover,
.split-btn__caret:hover {
  z-index: 1;
}
</style>

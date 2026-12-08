<template>
  <MTooltip>
    <template v-slot:trigger="triggerSlotData">
      <slot name="trigger" v-bind="triggerSlotData">
        <MButton
          variant="transparent"
          class="small-icon-button"
          :shadow="false"
          v-bind="$attrs"
          :aria-label="title"
        >
          <slot />
        </MButton>
      </slot>
    </template>
    {{ title }}
  </MTooltip>
</template>

<script setup>
// Prevent attribute fallthrough (e.g. @click) from binding to the root
// MTooltip in addition to the explicit v-bind="$attrs" on MButton. Without
// this, a single click bubbles through both bindings and fires the handler
// twice (e.g. "add paragraph" adding two textboxes per click).
defineOptions({
  name: 'EditorButton',
  inheritAttrs: false,
})

defineProps({
  title: { type: String, required: true },
})
</script>

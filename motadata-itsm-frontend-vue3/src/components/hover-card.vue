<template>
  <MTooltip
    :placement="placement"
    :mouse-enter-delay="mouseEnterDelay"
    :overlay-class-name="flush ? 'hover-card hover-card--flush' : 'hover-card'"
    :overlay-style="{ '--hover-card-max-width': `${maxWidth}px` }"
  >
    <template #trigger>
      <slot name="trigger" />
    </template>
    <slot name="content" />
  </MTooltip>
</template>

<script setup>
defineOptions({ name: 'HoverCard' })

defineProps({
  placement: { type: String, default: 'bottom' },
  mouseEnterDelay: { type: Number, default: 0.1 },
  /** Drop the card padding when the content lays out its own sections. */
  flush: { type: Boolean, default: false },
  /** Widest the card may grow before its content wraps or truncates. */
  maxWidth: { type: Number, default: 280 },
})
</script>

<style>
.ant-tooltip.hover-card {
  /* Ant caps the overlay at 250px, which would clip the card first. */
  max-width: var(--hover-card-max-width);
}

:root .ant-tooltip.hover-card .ant-tooltip-inner {
  min-width: 0;
  min-height: 0;
  max-width: var(--hover-card-max-width);
  padding: 8px 12px;
  color: var(--detail-text) !important;
  background: var(--dropdown-background) !important;
  border: 1px solid var(--field-border-color);
  /* This app's overlay radius (ui lib override/popover.less). */
  border-radius: 4px;
  box-shadow: var(--tooltip-box-shadow);
}

/* Flush content lays out (and sizes) its own sections. */
.ant-tooltip.hover-card--flush {
  max-width: none;
}

:root .ant-tooltip.hover-card--flush .ant-tooltip-inner {
  max-width: none;
  padding: 0;
}

.ant-tooltip.hover-card .ant-tooltip-arrow {
  display: none;
}
</style>

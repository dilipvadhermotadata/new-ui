<template>
  <div class="flex items-center gap-3">
    <!-- wrapper div, not a class on MSlider: it sets inheritAttrs:false, so a class put
         on it never reaches the root element and the track collapses to its handle -->
    <div class="db-slider flex-1 min-w-0" :class="{ 'db-slider__track--marked': marks }">
      <!-- update:modelValue, not change: MSlider lists `change` in its emits but never
           fires it (its handler is commented out), so the value never moved and the
           controlled slider snapped back on every drag -->
      <MSlider
        :model-value="modelValue"
        :min="min"
        :max="max"
        :step="step"
        :marks="marks"
        @update:modelValue="emitValue"
      />
    </div>
    <!-- wrapped for the same reason as the track: the scoped attribute does not reach
         MInputNumber's root, so Ant's `.ant-input-number-in-form-item { width: 100% }`
         wins and the field eats the whole row -->
    <div v-if="!marks" class="flex-none w-16">
      <MInputNumber
        :value="modelValue"
        :min="min"
        :max="max"
        :step="step"
        :precision="0"
        @change="emitValue"
      />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'SliderWithValue' })

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  // labelled stops, e.g. { 0: 'S', 1: 'M', 2: 'L' }; they name the value, so the
  // number input is dropped when present
  marks: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

// the number input clears to null; keep the last valid value rather than emitting null
const emitValue = (value) => {
  if (value === null || value === undefined) return
  emit('update:modelValue', Math.min(props.max, Math.max(props.min, value)))
}
</script>

<style lang="less" scoped>
// the handle's radius (14px handle); the slider is inset by it so the handle never
// crosses the drawer's clipping scroll edge, and the rail is stretched back out by it
@handle-inset: 7px;

// Ant sizes the rail from its railSize token (4px) and centres the handle on a
// railSize * 3 box, so thickening the rail means shrinking the padding by the same
// 1px to keep the two concentric.
:deep(.@{ant-prefix}-slider-horizontal) {
  padding-block: 3px;
  margin-inline: @handle-inset;

  .@{ant-prefix}-slider-rail,
  .@{ant-prefix}-slider-track {
    height: 6px;
  }

  // drawn edge to edge so the rail lines up with its field label
  .@{ant-prefix}-slider-rail {
    left: -@handle-inset;
    width: calc(100% + 2 * @handle-inset);
  }

  // the fill starts at the rail's drawn edge, not at the inset value 0
  .@{ant-prefix}-slider-track {
    margin-left: -@handle-inset;
    padding-left: @handle-inset;
    box-sizing: content-box;
  }

  // Ant's rail is a ~4% black fill, which vanishes on the dark drawer
  .@{ant-prefix}-slider-rail,
  &:hover .@{ant-prefix}-slider-rail {
    background: var(--field-border-color);
  }
}

// A solid thumb in the track's colour. That colour is Ant's primary token, which has no
// CSS variable, so the 2px ring it already draws is widened to the radius and fills
// the (border-box) circle instead of repeating the value here.
.db-slider :deep(.@{ant-prefix}-slider-handle) {
  border-width: 7px;
}

.db-slider__track--marked {
  // marks render a dot at each stop; the labels already mark them, and the dots at the
  // track's two ends read as stray artefacts
  :deep(.@{ant-prefix}-slider-dot) {
    display: none;
  }

  // Ant parks the labels at handleSize (10px), which leaves them touching the rail
  :deep(.@{ant-prefix}-slider-mark) {
    top: 18px;
  }

  :deep(.@{ant-prefix}-slider-mark-text) {
    font-size: var(--text-caption);
  }

  // Ant centres each label on its stop, so the end labels overhang the rail; pin them
  // to its edges instead (the transform is inline, hence !important)
  :deep(.@{ant-prefix}-slider-mark-text:first-child) {
    transform: translateX(-@handle-inset) !important;
  }

  :deep(.@{ant-prefix}-slider-mark-text:last-child) {
    transform: translateX(calc(-100% + @handle-inset)) !important;
  }
}
</style>

<!--
  Proposed Slider (Suggested Design System). Pick a value or a range on a
  scale. Always paired with a visible value (label or input) so it is never
  the only way to read or set the number.

  modelValue  number | [from, to] (range)
  min, max, step
  marks       [{ value, label }]
  withInput   shows TextField(s) next to the track
  unit        text after the value ("%", "days")
  disabled
  forceState  Storybook only: 'focus' (ring on the first thumb)
-->
<template>
  <div class="ds-slider" :class="disabled && 'ds-slider--disabled'">
    <div class="ds-slider__track-wrap">
      <div ref="track" class="ds-slider__track" @pointerdown="onTrackDown">
        <span class="ds-slider__fill" :style="{ left: pct(lo) + '%', width: pct(hi) - pct(lo) + '%' }" />
        <span
          v-for="(v, i) in thumbs"
          :key="i"
          class="ds-slider__thumb"
          :class="forceState === 'focus' && i === 0 && 'ds-slider__thumb--focus'"
          :style="{ left: pct(v) + '%' }"
          role="slider"
          :tabindex="disabled ? -1 : 0"
          :aria-valuemin="min"
          :aria-valuemax="max"
          :aria-valuenow="v"
          :aria-valuetext="`${v}${unit}`"
          :aria-disabled="disabled || undefined"
          :aria-label="isRange ? (i ? 'Maximum' : 'Minimum') : label"
          @pointerdown.stop="startDrag(i, $event)"
          @keydown="onKey(i, $event)"
        />
      </div>
      <div v-if="marks.length" class="ds-slider__marks">
        <span v-for="m in marks" :key="m.value" class="ds-slider__mark" :style="{ left: pct(m.value) + '%' }">{{ m.label ?? m.value }}</span>
      </div>
    </div>
    <div v-if="withInput" class="ds-slider__inputs">
      <DsTextField v-for="(v, i) in thumbs" :key="i" type="number" size="sm" :model-value="v" :disabled="disabled" style="width: 84px" @update:model-value="(n) => setThumb(i, n)">
        <template v-if="unit" #suffix>{{ unit }}</template>
      </DsTextField>
    </div>
    <span v-else-if="showValue" class="ds-slider__value">{{ isRange ? `${lo}–${hi}${unit}` : `${hi}${unit}` }}</span>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import DsTextField from './DsTextField.vue'

defineOptions({ name: 'DsSlider' })
const props = defineProps({
  modelValue: { type: [Number, Array], default: 0 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  marks: { type: Array, default: () => [] },
  withInput: { type: Boolean, default: false },
  showValue: { type: Boolean, default: true },
  unit: { type: String, default: '' },
  label: { type: String, default: 'Value' },
  disabled: { type: Boolean, default: false },
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['update:modelValue', 'change'])
const local = ref(props.modelValue)
watch(() => props.modelValue, (v) => (local.value = v))
const isRange = computed(() => Array.isArray(local.value))
const thumbs = computed(() => (isRange.value ? local.value : [local.value]))
const lo = computed(() => (isRange.value ? local.value[0] : props.min))
const hi = computed(() => (isRange.value ? local.value[1] : local.value))
const pct = (v) => ((v - props.min) / (props.max - props.min)) * 100
const clamp = (v) => {
  const n = Math.round((Number(v) - props.min) / props.step) * props.step + props.min
  return Math.min(props.max, Math.max(props.min, Number(n.toFixed(6))))
}
function setThumb(i, v) {
  if (props.disabled || v === '' || v == null || Number.isNaN(Number(v))) return
  let next = clamp(v)
  if (isRange.value) {
    const arr = [...local.value]
    arr[i] = next
    if (arr[0] > arr[1]) arr.reverse()
    next = arr
  }
  local.value = next
  emit('update:modelValue', next)
  emit('change', next)
}
// Drag, track click and arrow keys
const track = ref(null)
const valueAt = (x) => {
  const r = track.value.getBoundingClientRect()
  return props.min + ((x - r.left) / r.width) * (props.max - props.min)
}
function startDrag(i, e) {
  if (props.disabled) return
  e.preventDefault()
  e.target.focus?.()
  const move = (ev) => setThumb(i, valueAt(ev.clientX))
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
}
function onTrackDown(e) {
  if (props.disabled) return
  const v = valueAt(e.clientX)
  const i = isRange.value && Math.abs(v - local.value[1]) < Math.abs(v - local.value[0]) ? 1 : 0
  setThumb(i, v)
  startDrag(i, e)
}
function onKey(i, e) {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]
  if (e.key === 'Home') { e.preventDefault(); return setThumb(i, props.min) }
  if (e.key === 'End') { e.preventDefault(); return setThumb(i, props.max) }
  if (!d) return
  e.preventDefault()
  setThumb(i, thumbs.value[i] + d * props.step)
}
</script>

<style>
/* The product slider (ant + design/slider.less): 4px light rail, dark fill,
   14px white handle with a 2px dark ring. Only change: the value is always
   shown next to the track. */
.ds-slider { display: flex; align-items: flex-start; gap: 16px; width: 100%; font-size: var(--ds-text-body); color: var(--page-text-color); }
.ds-slider__track-wrap { flex: 1; min-width: 120px; padding: 10px 7px 0; }
.ds-slider__track { position: relative; height: 4px; border-radius: 2px; background: var(--neutral-lighter); cursor: pointer; touch-action: none; }
.ds-slider__fill { position: absolute; top: 0; height: 100%; border-radius: 2px; background: var(--page-text-color); }
.ds-slider__thumb {
  position: absolute; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; box-sizing: border-box;
  border-radius: 50%; background: var(--page-background-color); border: 2px solid var(--page-text-color);
  cursor: grab; transition: box-shadow 0.15s; touch-action: none;
}
.ds-slider__thumb:active { cursor: grabbing; }
.ds-slider__thumb:hover { box-shadow: 0 0 0 4px var(--neutral-lighter); }
.ds-slider__thumb:focus-visible,
.ds-slider__thumb--focus { outline: 2px solid var(--border-color-input-hover); outline-offset: 2px; }
.ds-slider__marks { position: relative; height: 20px; margin-top: 8px; }
.ds-slider__mark { position: absolute; transform: translateX(-50%); font-size: var(--ds-text-small); color: var(--neutral-regular); white-space: nowrap; }
.ds-slider__inputs { display: flex; gap: 8px; flex: none; }
.ds-slider__value { flex: none; min-width: 48px; padding-top: 2px; text-align: right; font-variant-numeric: tabular-nums; }
.ds-slider--disabled .ds-slider__track { cursor: not-allowed; }
.ds-slider--disabled .ds-slider__fill { background: var(--neutral-regular); opacity: 0.5; }
.ds-slider--disabled .ds-slider__thumb { border-color: var(--neutral-regular); cursor: not-allowed; opacity: 0.6; }
.ds-slider--disabled .ds-slider__thumb:hover { box-shadow: none; }
.ds-slider--disabled .ds-slider__value { color: var(--button-disabled-text); }
</style>

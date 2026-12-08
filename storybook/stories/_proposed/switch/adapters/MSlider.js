// <MSlider> → <DsSlider> (value shown next to the track)
import { h } from 'vue'
import DsSlider from '../../DsSlider.vue'
import { emitAll } from '../forms-util'

export default (p, slots, { bool }) => {
  const marks = p.marks && typeof p.marks === 'object'
    ? Object.entries(p.marks).map(([v, l]) => ({ value: Number(v), label: typeof l === 'object' ? l?.label : l }))
    : []
  const min = p.min ?? 0
  const max = p.max ?? 10 // the product default
  let value = p.modelValue !== undefined ? p.modelValue : p.value ?? p.defaultValue
  if (value == null) value = bool(p.range) ? [min, max] : min
  return h(DsSlider, {
    modelValue: value,
    min: Number(min),
    max: Number(max),
    step: Number(p.step ?? 1),
    marks,
    disabled: bool(p.disabled),
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': (v) => emitAll(p, ['onUpdate:modelValue', 'onUpdate:value', 'onChange'], v),
  })
}

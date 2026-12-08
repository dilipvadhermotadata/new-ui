// <MRadioGroup> → <DsRadio> (round options), or <DsSegmented> when drawn as buttons
// (asButton / variant="white"). Options from the prop or <MRadio> children.
import { h } from 'vue'
import DsRadio from '../../DsRadio.vue'
import DsSegmented from '../../DsSegmented.vue'
import { optionsFromSlot, normalizeOptions, emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) => {
  const options = p.options?.length ? normalizeOptions(p.options) : optionsFromSlot(slots.default, /Radio(Button)?$/)
  const buttons = bool(p.asButton) || p.variant === 'white' || optionsFromSlot(slots.default, /RadioButton$/).length > 0
  const value = p.modelValue !== undefined ? p.modelValue : p.value !== undefined ? p.value : p.defaultValue
  const update = (v) => {
    emitAll(p, ['onUpdate:modelValue', 'onUpdate:value'], v)
    emitAll(p, ['onChange'], { target: { value: v } })
  }
  if (buttons) {
    return h(DsSegmented, { modelValue: value, options, size: SIZE(p.size), block: bool(p.block), disabled: bool(p.disabled), class: p.class, style: p.style, 'onUpdate:modelValue': update })
  }
  return h(DsRadio, { modelValue: value, options, orientation: p.vertical || /flex-col|vertical/.test(String(p.class || '')) ? 'vertical' : 'horizontal', disabled: bool(p.disabled), name: p.name, class: p.class, style: p.style, 'onUpdate:modelValue': update })
}

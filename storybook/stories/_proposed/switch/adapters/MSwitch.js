// <MSwitch> → <DsSwitch>. The ON/OFF text slots are dropped (no text inside the switch).
import { h } from 'vue'
import DsSwitch from '../../DsSwitch.vue'
import { emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) =>
  h(
    DsSwitch,
    {
      modelValue: bool(p.modelValue !== undefined ? p.modelValue : p.checked ?? false),
      size: SIZE(p.size),
      loading: bool(p.loading),
      disabled: bool(p.disabled),
      class: p.class,
      style: p.style,
      'onUpdate:modelValue': (v) => emitAll(p, ['onUpdate:modelValue', 'onUpdate:checked', 'onChange'], v),
    },
    slots.default ? { default: slots.default } : undefined
  )

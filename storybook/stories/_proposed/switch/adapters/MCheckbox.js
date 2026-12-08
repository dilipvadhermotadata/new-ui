// <MCheckbox> → <DsCheckbox>
import { h } from 'vue'
import DsCheckbox from '../../DsCheckbox.vue'

export default (p, slots, { bool }) =>
  h(
    DsCheckbox,
    {
      modelValue: bool(p.modelValue ?? p.checked ?? p.defaultChecked ?? false),
      indeterminate: bool(p.indeterminate),
      disabled: bool(p.disabled),
      class: p.class,
      style: p.style,
      'onUpdate:modelValue': (v) => {
        p['onUpdate:modelValue']?.(v)
        p.onChange?.({ target: { checked: v, value: p.value } })
      },
    },
    slots.default ? { default: slots.default } : undefined
  )

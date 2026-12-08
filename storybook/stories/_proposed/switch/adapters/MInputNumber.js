// <MInputNumber> → <DsTextField type="number">
import { h } from 'vue'
import DsTextField from '../../DsTextField.vue'
import { emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) =>
  h(
    DsTextField,
    {
      type: 'number',
      modelValue: p.value !== undefined ? p.value : p.modelValue ?? p.defaultValue,
      size: SIZE(p.size),
      placeholder: p.placeholder,
      disabled: bool(p.disabled),
      invalid: p.status === 'error',
      readonly: bool(p.readOnly),
      class: p.class,
      style: p.style,
      onFocusout: p.onBlur,
      'onUpdate:modelValue': (v) => {
        let n = v === '' || v == null ? null : Number(v)
        if (n != null && p.max != null) n = Math.min(Number(p.max), n)
        if (n != null && p.min != null) n = Math.max(Number(p.min), n)
        emitAll(p, ['onUpdate:modelValue', 'onUpdate:value', 'onChange'], n)
      },
    },
    { ...(slots.prefix ? { prefix: slots.prefix } : {}), ...(slots.addonAfter || slots.suffix ? { suffix: slots.addonAfter || slots.suffix } : {}) }
  )

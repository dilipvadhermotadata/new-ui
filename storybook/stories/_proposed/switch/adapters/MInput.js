// <MInput type="text | textarea | number | search | password | datetime"> → <DsTextField> (datetime → <DsDatePicker>)
import { h } from 'vue'
import DsTextField from '../../DsTextField.vue'
import DsDatePicker from '../../DsDatePicker.vue'
import DsIcon from '../../DsIcon.vue'
import { emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) => {
  const type = p.type || 'text'
  const value = p.modelValue !== undefined ? p.modelValue : p.value
  const update = (v) => emitAll(p, ['onUpdate:modelValue', 'onUpdate:value', 'onChange'], v)

  if (type === 'datetime') {
    return h(DsDatePicker, { mode: 'datetime', modelValue: value, valueType: 'timestamp', placeholder: p.placeholder, disabled: bool(p.disabled), clearable: true, class: p.class, style: p.style, 'onUpdate:modelValue': update })
  }

  const onKeydown = (e) => {
    if (e.key !== 'Enter') return
    emitAll(p, ['onEnterKey', 'onPressEnter'], e)
    if (type === 'search') emitAll(p, ['onSearch'], e.target.value)
  }
  const prefix = slots.prefix || slots.addonBefore || (type === 'search' ? () => h(DsIcon, { name: 'lucide-search', size: 'sm' }) : null)
  const suffix = slots.suffix || slots.addonAfter

  return h(
    DsTextField,
    {
      modelValue: value,
      type: ['textarea', 'number', 'password', 'email'].includes(type) ? type : 'text',
      size: SIZE(p.size),
      placeholder: p.placeholder,
      disabled: bool(p.disabled),
      invalid: p.status === 'error',
      readonly: bool(p.readOnly ?? p.readonly),
      maxlength: p.maxlength ?? p.maxLength,
      rows: p.rows ?? (p.autoSize?.minRows || 3),
      clearable: bool(p.allowClear),
      id: p.id,
      class: p.class,
      style: p.style,
      onKeydown,
      onFocusin: p.onFocus,
      onFocusout: p.onBlur,
      'onUpdate:modelValue': update,
    },
    { ...(prefix ? { prefix } : {}), ...(suffix ? { suffix } : {}) }
  )
}

// <MDatePicker> → <DsDatePicker>. Same value type as the product: a timestamp (ms).
// show-time (on by default in the product) gives date + time; :show-time="false" date only.
import { h } from 'vue'
import DsDatePicker from '../../DsDatePicker.vue'
import { emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) => {
  const showTime = p.showTime === undefined ? true : p.showTime === '' ? true : !!p.showTime && p.showTime !== 'false'
  const value = p.modelValue !== undefined ? p.modelValue : p.value ?? p.defaultValue
  return h(DsDatePicker, {
    mode: showTime ? 'datetime' : 'date',
    modelValue: value == null || value === '' ? undefined : typeof value === 'object' && value?.valueOf ? Number(value.valueOf()) : value,
    valueType: 'timestamp',
    placeholder: p.placeholder && p.placeholder !== 'Select...' ? p.placeholder : undefined,
    clearable: p.allowClear === undefined ? true : bool(p.allowClear),
    disabled: bool(p.disabled),
    size: SIZE(p.size),
    invalid: p.status === 'error' || /invalid|error/.test(String(p.class || '')),
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': (v) => emitAll(p, ['onUpdate:modelValue', 'onUpdate:value', 'onChange'], v),
  })
}

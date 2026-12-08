// <MSelect> (options prop or <MSelectOption> / <MSelectOptGroup> children) → <DsSelect>
import { h } from 'vue'
import DsSelect from '../../DsSelect.vue'
import { optionsFromSlot, normalizeOptions, emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) => {
  const options = p.options?.length ? normalizeOptions(p.options) : optionsFromSlot(slots.default, /Option$/)
  const multiple = p.mode === 'multiple' || p.mode === 'tags'
  const value = p.value !== undefined ? p.value : p.modelValue !== undefined ? p.modelValue : p.defaultValue
  return h(DsSelect, {
    modelValue: value,
    options,
    multiple,
    searchable: bool(p.showSearch) || multiple,
    clearable: p.allowClear === undefined ? true : bool(p.allowClear),
    loading: bool(p.loading),
    invalid: p.status === 'error',
    disabled: bool(p.disabled),
    size: SIZE(p.size),
    placeholder: p.placeholder || 'Select',
    maxChips: p.maxTagCount ?? 2,
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': (v) => {
      emitAll(p, ['onUpdate:value', 'onUpdate:modelValue', 'onChange'], v)
      if (!multiple) emitAll(p, ['onSelect'], v)
    },
  })
}

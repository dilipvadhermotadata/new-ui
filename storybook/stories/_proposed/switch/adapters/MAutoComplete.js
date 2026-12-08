// <MAutoComplete> → <DsSelect searchable> (pick one of the suggestions; the suggested
// system has no free-text combobox, see the Select spec)
import { h } from 'vue'
import DsSelect from '../../DsSelect.vue'
import { normalizeOptions, emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) => {
  const list = p.options?.length ? p.options : p.dataSource || []
  return h(DsSelect, {
    modelValue: p.value !== undefined ? p.value : p.modelValue ?? p.defaultValue,
    options: normalizeOptions(list),
    searchable: true,
    clearable: p.allowClear === undefined ? true : bool(p.allowClear),
    disabled: bool(p.disabled),
    invalid: p.status === 'error',
    size: SIZE(p.size),
    placeholder: p.placeholder || 'Search...',
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': (v) => emitAll(p, ['onUpdate:value', 'onUpdate:modelValue', 'onChange', 'onSelect'], v),
  })
}

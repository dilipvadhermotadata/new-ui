// <MAutoComplete> → <DsAutoComplete> (a text field that suggests; typed text is kept).
// Options: :options / :data-source, or <MSelectOption> children in the #options / default slot
// (the product's integration mapping and SNMP table picker pass them that way).
import { h } from 'vue'
import DsAutoComplete from '../../DsAutoComplete.vue'
import { normalizeOptions, optionsFromSlot, emitAll, SIZE } from '../forms-util'

export default (p, slots, { bool }) => {
  const list = p.options?.length ? p.options : p.dataSource || []
  const fromSlot = optionsFromSlot(slots.options || slots.default, /Option/)
  const options = (list.length ? normalizeOptions(list) : fromSlot).map((o) => ({ value: o.value ?? o.label, label: o.label || String(o.value ?? '') })) // list shows label, field gets value (as Ant)
  return h(DsAutoComplete, {
    modelValue: p.value !== undefined ? p.value : p.modelValue ?? p.defaultValue ?? '',
    options,
    loading: bool(p.loading),
    clearable: bool(p.allowClear),
    disabled: bool(p.disabled),
    invalid: p.status === 'error',
    size: SIZE(p.size),
    placeholder: p.placeholder,
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': (v) => emitAll(p, ['onUpdate:value', 'onUpdate:modelValue', 'onChange'], v),
    onSearch: (v) => emitAll(p, ['onSearch'], v),
    onSelect: (v, o) => emitAll(p, ['onSelect'], v, o),
    onEnter: (v) => emitAll(p, ['onPressEnter'], v),
  })
}

// A standalone <MRadio> (outside a group) → one <DsRadio> option.
// Inside <MRadioGroup> the group adapter reads the children instead.
import { h } from 'vue'
import DsRadio from '../../DsRadio.vue'
import { textOf, emitAll } from '../forms-util'

export default (p, slots, { bool }) =>
  h(DsRadio, {
    options: [{ value: '__on', label: slots.default ? textOf(slots.default) : '' }],
    modelValue: bool(p.checked ?? p.defaultChecked) ? '__on' : undefined,
    disabled: bool(p.disabled),
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': () => emitAll(p, ['onClick', 'onChange'], { target: { checked: true, value: p.value } }),
  })

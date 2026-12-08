// <MFormItem> → <DsFormField> (label, required star, error / help under the control).
// <MForm> keeps the product form (validate() via ref), so only the field look switches.
// Only validateStatus="error" is shown as an error; warning / validating / success
// messages are shown as help text (the suggested system has one error style).
import { h } from 'vue'
import DsFormField from '../../DsFormField.vue'
import { textOf } from '../forms-util'

export default (p, slots, { bool }) => {
  const msg = typeof p.error === 'string' && p.error ? p.error : typeof p.help === 'string' ? p.help : undefined
  const isError = p.validateStatus === 'error' || (!p.validateStatus && typeof p.error === 'string' && !!p.error)
  return h(
    DsFormField,
    {
      label: p.label ?? (slots.label ? textOf(slots.label) : undefined),
      required: bool(p.required) || (Array.isArray(p.rules) && p.rules.some((r) => r?.required)),
      error: isError ? msg : undefined,
      help: isError ? undefined : msg,
      class: p.class,
      // The product form item leaves room under each field; keep the same rhythm.
      style: [{ marginBottom: '12px' }, p.style],
    },
    { default: () => slots.default?.() }
  )
}

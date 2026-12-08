// <MCheckboxGroup> (options prop or <MCheckbox> children) → a row of <DsCheckbox>
import { h, ref, defineComponent } from 'vue'
import DsCheckbox from '../../DsCheckbox.vue'
import { optionsFromSlot, normalizeOptions, emitAll } from '../forms-util'

// Keeps the checked values between renders when the story does not bind v-model.
const Group = defineComponent({
  props: ['p', 'options', 'disabled'],
  setup(props) {
    const own = ref(props.p.modelValue ?? props.p.value ?? props.p.defaultValue ?? [])
    return () => {
      const p = props.p
      const values = p.modelValue ?? p.value ?? own.value
      const toggle = (v, on) => {
        const next = on ? [...values.filter((x) => x !== v), v] : values.filter((x) => x !== v)
        own.value = next
        emitAll(p, ['onUpdate:modelValue', 'onUpdate:value', 'onChange'], next)
      }
      return h('div', { class: ['ds-check-group', p.class], style: p.style, role: 'group' },
        props.options.map((o) =>
          h(DsCheckbox, { key: String(o.value), label: o.label, modelValue: values.includes(o.value), disabled: props.disabled || o.disabled, 'onUpdate:modelValue': (on) => toggle(o.value, on) })
        )
      )
    }
  },
})

export default (p, slots, { bool }) => {
  const options = p.options?.length ? normalizeOptions(p.options) : optionsFromSlot(slots.default, /Checkbox$/)
  return h(Group, { p, options, disabled: bool(p.disabled) })
}

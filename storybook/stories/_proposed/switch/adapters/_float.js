// Suggested float buttons: a large icon-only Button (or Button with label when
// `description` is set) pinned to the bottom-right like the product's; a group
// stacks them, and with trigger="click" one primary button opens the stack.
import { h, defineComponent, ref, watch, provide, inject } from 'vue'
import DsButton from '../../DsButton.vue'
import DsIcon from '../../DsIcon.vue'
import { call } from './_vnodes'

const IN_GROUP = Symbol('ds-float-group')
const PIN = 'position:fixed;right:24px;bottom:48px;z-index:10;display:flex;flex-direction:column;align-items:flex-end;gap:12px'

export const FloatButtonS = defineComponent({
  name: 'MFloatButtonSuggested',
  props: { p: Object, slots: Object },
  setup(props) {
    const inGroup = inject(IN_GROUP, false)
    return () => {
      const { p, slots } = props
      const label = slots.description ? slots.description() : p.description
      const btn = h(
        DsButton,
        {
          variant: p.type === 'primary' ? 'primary' : 'secondary',
          size: 'lg',
          iconOnly: !label,
          title: typeof p.tooltip === 'string' ? p.tooltip : undefined,
          'aria-label': typeof p.tooltip === 'string' ? p.tooltip : undefined,
          href: p.href,
          onClick: p.onClick,
          style: 'box-shadow: var(--ds-shadow-sm)',
        },
        label
          ? { leading: slots.icon, default: () => label }
          : { default: () => (slots.icon ? slots.icon() : h(DsIcon, { name: 'lucide-plus' })) }
      )
      return inGroup ? btn : h('div', { class: p.class, style: [PIN, p.style] }, [btn])
    }
  },
})

export const FloatGroupS = defineComponent({
  name: 'MFloatButtonGroupSuggested',
  props: { p: Object, slots: Object },
  setup(props) {
    provide(IN_GROUP, true)
    const open = ref(!!props.p.open)
    watch(() => props.p.open, (v) => v !== undefined && (open.value = !!v))
    const set = (v) => { open.value = v; call(props.p['onUpdate:open'], v); call(props.p.onOpenChange, v) }
    return () => {
      const { p, slots } = props
      const menu = !!p.trigger
      const backdrop = (p.backdrop === '' || p.backdrop === true) && open.value
      return h('div', { class: p.class, style: [PIN, p.style] }, [
        backdrop ? h('div', { style: 'position:fixed;inset:0;background:var(--modal-backdrop-dim);z-index:-1', onClick: () => set(false) }) : null,
        !menu || open.value ? h('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:12px' }, slots.default?.()) : null,
        menu
          ? h(DsButton, { variant: p.type === 'primary' ? 'primary' : 'secondary', size: 'lg', iconOnly: true, 'aria-expanded': open.value, 'aria-label': 'Open actions', style: 'box-shadow: var(--ds-shadow-sm)', onClick: () => set(!open.value) },
              () => (open.value ? h(DsIcon, { name: 'x' }) : slots.icon ? slots.icon() : h(DsIcon, { name: 'lucide-plus' })))
          : null,
      ])
    }
  },
})

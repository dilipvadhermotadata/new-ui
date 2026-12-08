/**
 * Slot-based Accordion parts with DsAccordion's look, so product markup
 * (<MCollapse><MCollapsePanel header="…">…</MCollapsePanel></MCollapse>)
 * renders as the suggested Accordion without being rewritten.
 */
import { h, defineComponent, provide, inject, ref, watch } from 'vue'
import '../../DsAccordion.vue' // its <style> (ds-acc classes)
import DsIcon from '../../DsIcon.vue'

const KEY = Symbol('ds-acc')
const list = (v) => (v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v.map(String) : [String(v)])

export const AccordionGroup = defineComponent({
  name: 'DsAccordionGroup',
  props: { accordion: Boolean, bordered: { type: Boolean, default: true }, activeKey: [String, Number, Array], defaultActiveKey: [String, Number, Array] },
  emits: ['update:activeKey', 'change'],
  setup(props, { slots, emit }) {
    const open = ref(list(props.activeKey ?? props.defaultActiveKey))
    watch(() => props.activeKey, (v) => v !== undefined && (open.value = list(v)))
    provide(KEY, {
      isOpen: (k) => open.value.includes(String(k)),
      toggle: (k) => {
        k = String(k)
        const has = open.value.includes(k)
        open.value = has ? open.value.filter((x) => x !== k) : props.accordion ? [k] : [...open.value, k]
        const out = props.accordion ? open.value[0] : [...open.value]
        emit('update:activeKey', out)
        emit('change', out)
      },
    })
    return () => h('div', { class: ['ds-acc', props.bordered ? 'ds-acc--bordered' : 'ds-acc--flush'] }, slots.default?.())
  },
})

let uid = 0
export const AccordionPanel = defineComponent({
  name: 'DsAccordionPanel',
  props: { panelKey: [String, Number], header: String, disabled: Boolean, showArrow: { type: Boolean, default: true } },
  setup(props, { slots }) {
    const acc = inject(KEY, null)
    const local = ref(false)
    const id = `dsacc-${++uid}`
    const key = () => props.panelKey ?? props.header ?? id
    const isOpen = () => (acc ? acc.isOpen(key()) : local.value)
    const toggle = () => (acc ? acc.toggle(key()) : (local.value = !local.value))
    return () =>
      h('div', { class: ['ds-acc__item', isOpen() && 'ds-acc__item--open'] }, [
        h('h3', { class: 'ds-acc__heading' }, [
          h('button', { type: 'button', class: 'ds-acc__trigger', 'aria-expanded': String(isOpen()), 'aria-controls': id, disabled: props.disabled, onClick: toggle }, [
            props.showArrow
              ? h(DsIcon, { class: 'ds-acc__chevron', name: 'lucide-chevron-right' })
              : null,
            h('span', { class: 'ds-acc__title' }, slots.header ? slots.header() : props.header),
            slots.extra ? h('span', { class: 'ds-acc__meta', onClick: (e) => e.stopPropagation() }, slots.extra()) : null,
          ]),
        ]),
        isOpen() ? h('div', { id, role: 'region', class: 'ds-acc__panel' }, slots.default?.()) : null,
      ])
  },
})

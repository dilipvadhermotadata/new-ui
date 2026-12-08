// <MTab> + <MTabPane> children → <DsTabs> and the active pane's content.
// The panes are read from the default slot (like Ant does), so <MTabPane> needs no adapter.
import { h, defineComponent, ref, watch } from 'vue'
import DsTabs from '../../DsTabs.vue'
import { panesOf, call } from './_vnodes'

const TabsSwitch = defineComponent({
  name: 'MTabSuggested',
  props: { p: Object, slots: Object },
  setup(props) {
    const str = (v) => (v === undefined || v === null ? undefined : String(v))
    const initial = () => str(props.p.activeKey ?? props.p.value ?? props.p.defaultActive ?? props.p.defaultActiveKey)
    const active = ref(initial())
    watch(() => str(props.p.activeKey ?? props.p.value), (v) => v !== undefined && (active.value = v))
    return () => {
      const { p, slots } = props
      const panes = panesOf(slots.default?.() || [])
      const keys = panes.map((x) => x.key)
      const cur = keys.includes(active.value) ? active.value : keys[0]
      const vertical = ['left', 'right'].includes(p.position || p.tabPosition)
      const items = panes.map((x) => ({ key: x.key, label: x.label, disabled: x.disabled, render: x.render }))
      const select = (k) => {
        active.value = k
        call(p['onUpdate:activeKey'], k)
        call(p.onChange, k)
      }
      const pane = panes.find((x) => x.key === cur)
      return h('div', { class: ['ds-tabs-switch', p.class], style: [vertical ? 'display:flex;gap:16px' : '', p.style] }, [
        h('div', { style: vertical ? '' : 'margin-bottom:12px' }, [
          h(DsTabs, {
            items,
            modelValue: cur,
            variant: p.type === 'card' || p.type === 'editable-card' ? 'contained' : 'line',
            size: p.size === 'small' ? 'sm' : 'md',
            orientation: vertical ? 'vertical' : 'horizontal',
            'onUpdate:modelValue': select,
          }),
          slots.rightExtra || slots.tabBarExtraContent ? h('div', { style: 'margin-left:auto' }, (slots.rightExtra || slots.tabBarExtraContent)()) : null,
        ]),
        h('div', { class: 'ds-tabs-switch__panel', role: 'tabpanel', style: vertical ? 'flex:1;min-width:0' : '' },
          panes.filter((x) => x.key === cur || x.forceRender).map((x) =>
            h('div', { key: x.key, style: x.key === cur ? '' : 'display:none' }, x.content ? x.content() : [])
          )
        ),
      ])
    }
  },
})

export default (p, slots) => h(TabsSwitch, { p, slots })

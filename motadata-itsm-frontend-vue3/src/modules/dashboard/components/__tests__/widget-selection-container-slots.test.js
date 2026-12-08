import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h, defineComponent } from 'vue'

const route = vi.hoisted(() => ({ query: {} }))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => route,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request'] } }),
}))

const { startCreate, selectorMock } = vi.hoisted(() => {
  const startCreate = vi.fn()
  const selectorMock = (name) => async () => {
    const { h, defineComponent } = await import('vue')
    return {
      default: defineComponent({
        name,
        props: ['defaultSelected'],
        emits: ['item-updated', 'selection-change'],
        setup(_, { expose }) {
          expose({ startCreate })
          return () => h('div', { class: `selector-${name}` })
        },
      }),
    }
  }
  return { startCreate, selectorMock }
})

vi.mock('@/modules/dashboard/components/kpi-selector.vue', () => selectorMock('KpiSelector')())
vi.mock('@/modules/dashboard/components/widget-selector.vue', () =>
  selectorMock('WidgetSelector')()
)
vi.mock('@/modules/dashboard/components/shortcut-selector.vue', () =>
  selectorMock('ShortcutSelector')()
)

import WidgetSelectionContainer from '../widget-selection-container.vue'

const drawer = { show: vi.fn(), hide: vi.fn() }
const open = vi.fn()

const FlotoDrawer = defineComponent({
  name: 'FlotoDrawer',
  emits: ['hide'],
  setup(_, { slots, expose }) {
    expose(drawer)
    return () =>
      h('div', [
        slots.trigger?.({ open }),
        slots.default?.(),
        slots.actions?.({ hide: drawer.hide }),
      ])
  },
})

const MTab = defineComponent({
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey', 'change'],
  setup() {
    return () => h('div')
  },
})

const MButton = defineComponent({
  name: 'MButton',
  emits: ['click'],
  setup(_, { slots, attrs, emit }) {
    return () =>
      h(
        'button',
        { id: attrs.id, disabled: attrs.disabled, onClick: () => emit('click') },
        slots.default?.()
      )
  },
})

const WidgetTypePicker = defineComponent({
  name: 'WidgetTypePicker',
  emits: ['select'],
  setup() {
    return () => h('div', { class: 'type-picker' })
  },
})

const mountContainer = (props = {}) =>
  mount(WidgetSelectionContainer, {
    props,
    global: {
      stubs: {
        FlotoDrawer,
        MTab,
        MButton,
        WidgetTypePicker,
        FlotoFixedView: { template: '<div><slot /></div>' },
      },
    },
  })

const switchTab = async (wrapper, key) => {
  const tab = wrapper.findComponent({ name: 'MTab' })
  await tab.vm.$emit('update:activeKey', key)
  await tab.vm.$emit('change')
}

describe('WidgetSelectionContainer drawer behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    route.query = {}
  })

  it('opens from the trigger button and shows the type picker first', async () => {
    const wrapper = mountContainer()
    await wrapper.find('#add-widgets-btn').trigger('click')
    expect(open).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.type-picker').exists()).toBe(true)
  })

  it('disables Add until something is selected, then adds the selection and hides', async () => {
    const wrapper = mountContainer({ selectedKpiDashletIds: [9] })
    await switchTab(wrapper, 'kpi')
    expect(wrapper.find('.selector-KpiSelector').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'KpiSelector' }).props('defaultSelected')).toEqual([9])
    expect(wrapper.find('#add-to-dashbaord-btn').attributes('disabled')).toBeDefined()

    await wrapper.findComponent({ name: 'KpiSelector' }).vm.$emit('selection-change', [{ id: 1 }])
    expect(wrapper.find('#add-to-dashbaord-btn').attributes('disabled')).toBeUndefined()
    await wrapper.find('#add-to-dashbaord-btn').trigger('click')
    expect(drawer.hide).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('add-dashlets')).toEqual([
      [{ type: 'kpi', items: [{ id: 1 }], groupId: null }],
    ])
  })

  it('cancel hides the drawer', async () => {
    const wrapper = mountContainer()
    await wrapper.find('#cancel-btn').trigger('click')
    expect(drawer.hide).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['widget', 'WidgetSelector', 'selectedWidgetDashletIds'],
    ['shortcut', 'ShortcutSelector', 'selectedShortcutDashletIds'],
  ])('passes the already-added ids to the %s selector', async (tab, name, prop) => {
    const wrapper = mountContainer({ [prop]: [4, 5] })
    await switchTab(wrapper, tab)
    expect(wrapper.findComponent({ name }).props('defaultSelected')).toEqual([4, 5])
  })

  it('records edited item ids per tab and reports them', async () => {
    const wrapper = mountContainer()
    await switchTab(wrapper, 'widget')
    const selector = wrapper.findComponent({ name: 'WidgetSelector' })
    await selector.vm.$emit('item-updated', { id: 7 })
    await selector.vm.$emit('item-updated', { id: 8 })
    expect(wrapper.emitted('updated-items').at(-1)[0]).toEqual({ widget: ['7', '8'] })
  })

  it('resets state and reports empty edits when the drawer hides', async () => {
    const wrapper = mountContainer()
    await switchTab(wrapper, 'widget')
    await wrapper
      .findComponent({ name: 'WidgetSelector' })
      .vm.$emit('selection-change', [{ id: 1 }])
    await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(wrapper.emitted('updated-items').at(-1)[0]).toEqual({})
    expect(wrapper.find('.type-picker').exists()).toBe(true)
  })

  it('a type card opens the matching selector create form with the visualization', async () => {
    const wrapper = mountContainer()
    await wrapper
      .findComponent({ name: 'WidgetTypePicker' })
      .vm.$emit('select', { tab: 'widget', visulizationType: 'pie' })
    await flushPromises()
    expect(startCreate).toHaveBeenCalledWith({ visulizationType: 'pie' })

    await switchTab(wrapper, 'create')
    await wrapper.findComponent({ name: 'WidgetTypePicker' }).vm.$emit('select', { tab: 'kpi' })
    await flushPromises()
    expect(startCreate).toHaveBeenLastCalledWith({})
  })

  it('the free text card closes the drawer and asks the page for the form', async () => {
    const wrapper = mountContainer()
    wrapper.vm.openPicker('g1')
    expect(drawer.show).toHaveBeenCalledTimes(1)
    await wrapper
      .findComponent({ name: 'WidgetTypePicker' })
      .vm.$emit('select', { tab: 'free_text' })
    expect(drawer.hide).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('create-free-text')).toEqual([[{ groupId: 'g1' }]])
  })

  it('adds into the group the picker was opened from', async () => {
    const wrapper = mountContainer()
    wrapper.vm.openPicker('g2')
    await switchTab(wrapper, 'kpi')
    await wrapper.findComponent({ name: 'KpiSelector' }).vm.$emit('selection-change', [{ id: 3 }])
    await wrapper.find('#add-to-dashbaord-btn').trigger('click')
    expect(wrapper.emitted('add-dashlets')[0][0].groupId).toBe('g2')
  })

  it('opens on the requested tab when a customize setup is in the url', async () => {
    route.query = {
      _setup: encodeURIComponent(
        btoa(JSON.stringify({ defaultData: { customize: true, type: 'kpi' } }))
      ),
    }
    const wrapper = mountContainer()
    await flushPromises()
    expect(drawer.show).toHaveBeenCalledTimes(1)
    expect(wrapper.findComponent({ name: 'KpiSelector' }).exists()).toBe(true)
  })

  it('ignores a setup without customize and a malformed one', () => {
    route.query = {
      _setup: encodeURIComponent(btoa(JSON.stringify({ defaultData: { type: 'kpi' } }))),
    }
    mountContainer()
    route.query = { _setup: '%%%not-base64' }
    expect(() => mountContainer()).not.toThrow()
    expect(drawer.show).not.toHaveBeenCalled()
  })
})

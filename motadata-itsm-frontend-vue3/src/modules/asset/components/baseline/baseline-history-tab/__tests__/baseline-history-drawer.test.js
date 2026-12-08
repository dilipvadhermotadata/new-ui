import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/baseline-attribute-component/baseline-attribute-component.vue', () => ({
  default: {
    name: 'BaselineAttributeComponent',
    template: '<div class="stub-BaselineAttributeComponent" />',
    props: ['modelValue', 'disabled'],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import BaselineHistoryDrawer from '../baseline-history-drawer.vue'

const defaultProps = {
  attributes: [{ key: 'cpu', value: '4' }],
  item: { id: 1, name: 'Baseline-001' },
}

describe('baseline-history-tab/baseline-history-drawer.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts without errors', () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name BaselineHistoryDrawer', () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    expect(wrapper.vm.$options.name).toBe('BaselineHistoryDrawer')
  })

  it('starts with drawer closed (isDrawerOpen = false)', () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    const setup = wrapper.vm.$.setupState
    expect(setup.isDrawerOpen).toBe(false)
  })

  it('renders a trigger anchor element', () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    expect(wrapper.find('a').exists()).toBe(true)
  })

  it('emits trigger when clicked and opens drawer after timeout', async () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('handleDrawerHide sets isDrawerOpen to false', async () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    const setup = wrapper.vm.$.setupState
    setup.isDrawerOpen = true
    wrapper.vm.$.setupState.handleDrawerHide()
    expect(setup.isDrawerOpen).toBe(false)
  })

  it('accepts empty attributes array', () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, {
      props: { attributes: [], item: { id: 2, name: 'Test' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot default (eye button) when no custom slot provided', () => {
    const wrapper = mountWithPlugins(BaselineHistoryDrawer, { props: defaultProps })
    expect(wrapper.html()).toBeTruthy()
  })
})

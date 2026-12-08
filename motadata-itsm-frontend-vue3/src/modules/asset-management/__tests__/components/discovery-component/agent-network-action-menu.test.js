import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/update.vue',
  () => ({
    default: {
      name: 'UpdateAction',
      props: ['item', 'moduleName', 'updateFn'],
      emits: ['trigger'],
      template: '<i />',
    },
  })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/delete.vue',
  () => ({
    default: {
      name: 'DeleteAction',
      props: ['moduleName', 'handleDeleteItems'],
      emits: ['trigger'],
      template: '<i />',
    },
  })
)

import AgentNetworkActionMenu from '@/modules/asset-management/components/discovery-component/agent-network-action-menu.vue'

describe('AgentNetworkActionMenu', () => {
  let wrapper
  const defaultProps = {
    moduleName: 'agent_installation',
    resourceId: 10,
    deleteFn: vi.fn(() => Promise.resolve()),
    updateFn: vi.fn(() => Promise.resolve()),
    item: { id: 10, name: 'Agent 1' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentNetworkActionMenu, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('handleDeleteItems calls deleteFn with resourceId', () => {
    const deleteFn = vi.fn(() => Promise.resolve())
    const w = shallowMount(AgentNetworkActionMenu, {
      props: { ...defaultProps, resourceId: 99, deleteFn },
      global: { plugins: [createPinia()] },
    })
    w.vm.handleDeleteItems()
    expect(deleteFn).toHaveBeenCalledWith(99)
  })

  it('handleUpdateItems calls updateFn with item', () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const item = { id: 10, name: 'Agent 1' }
    const w = shallowMount(AgentNetworkActionMenu, {
      props: { ...defaultProps, item, updateFn },
      global: { plugins: [createPinia()] },
    })
    w.vm.handleUpdateItems()
    expect(updateFn).toHaveBeenCalledWith(item)
  })

  it('emits bulk-update-error on handleFailedResponse', () => {
    wrapper.vm.handleFailedResponse({
      failed: [{ id: 10, message: 'Err' }],
      items: [{ id: 10, displayName: 'A', name: 'a' }],
    })
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })
})

describe('AgentNetworkActionMenu template', () => {
  const hideSpy = vi.fn()
  const updateMenuItems = vi.fn()
  const mountIt = (props = {}) =>
    mount(AgentNetworkActionMenu, {
      props: {
        moduleName: 'agent_installation',
        resourceId: 10,
        deleteFn: vi.fn(() => Promise.resolve('del')),
        updateFn: vi.fn(() => Promise.resolve('upd')),
        item: { id: 10, name: 'A' },
        ...props,
      },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoActionMenuWrapper: {
            name: 'FlotoActionMenuWrapper',
            methods: { updateMenuItems },
            render() {
              return h('div', this.$slots.default?.())
            },
          },
          MDropdown: {
            name: 'MDropdown',
            emits: ['show'],
            methods: { hide: hideSpy },
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.menu?.()])
            },
          },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders both actions with the module and item', () => {
    const w = mountIt()
    expect(w.findComponent({ name: 'UpdateAction' }).props('item')).toEqual({ id: 10, name: 'A' })
    expect(w.findComponent({ name: 'UpdateAction' }).props('moduleName')).toBe('agent_installation')
    expect(w.findComponent({ name: 'DeleteAction' }).props('moduleName')).toBe('agent_installation')
  })

  it('action callbacks delegate to delete/update props', async () => {
    const w = mountIt()
    expect(await w.findComponent({ name: 'DeleteAction' }).props('handleDeleteItems')()).toBe('del')
    expect(await w.findComponent({ name: 'UpdateAction' }).props('updateFn')()).toBe('upd')
    expect(w.props('deleteFn')).toHaveBeenCalledWith(10)
    expect(w.props('updateFn')).toHaveBeenCalledWith({ id: 10, name: 'A' })
  })

  it('action trigger events hide the dropdown', () => {
    const w = mountIt()
    w.findComponent({ name: 'UpdateAction' }).vm.$emit('trigger')
    w.findComponent({ name: 'DeleteAction' }).vm.$emit('trigger')
    expect(hideSpy).toHaveBeenCalledTimes(2)
  })

  it('dropdown show asks the wrapper to refresh menu items', () => {
    const w = mountIt()
    w.findComponent({ name: 'MDropdown' }).vm.$emit('show')
    expect(updateMenuItems).toHaveBeenCalledTimes(1)
  })

  it('handleFailedResponse drops failures without a matching item', () => {
    const w = mountIt()
    w.vm.handleFailedResponse({
      failed: [
        { id: 1, message: 'm' },
        { id: 2, message: 'n' },
      ],
      items: [{ id: 1, displayName: 'D', name: 'N' }],
    })
    expect(w.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, message: 'm', subject: 'D', name: 'N' },
    ])
  })
})

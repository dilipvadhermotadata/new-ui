import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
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
vi.mock('@/modules/asset-management/api/agent-network-scan-api', () => ({
  getAvailableComputersAgentNetworkScanApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import AgentNetworkScanComputerSelectionList from '@/modules/asset-management/components/discovery-component/agent-network-scan-computer-selection-list.vue'

describe('AgentNetworkScanComputerSelectionList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentNetworkScanComputerSelectionList, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has 2 columns', () => {
    expect(wrapper.vm.tableColumns).toHaveLength(2)
  })

  it('actionSticked starts empty', () => {
    expect(wrapper.vm.actionSticked).toEqual([])
  })

  it('stickActionFor adds item id to actionSticked', () => {
    wrapper.vm.stickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item id from actionSticked', () => {
    wrapper.vm.actionSticked = [5, 6]
    wrapper.vm.unStickActionFor({ id: 5 })
    expect(wrapper.vm.actionSticked).not.toContain(5)
    expect(wrapper.vm.actionSticked).toContain(6)
  })

  it('fetchTicketFn calls api when no fetchFn provided', async () => {
    const { getAvailableComputersAgentNetworkScanApi } =
      await import('@/modules/asset-management/api/agent-network-scan-api')
    await wrapper.vm.fetchTicketFn(10, 0)
    expect(getAvailableComputersAgentNetworkScanApi).toHaveBeenCalled()
  })
})

import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { getAvailableComputersAgentNetworkScanApi } from '@/modules/asset-management/api/agent-network-scan-api'

describe('AgentNetworkScanComputerSelectionList slots and fetch', () => {
  const remove = vi.fn()
  const item = { id: 4, hostName: 'host-1', dn: 'OU=x' }
  const Crud = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn'],
    render() {
      const s = this.$slots
      return h('div', [
        s.form?.(),
        s.hostName?.({ item }),
        s.dn?.({ item }),
        s.actions?.({ item, remove }),
        s.default?.({ z: 1 }),
      ])
    },
  }
  const mountIt = (props = {}, slots = {}) =>
    mount(AgentNetworkScanComputerSelectionList, {
      props,
      slots,
      global: { stubs: { FlotoCrudContainer: Crud, FlotoDeleteBtn: true } },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders host name and dn cells', () => {
    const w = mountIt()
    expect(w.text()).toContain('host-1')
    expect(w.text()).toContain('OU=x')
  })

  it('delete button confirm triggers remove', () => {
    const w = mountIt({ hoverableActions: true })
    expect(w.find('td.hover-action-container').exists()).toBe(true)
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
  })

  it('custom action slot receives stick helpers that mark the row sticky', async () => {
    let scope
    const w = mountIt(
      {},
      {
        action: (s) => {
          scope = s
          return h('b')
        },
      }
    )
    scope.stickAction()
    await w.vm.$nextTick()
    expect(w.find('td.sticky-action').exists()).toBe(true)
    scope.unstickAction()
    await w.vm.$nextTick()
    expect(w.find('td.sticky-action').exists()).toBe(false)
  })

  it('re-emits selection-change from the container', () => {
    const w = mountIt()
    w.findComponent(Crud).vm.$emit('selection-change', [1, 2])
    expect(w.emitted('selection-change')[0][0]).toEqual([1, 2])
  })

  it('fetch uses props.fetchFn with hostName filter from ids', async () => {
    const fetchFn = vi.fn(() => Promise.resolve([]))
    const w = mountIt({ fetchFn, ids: ['a'] })
    await w.findComponent(Crud).props('fetchFn')(10, 5)
    expect(fetchFn).toHaveBeenCalledWith({ hostName: ['a'] }, {}, 10, 5)
  })

  it('fetch falls back to api with formData', async () => {
    const formData = { x: 1 }
    const w = mountIt({ formData })
    await w.findComponent(Crud).props('fetchFn')(10, 0)
    expect(getAvailableComputersAgentNetworkScanApi).toHaveBeenCalledWith({}, formData)
  })

  it('refresh delegates to list ref', () => {
    const w = mountIt()
    const spy = vi.fn()
    w.vm.$.setupState.list = { refresh: spy }
    w.vm.refresh()
    expect(spy).toHaveBeenCalled()
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

const mockGetProxyServerConfigApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockSaveProxyServerConfigApi = vi.fn().mockResolvedValue({ id: 1 })
const mockCreateProxyServerConfigApi = vi.fn().mockResolvedValue({ id: 2 })
const mockDeleteProxyServerApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/patch-management/patch-management-api', () => ({
  getProxyServerConfigApi: (...a) => mockGetProxyServerConfigApi(...a),
  saveProxyServerConfigApi: (...a) => mockSaveProxyServerConfigApi(...a),
  createProxyServerConfigApi: (...a) => mockCreateProxyServerConfigApi(...a),
  deleteProxyServerApi: (...a) => mockDeleteProxyServerApi(...a),
}))
vi.mock('../../components/proxy-server-config-form.vue', () => ({
  default: { template: '<div />', name: 'ProxyServerConfiguration' },
}))
vi.mock('../../components/proxy-test-connection-btn.vue', () => ({
  default: { template: '<div />', name: 'ProxyTestConnectionBtn' },
}))

import ProxyServerConfigView from '../proxy-server-config-view.vue'

function mount() {
  return shallowMount(ProxyServerConfigView)
}

describe('ProxyServerConfigView', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('getProxyData calls getProxyServerConfigApi with searchTerm', async () => {
    const wrapper = mount()
    wrapper.vm.searchTerm = 'test'
    await wrapper.vm.getProxyData(10, 0)
    expect(mockGetProxyServerConfigApi).toHaveBeenCalledWith({ name: 'test' }, 10, 0)
  })

  it('addProxyServer sets enabled:true and calls createProxyServerConfigApi', async () => {
    const wrapper = mount()
    await wrapper.vm.addProxyServer({ name: 'proxy1' })
    expect(mockCreateProxyServerConfigApi).toHaveBeenCalledWith({ name: 'proxy1', enabled: true })
  })

  it('deleteProxyServer calls deleteProxyServerApi with id', async () => {
    const wrapper = mount()
    await wrapper.vm.deleteProxyServer({ id: 5 })
    expect(mockDeleteProxyServerApi).toHaveBeenCalledWith(5)
  })

  it('updateProxyType calls saveProxyServerConfigApi', async () => {
    const wrapper = mount()
    await wrapper.vm.updateProxyType({ id: 1, name: 'updated' })
    expect(mockSaveProxyServerConfigApi).toHaveBeenCalledWith({ id: 1, name: 'updated' })
  })

  it('toggleProxyServer calls updateFn with item', () => {
    const wrapper = mount()
    const updateFn = vi.fn()
    wrapper.vm.toggleProxyServer({ id: 1, enabled: true }, updateFn)
    expect(updateFn).toHaveBeenCalledWith({ id: 1, enabled: true })
  })

  it('tableColumns has 6 columns', () => {
    const wrapper = mount()
    expect(wrapper.vm.tableColumns).toHaveLength(6)
  })

  it('tableColumns keys match the expected slot names', () => {
    const wrapper = mount()
    expect(wrapper.vm.tableColumns.map((c) => c.key)).toEqual([
      'name', 'type', 'host', 'port', 'enabled', 'actions',
    ])
  })

  describe('full mount: slot templates render', () => {
    const slotStubs = {
      AdminPage: { template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template: `<div>
          <slot name="add-controls" :create="() => {}" :refreshList="() => {}" />
          <slot name="form-header" :item="{ id: 1 }" />
          <slot name="form-items" :item="{ proxyType: 'HTTP', proxyHost: 'h', proxyPort: 80 }" />
          <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: 1 }" :processing="false" :validate="() => {}" />
          <slot name="name" :item="{ id: 1, name: 'p' }" :edit="() => {}" />
          <slot name="type" :item="{ proxyType: 'HTTP' }" />
          <slot name="host" :item="{ proxyHost: 'h' }" />
          <slot name="port" :item="{ proxyPort: 80 }" />
          <slot name="enabled" :item="{ enabled: true }" :update="() => {}" />
          <slot name="actions" :remove="() => {}" :edit="() => {}" />
        </div>`,
      },
      MRow: { template: '<div><slot /></div>' },
      MCol: { template: '<div><slot /></div>' },
      MInput: { template: '<input />', props: ['modelValue'] },
      MIcon: { template: '<i />' },
      MButton: { template: '<button><slot /></button>' },
      MSwitch: { template: '<input type="checkbox" />', emits: ['change'] },
      MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
      FlotoAnchorLink: { template: '<a><slot /></a>' },
      FlotoDeleteBtn: { template: '<button class="del" />' },
    }

    it('renders all slot variants without throwing', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ProxyServerConfigView, { global: { stubs: slotStubs } })
      expect(w.exists()).toBe(true)
      expect(w.html()).toContain('HTTP')
    })

    it('add-form-header reflects edit/add by item.id', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const FCC = {
        name: 'FlotoCrudContainer',
        template: '<div><slot name="form-header" :item="{}" /></div>',
      }
      const w = m(ProxyServerConfigView, { global: { stubs: { ...slotStubs, FlotoCrudContainer: FCC } } })
      // item without id => 'add' label
      expect(w.html()).toContain('add')
    })
  })
})

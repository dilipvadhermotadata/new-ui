import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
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
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ user: { value: { id: 1 } } })),
}))
vi.mock('@/modules/asset-management/api/agent-discovery-progress-api.js', () => ({
  getAgentDiscoveryProgressApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api.js', () => ({
  getAgentSettingApi: vi.fn(() => Promise.resolve({ optForMoreSecureCommunication: false })),
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock(
  '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-progress-history.vue',
  () => ({
    default: { name: 'AgentProgressHistory', template: '<span/>' },
  })
)

import AgentDiscoveryProgressListContainer from '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-discovery-progress-list-container.vue'

describe('AgentDiscoveryProgressListContainer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentDiscoveryProgressListContainer, {
      props: { status: 'completed' },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has status key', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('status')
  })

  it('currentSelectedItemId defaults to null', () => {
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })

  it('getDiscoveryProgress uses completed statuses', async () => {
    const { getAgentDiscoveryProgressApi } =
      await import('@/modules/asset-management/api/agent-discovery-progress-api.js')
    await wrapper.vm.getDiscoveryProgress(10, 0)
    expect(getAgentDiscoveryProgressApi).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: expect.arrayContaining(['completed']) }),
      10,
      0
    )
  })

  it('accepts running status', () => {
    const w = shallowMount(AgentDiscoveryProgressListContainer, {
      props: { status: 'running' },
      global: { plugins: [createPinia()] },
    })
    expect(w.exists()).toBe(true)
  })
})

describe('AgentDiscoveryProgressListContainer slots', () => {
  const baseItem = {
    id: 5,
    networkName: 'Net',
    action: 'scan',
    status: 'completed',
    totalCount: 10,
    successCount: 7,
    failedCount: 3,
    credentialProfileName: 'Prof',
    networkScanStartDate: 111,
    networkScanEndDate: 222,
    report: { refFileName: 'ref.csv', realName: 'real.csv' },
  }
  const makeCrud = (item) => ({
    name: 'FlotoCrudContainer',
    render() {
      return h(
        'div',
        Object.entries(this.$slots).map(([n, slot]) => h('div', { 'data-slot': n }, slot({ item })))
      )
    },
  })
  const mountWith = (item, props = { status: 'completed' }) =>
    mount(AgentDiscoveryProgressListContainer, {
      props,
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: makeCrud(item),
          FlotoDrawer: {
            name: 'FlotoDrawer',
            props: ['open'],
            emits: ['hide'],
            template:
              '<div class="drawer" :data-open="open"><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
          },
          MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
          FlotoDownloadLink: {
            props: ['fileName', 'url'],
            template: '<a class="dl" :data-url="url" :data-name="fileName"><slot /></a>',
          },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders cell values from the item', () => {
    const w = mountWith(baseItem)
    expect(w.find('[data-slot="networkName"]').text()).toBe('Net')
    expect(w.find('[data-slot="action"]').text()).toBe('scan')
    expect(w.find('[data-slot="status"]').text()).toBe('completed')
    expect(w.find('[data-slot="totalCount"]').text()).toBe('10')
    expect(w.find('[data-slot="successCount"]').text()).toBe('7')
    expect(w.find('[data-slot="failedCount"]').text()).toBe('3')
    expect(w.find('[data-slot="credentialProfileName"]').text()).toBe('Prof')
    expect(w.find('[data-slot="networkScanStartDate"]').text()).toBe('111')
    expect(w.find('[data-slot="networkScanEndDate"]').text()).toBe('222')
  })

  it('falls back to placeholders and zero counts', () => {
    const w = mountWith({ id: 1, action: '', report: {} })
    expect(w.find('[data-slot="networkName"]').text()).toBe('---')
    expect(w.find('[data-slot="action"]').text()).toBe('---')
    expect(w.find('[data-slot="credentialProfileName"]').text()).toBe('---')
    expect(w.find('[data-slot="totalCount"]').text()).toBe('0')
    expect(w.find('[data-slot="successCount"]').text()).toBe('0')
    expect(w.find('[data-slot="failedCount"]').text()).toBe('0')
  })

  it('opens and hides the history drawer for the row', async () => {
    const w = mountWith(baseItem)
    expect(w.find('.drawer').attributes('data-open')).toBe('false')
    const buttons = w.findAll('.drawer button')
    await buttons[0].trigger('click')
    expect(w.vm.$.setupState.currentSelectedItemId).toBe(5)
    expect(w.find('.drawer').attributes('data-open')).toBe('true')
    expect(w.find('.drawer').text()).toContain('history_of_name')
    await buttons.at(-1).trigger('click')
    expect(w.vm.$.setupState.currentSelectedItemId).toBeNull()
  })

  it('shows the download link only when the report has a file', () => {
    const w = mountWith(baseItem)
    expect(w.find('.dl').attributes('data-url')).toBe('/download/file/ref.csv')
    expect(w.find('.dl').attributes('data-name')).toBe('real.csv')
    expect(mountWith({ id: 2, report: {} }).find('.dl').exists()).toBe(false)
  })

  it('queries running scans and defaults poller id to 0', async () => {
    const { getAgentDiscoveryProgressApi } =
      await import('@/modules/asset-management/api/agent-discovery-progress-api.js')
    const w = mountWith(baseItem, { status: 'running' })
    await w.vm.getDiscoveryProgress(5, 1)
    expect(getAgentDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['running'], pollerId: [0] },
      5,
      1
    )
  })

  it('uses the parent id as poller and loads the secure communication setting', async () => {
    const { getAgentDiscoveryProgressApi } =
      await import('@/modules/asset-management/api/agent-discovery-progress-api.js')
    const { getAgentSettingApi } =
      await import('@/modules/asset-management/api/discovery-agents-api.js')
    getAgentSettingApi.mockResolvedValueOnce({ optForMoreSecureCommunication: true })
    const w = mountWith(baseItem, { status: 'completed', parentId: 9 })
    await flushPromises()
    expect(w.vm.$.setupState.optForMoreSecureCommunication).toBe(true)
    await w.vm.getDiscoveryProgress(5, 0)
    expect(getAgentDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['scheduled', 'completed', 'stopped', 'failed'], pollerId: [9] },
      5,
      0
    )
  })
})

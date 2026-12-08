import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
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
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getPollerUpgradeHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import PollerHistoryTab from '@/modules/asset-management/components/discovery-component/poller-history-tab.vue'

describe('PollerHistoryTab', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(PollerHistoryTab, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm defaults to empty', () => {
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('historyTableColumns has expected keys', () => {
    const keys = wrapper.vm.historyTableColumns.map((c) => c.key)
    expect(keys).toContain('id')
    expect(keys).toContain('status')
  })

  it('getPollerUpgradeHistory calls api', async () => {
    const { getPollerUpgradeHistoryApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.getPollerUpgradeHistory(10, 0)
    expect(getPollerUpgradeHistoryApi).toHaveBeenCalled()
  })
})

import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { getPollerUpgradeHistoryApi } from '@/modules/asset-management/api/discovery-agents-api'

describe('PollerHistoryTab slots', () => {
  const refreshList = vi.fn()
  let item
  const Crud = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn'],
    render() {
      const s = this.$slots
      return h('div', [
        s['add-controls']?.({ refreshList }),
        ...['id', 'status', 'updatedTime', 'remark'].map((k) => s[k]?.({ item })),
      ])
    },
  }
  const mountIt = () =>
    mount(PollerHistoryTab, {
      global: {
        stubs: {
          FlotoCrudContainer: Crud,
          MInput: {
            name: 'MInput',
            emits: ['update:modelValue', 'enterKey'],
            template: '<input />',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    item = { pollerName: 'p1', upgradeStatus: 'success', updatedTime: 100, remark: 'ok' }
  })

  it('renders row values', () => {
    const w = mountIt()
    expect(w.text()).toContain('p1')
    expect(w.text()).toContain('success')
    expect(w.text()).toContain('100')
    expect(w.text()).toContain('ok')
  })

  it('shows placeholders for missing values', () => {
    item = { upgradeStatus: 'failed' }
    const w = mountIt()
    expect(w.text().split('---').length - 1).toBe(3)
  })

  it('search term feeds the fetch and enter key refreshes the list', async () => {
    const w = mountIt()
    const input = w.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    input.vm.$emit('enterKey')
    expect(refreshList).toHaveBeenCalled()
    await w.findComponent(Crud).props('fetchFn')(10, 2)
    expect(getPollerUpgradeHistoryApi).toHaveBeenCalledWith({ name: 'abc' }, 10, 2)
  })
})

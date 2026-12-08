import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/agent-network-scan-computer-selection-list.vue', () => ({
  default: { name: 'AgentNetworkScanComputerSelectionList', template: '<span/>' },
}))

import AgentNetworkScanComputerSelectionComponent from '@/modules/asset-management/components/discovery-component/agent-network-scan-computer-selection-component.vue'

describe('AgentNetworkScanComputerSelectionComponent', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentNetworkScanComputerSelectionComponent, {
      props: { modelValue: ['192.168.1.1', '192.168.1.2'], validateAddComputer: true },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('commaSeperatedValue joins modelValue', () => {
    expect(wrapper.vm.commaSeperatedValue).toBe('192.168.1.1, 192.168.1.2')
  })

  it('selectionChange updates selectedItems with hostName', () => {
    wrapper.vm.selectionChange([{ hostName: '10.0.0.1' }, { hostName: '10.0.0.2' }])
    expect(wrapper.vm.selectedItems).toEqual(['10.0.0.1', '10.0.0.2'])
  })

  it('handelAddSelectedItems emits update:modelValue', () => {
    wrapper.vm.selectedItems = ['10.0.0.1']
    wrapper.vm.handelAddSelectedItems()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['10.0.0.1'])
  })

  it('isAddDrawerOpen defaults to false', () => {
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('handles empty modelValue', () => {
    const w = shallowMount(AgentNetworkScanComputerSelectionComponent, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
    expect(w.vm.commaSeperatedValue).toBe('')
  })
})

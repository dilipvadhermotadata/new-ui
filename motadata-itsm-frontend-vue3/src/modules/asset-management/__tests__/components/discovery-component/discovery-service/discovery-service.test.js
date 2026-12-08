import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('../../../../components/discovery-component/discovery-service/discovery-progress-list-container.vue', () => ({
  default: { name: 'DiscoveryProgressListContainer', template: '<div />' },
}))
vi.mock('../../../../components/discovery-component/discovery-service/running-tab.vue', () => ({
  default: { name: 'RunningTab', template: '<div />' },
}))
vi.mock('../../../../components/discovery-component/discovery-service/pending-tab.vue', () => ({
  default: { name: 'PendingTab', template: '<div />' },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<div />' },
}))

import DiscoveryService from '../../../../components/discovery-component/discovery-service/discovery-service.vue'

const mountIt = () =>
  shallowMount(DiscoveryService, { global: { plugins: [createPinia()] } })

describe('DiscoveryService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('initializes pollerId as 0', () => {
    expect(mountIt().vm.pollerId).toBe(0)
  })

  it('initializes currentTab as "running"', () => {
    expect(mountIt().vm.currentTab).toBe('running')
  })

  it('initializes discoveryServiceStatus as null', () => {
    expect(mountIt().vm.discoveryServiceStatus).toBeNull()
  })

  it('handleChange switches to pending tab when value truthy and emits change', () => {
    const wrapper = mountIt()
    wrapper.vm.handleChange(42)
    expect(wrapper.vm.currentTab).toBe('pending')
    expect(wrapper.emitted('change')).toEqual([[42]])
  })

  it('handleChange switches to running tab when value falsy and emits change', () => {
    const wrapper = mountIt()
    wrapper.vm.currentTab = 'pending'
    wrapper.vm.handleChange(0)
    expect(wrapper.vm.currentTab).toBe('running')
    expect(wrapper.emitted('change')).toEqual([[0]])
  })

  it('getStatus maps idle / busy / not_started / unknown', () => {
    const vm = mountIt().vm
    expect(vm.getStatus('idle')).toBe('Idle')
    expect(vm.getStatus('busy')).toBe('Running')
    expect(vm.getStatus('not_started')).toBe('Not Started')
    expect(vm.getStatus('something_else')).toBe('---')
    expect(vm.getStatus(undefined)).toBe('---')
  })
})

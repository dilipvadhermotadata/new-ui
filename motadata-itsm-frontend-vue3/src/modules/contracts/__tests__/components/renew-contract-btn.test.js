import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockRenewContractApi = vi.hoisted(() => vi.fn())

vi.mock('../../contracts-api', () => ({
  renewContractApi: mockRenewContractApi,
}))

vi.mock('./contract-form.vue', () => ({
  default: {
    name: 'ContractForm',
    template: '<div class="contract-form-stub" />',
    props: ['value', 'withSubmit'],
    methods: { submit: vi.fn() },
  },
}))

import RenewContractBtn from '../../components/renew-contract-btn.vue'

describe('RenewContractBtn', () => {
  const defaultContract = {
    id: 100,
    name: 'CT-001',
    displayName: 'Test Contract',
    contractTypeId: 1,
    parentId: null,
    vendorId: 5,
    departmentId: 3,
    technicianId: 7,
    description: 'A test contract',
    fieldValueDetails: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  const mountComponent = (options = {}) =>
    shallowMount(RenewContractBtn, {
      global: { plugins: [createPinia()] },
      props: { contract: defaultContract },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders renew_contract button text via slot', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('renew_contract')
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('trigger opens drawer after setTimeout and picks fields from contract', async () => {
    const wrapper = mountComponent()

    wrapper.vm.trigger()

    // Before timeout, drawer is still closed
    expect(wrapper.vm.isDrawerOpen).toBe(false)

    // Advance timers
    vi.advanceTimersByTime(400)
    await nextTick()

    expect(wrapper.vm.isDrawerOpen).toBe(true)

    // formData should have picked fields
    expect(wrapper.vm.formData).toEqual(
      expect.objectContaining({
        id: 100,
        displayName: 'Test Contract',
        contractTypeId: 1,
        vendorId: 5,
        departmentId: 3,
        technicianId: 7,
        description: 'A test contract',
      })
    )
  })

  it('hideAction sets isDrawerOpen to false', () => {
    const wrapper = mountComponent()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.hideAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('submitForm calls formRef.submit()', () => {
    const wrapper = mountComponent()
    const mockSubmit = vi.fn()
    wrapper.vm.formRef = { submit: mockSubmit }

    wrapper.vm.submitForm()

    expect(mockSubmit).toHaveBeenCalled()
  })

  it('submitForm does not throw when formRef is null', () => {
    const wrapper = mountComponent()
    wrapper.vm.formRef = null
    expect(() => wrapper.vm.submitForm()).not.toThrow()
  })

  it('handleSubmit sets processing, calls renewContractApi with formData and contract id', () => {
    mockRenewContractApi.mockImplementation(() => new Promise(() => {}))
    const wrapper = mountComponent()

    // Set some formData via trigger
    wrapper.vm.formData = { displayName: 'Test' }
    wrapper.vm.handleSubmit()

    expect(wrapper.vm.processing).toBe(true)
    expect(mockRenewContractApi).toHaveBeenCalledWith({ displayName: 'Test' }, 100)
  })

  it('handleSubmit on success closes drawer, resets processing, emits refresh', async () => {
    mockRenewContractApi.mockResolvedValue({})
    const wrapper = mountComponent()

    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleSubmit()

    await vi.waitFor(() => {
      expect(wrapper.vm.isDrawerOpen).toBe(false)
      expect(wrapper.vm.processing).toBe(false)
    })
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleSubmit on error resets processing but does not close drawer', async () => {
    mockRenewContractApi.mockRejectedValue(new Error('fail'))
    const wrapper = mountComponent()

    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleSubmit()

    await vi.waitFor(() => {
      expect(wrapper.vm.processing).toBe(false)
    })
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })
})

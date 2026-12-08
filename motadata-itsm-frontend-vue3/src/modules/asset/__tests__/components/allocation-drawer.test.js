import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockCreateAllocationApi = vi.fn().mockResolvedValue({})
vi.mock('../../api/allocation-api', () => ({
  createAllocationApi: (...args) => mockCreateAllocationApi(...args),
}))

vi.mock('./allocation-form.vue', () => ({
  default: { name: 'AllocationForm', template: '<div />', props: ['formData', 'resource'] },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (obj) => JSON.parse(JSON.stringify(obj)),
}))

import AllocationDrawer from '../../components/allocation-container/allocation-drawer.vue'

describe('AllocationDrawer', () => {
  let wrapper

  const defaultProps = {
    resource: { id: 10, availableQuantity: 5 },
  }

  const createWrapper = (props = {}) => {
    return shallowMount(AllocationDrawer, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('AllocationDrawer')
  })

  it('renders MButton for allocation trigger', () => {
    const btn = wrapper.findComponent({ name: 'MButton' })
    expect(btn.exists()).toBe(true)
  })

  it('renders the component with drawer form content', () => {
    // FlotoDrawerForm is not in global stubs, shallowMount auto-stubs it
    expect(wrapper.find('div').exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('opens drawer on trigger after timeout', () => {
    vi.useFakeTimers()
    wrapper.vm.trigger()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('sets default form data on trigger', () => {
    vi.useFakeTimers()
    wrapper.vm.trigger()
    expect(wrapper.vm.formData).toEqual({})
    vi.useRealTimers()
  })

  it('closes drawer on cancelAction', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('calls createAllocationApi on handleSubmit', async () => {
    mockCreateAllocationApi.mockResolvedValue({})
    wrapper.vm.formData = { status: 'in_use', quantity: 2 }
    await wrapper.vm.handleSubmit()
    expect(mockCreateAllocationApi).toHaveBeenCalledWith(10, { status: 'in_use', quantity: 2 })
  })

  it('emits refresh after successful submit', async () => {
    mockCreateAllocationApi.mockResolvedValue({})
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['consumable_property']])
  })

  it('closes drawer after successful submit', async () => {
    mockCreateAllocationApi.mockResolvedValue({})
    wrapper.vm.isDrawerOpen = true
    await wrapper.vm.handleSubmit()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

})

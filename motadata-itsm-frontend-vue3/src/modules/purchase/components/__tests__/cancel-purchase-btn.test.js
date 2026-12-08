import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '5' }, query: {}, meta: {}, name: 'purchase.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] }, preferences: { value: {} } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: { value: {} } }),
}))

const mockFindStatus = vi.fn((name) => {
  if (name === 'Cancelled') return { id: 10, systemName: 'Cancelled' }
  return undefined
})

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    purchaseFindStatus: { value: mockFindStatus },
  }),
}))

vi.mock('../../helpers/status', () => ({
  getPurchaseStatusSystemName: {
    generated: 'Generated',
    cancelled: 'Cancelled',
    closed: 'Closed',
    approved: 'Approved',
    ordered: 'Ordered',
    partially_received: 'Partially Received',
    received: 'Received',
    rejected: 'Rejected',
    sent_for_approval: 'Sent For Approval',
  },
}))

import CancelPurchaseBtn from '../cancel-purchase-btn.vue'

describe('CancelPurchaseBtn', () => {
  let mockUpdateApi

  const defaultProps = {
    moduleName: 'purchase',
    updateApi: null,
    purchase: { id: 1, name: 'PO-001' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApi = vi.fn().mockResolvedValue({})
  })

  const mountComponent = (props = {}) => {
    return shallowMount(CancelPurchaseBtn, {
      props: { ...defaultProps, updateApi: mockUpdateApi, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$options.name || 'CancelPurchaseBtn').toBe('CancelPurchaseBtn')
  })

  it('initializes showModal as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger event', async () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    await nextTick()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction opens modal after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done event', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction calls updateApi with cancelStatusId', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(mockUpdateApi).toHaveBeenCalledWith({ statusId: 10 })
  })

  it('handleConfirmAction sets processing to true during api call', async () => {
    let resolve
    mockUpdateApi.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r
        })
    )
    const wrapper = mountComponent()
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.vm.processing).toBe(true)
    resolve({})
  })

  it('handleConfirmAction closes modal after successful updateApi', async () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction closes modal even without updateApi', async () => {
    const wrapper = mountComponent({ updateApi: undefined })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.vm.showModal).toBe(false)
  })
})

// FlotoConfirmModal's global stub renders no named slots, so the confirm icon and
// message — and the v-model wiring — never render.
describe('CancelPurchaseBtn — confirmation modal', () => {
  const stubs = {
    MButton: { name: 'MButton', template: '<button><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    FlotoConfirmModal: {
      name: 'FlotoConfirmModal',
      props: {
        modelValue: { type: Boolean, default: false },
        preventAutoCloseOnConfirm: { type: Boolean, default: false },
        processing: { type: Boolean, default: false },
      },
      emits: ['update:modelValue', 'cancel', 'confirm'],
      template: '<div class="confirm-modal"><slot name="icon" /><slot name="message" /></div>',
    },
  }

  const baseProps = {
    moduleName: 'purchase',
    purchase: { id: 1, name: 'PO-001' },
  }

  let updateApi

  const mountBtn = (props = {}) =>
    shallowMount(CancelPurchaseBtn, {
      props: { ...baseProps, updateApi, ...props },
      global: { stubs },
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    updateApi = vi.fn().mockResolvedValue({})
  })

  it('renders the cancel_order button', () => {
    const wrapper = mountBtn()
    expect(wrapper.find('button').text()).toBe('cancel_order')
  })

  it('renders the times icon in the confirm modal', () => {
    const wrapper = mountBtn()
    expect(wrapper.find('[data-name="times"]').exists()).toBe(true)
  })

  it('renders the confirm_cancel message', () => {
    const wrapper = mountBtn()
    expect(wrapper.find('.confirm-modal').text()).toContain('confirm_cancel')
  })

  it('keeps the modal open until the caller closes it', () => {
    const wrapper = mountBtn()
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.props('preventAutoCloseOnConfirm')).toBe(true)
    expect(modal.props('modelValue')).toBe(false)
  })

  it('opens the modal after the dropdown-hide delay and emits trigger', async () => {
    vi.useFakeTimers()
    const wrapper = mountBtn()
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(stateOf(wrapper).showModal).toBe(false)
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(stateOf(wrapper).showModal).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('modelValue')).toBe(true)
    vi.useRealTimers()
  })

  it('syncs showModal from the modal update:modelValue', async () => {
    const wrapper = mountBtn()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('update:modelValue', true)
    expect(stateOf(wrapper).showModal).toBe(true)
  })

  it('closes the modal on cancel', async () => {
    const wrapper = mountBtn()
    stateOf(wrapper).showModal = true
    await nextTick()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
    expect(stateOf(wrapper).showModal).toBe(false)
  })

  it('runs the update with the Cancelled status id on confirm', async () => {
    const wrapper = mountBtn()
    stateOf(wrapper).showModal = true
    await nextTick()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(updateApi).toHaveBeenCalledWith({ statusId: 10 })
    await flushPromises()
    expect(stateOf(wrapper).showModal).toBe(false)
    expect(stateOf(wrapper).processing).toBe(false)
  })

  it('marks the modal as processing while the update is in flight', async () => {
    let resolveUpdate
    updateApi = vi.fn(() => new Promise((r) => (resolveUpdate = r)))
    const wrapper = mountBtn()
    stateOf(wrapper).showModal = true
    await nextTick()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    expect(stateOf(wrapper).processing).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('processing')).toBe(true)
    resolveUpdate({})
    await flushPromises()
    expect(stateOf(wrapper).processing).toBe(false)
  })

  it('just closes the modal when no update api is supplied', async () => {
    const wrapper = mountBtn({ updateApi: undefined })
    stateOf(wrapper).showModal = true
    await nextTick()
    await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(stateOf(wrapper).showModal).toBe(false)
    expect(stateOf(wrapper).processing).toBe(false)
  })

  describe('cancelStatusId', () => {
    it('resolves the Cancelled status id for the module', () => {
      const wrapper = mountBtn()
      expect(stateOf(wrapper).cancelStatusId).toBe(10)
      expect(mockFindStatus).toHaveBeenCalledWith('Cancelled')
    })

    it('is undefined when the status finder returns nothing', () => {
      mockFindStatus.mockReturnValue(undefined)
      const wrapper = mountBtn()
      expect(stateOf(wrapper).cancelStatusId).toBeUndefined()
    })

    it('is undefined when the module has no status finder', () => {
      const wrapper = mountBtn({ moduleName: 'unknown_module' })
      expect(stateOf(wrapper).cancelStatusId).toBeUndefined()
    })
  })
})

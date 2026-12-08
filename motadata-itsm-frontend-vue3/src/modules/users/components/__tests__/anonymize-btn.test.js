import { vi, describe, it, expect, beforeEach } from 'vitest'

const { mockBulkUpdateAnonymizeApi } = vi.hoisted(() => ({
  mockBulkUpdateAnonymizeApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k }),
}))

vi.mock('../../users-api', () => ({
  bulkUpdateAnonymizeApi: mockBulkUpdateAnonymizeApi,
}))

import { shallowMount } from '@vue/test-utils'
import AnonymizeBtn from '../anonymize-btn.vue'

describe('AnonymizeBtn', () => {
  let wrapper

  const defaultUser = { id: 1, name: 'Test User', displayName: 'Test User' }

  const createWrapper = (props = {}) => {
    return shallowMount(AnonymizeBtn, {
      props: {
        type: 'technician',
        user: defaultUser,
        ...props,
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<div><slot /></div>' },
          FlotoConfirmModal: {
            template: '<div><slot /><slot name="actions" /></div>',
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          MIcon: { template: '<span />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockBulkUpdateAnonymizeApi.mockResolvedValue({ failed: [] })
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with modal closed', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('starts with processing false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits trigger event when triggerAction is called', async () => {
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('calls bulkUpdateAnonymizeApi with correct params on handleConfirmAction', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(mockBulkUpdateAnonymizeApi).toHaveBeenCalledWith(
      'technician',
      [1],
      { anonymizeStatus: 'requested' },
      true
    )
  })

  it('emits refresh after successful anonymization', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('emits bulk-update-error when failed items exist', async () => {
    mockBulkUpdateAnonymizeApi.mockResolvedValue({ failed: [{ id: 1, message: 'error' }] })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('does not emit bulk-update-error when no failed items', async () => {
    mockBulkUpdateAnonymizeApi.mockResolvedValue({ failed: [] })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('bulk-update-error')).toBeFalsy()
  })

  it('accepts user prop with id', () => {
    expect(wrapper.props('user').id).toBe(1)
  })

  it('accepts type prop', () => {
    expect(wrapper.props('type')).toBe('technician')
  })
})

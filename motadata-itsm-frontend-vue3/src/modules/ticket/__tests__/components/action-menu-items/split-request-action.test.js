import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetModuleRoute = vi.fn((m, n, opts) => ({ name: `${m}.${n}`, ...opts }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

const mockCreateSplitRequestApi = vi.fn().mockResolvedValue({ id: 99 })
vi.mock('@/modules/ticket/ticket-api', () => ({
  createSplitRequestApi: (...args) => mockCreateSplitRequestApi(...args),
}))

vi.mock('@/modules/ticket/components/ticket-form.vue', () => ({
  default: {
    name: 'TicketForm',
    template: '<div class="stub-TicketForm" />',
    props: ['value', 'moduleName', 'withSubmit', 'avoidDefaultValue'],
  },
}))

import SplitRequestAction from '../../../components/action-menu-items/split-request-action.vue'

describe('SplitRequestAction', () => {
  const defaultProps = {
    moduleName: 'request',
    resource: { id: 1, name: 'REQ-001', subject: 'Test', requester: 'john@test.com' },
    show: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(SplitRequestAction, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FlotoDrawerForm: {
            template:
              '<div class="stub-FlotoDrawerForm"><slot /><slot name="header" /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
          },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes creatingResource as undefined', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.creatingResource).toBeUndefined()
  })

  it('initializes creatingRequest as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.creatingRequest).toBe(false)
  })

  it('sets creatingResource when show changes to true', async () => {
    const wrapper = mountComponent({ show: false })
    await wrapper.setProps({ show: true })
    await nextTick()
    expect(wrapper.vm.creatingResource).toBeDefined()
    expect(wrapper.vm.creatingResource.id).toBe(0)
    expect(wrapper.vm.creatingResource.templateId).toBe(0)
  })

  it('cancelAction emits update:show false', () => {
    const wrapper = mountComponent()
    wrapper.vm.cancelAction()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('cancelAction resets creatingResource to undefined', () => {
    const wrapper = mountComponent({ show: true })
    wrapper.vm.creatingResource = { id: 0, name: 'test' }
    wrapper.vm.cancelAction()
    expect(wrapper.vm.creatingResource).toBeUndefined()
  })

  it('handleFormSubmitted calls createSplitRequestApi', async () => {
    const wrapper = mountComponent({ show: true })
    wrapper.vm.creatingResource = {
      id: 0,
      subject: 'Split test',
      requester: 'john@test.com',
      templateId: 0,
    }
    await wrapper.vm.handleFormSubmitted()
    expect(mockCreateSplitRequestApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ id: 0, subject: 'Split test' }),
      1
    )
  })

  it('handleFormSubmitted navigates to new request on success', async () => {
    const wrapper = mountComponent({ show: true })
    wrapper.vm.creatingResource = { id: 0, subject: 'Split test' }
    await wrapper.vm.handleFormSubmitted()
    expect(mockPush).toHaveBeenCalled()
    expect(wrapper.emitted('update:show')).toBeTruthy()
  })

  it('handleResetForm resets form data from resource', async () => {
    const wrapper = mountComponent({ show: true })
    await wrapper.setProps({ show: true })
    await nextTick()
    wrapper.vm.creatingResource = { id: 5, subject: 'Modified' }
    wrapper.vm.handleResetForm()
    expect(wrapper.vm.creatingResource.id).toBe(0)
    expect(wrapper.vm.creatingResource.templateId).toBe(0)
  })
})

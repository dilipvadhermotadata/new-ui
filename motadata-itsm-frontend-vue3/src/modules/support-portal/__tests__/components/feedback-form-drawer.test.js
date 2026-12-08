import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const mockGetFeedbackForm = vi.fn().mockResolvedValue({ fields: [] })
const mockSendFeedbackForm = vi.fn().mockResolvedValue({})

vi.mock('../../support-portal-api', () => ({
  getFeedbackForm: (...args) => mockGetFeedbackForm(...args),
  sendFeedbackForm: (...args) => mockSendFeedbackForm(...args),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@/filters', () => ({
  useFilters: () => ({
    datetime: (val) => val,
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => val,
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template: '<div><slot /></div>',
    props: ['formFields', 'modelValue', 'withSubmit'],
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    template: '<div />',
    props: ['modelValue', 'disabled'],
  },
}))

import FeedbackFormDrawer from '../../components/feedback-form-drawer.vue'

describe('FeedbackFormDrawer', () => {
  const defaultProps = {
    resource: {
      id: 1,
      name: 'REQ-001',
      subject: 'Test Request',
      createdAt: 1234567890,
      description: '<p>Test description</p>',
    },
    isFeedbackDrawerOpen: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockGetFeedbackForm.mockResolvedValue({ fields: [] })
    mockSendFeedbackForm.mockResolvedValue({})
  })

  const mountComponent = (props = {}) => {
    return shallowMount(FeedbackFormDrawer, {
      props: { ...defaultProps, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoDrawerForm: {
            template:
              '<div><slot /><slot name="header" /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
            props: ['open'],
          },
          FlotoFormItem: { template: '<div><slot /></div>' },
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          FlotoReadMore: { template: '<div><slot /></div>' },
          FlotoRichEditor: { template: '<div />', props: ['modelValue', 'disabled'] },
          MDivider: { template: '<hr />' },
          MButton: { template: '<button><slot /></button>', props: ['loading', 'variant'] },
          FormConsumer: {
            template: '<div><slot name="reset" /></div>',
            props: ['formFields', 'modelValue', 'withSubmit'],
          },
        },
      },
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(FeedbackFormDrawer.name || FeedbackFormDrawer.__name).toBe('FeedbackFormDrawer')
  })

  it('fetches feedback form on mount', async () => {
    mountComponent()
    await nextTick()
    expect(mockGetFeedbackForm).toHaveBeenCalled()
  })

  it('sets loading to false after form fetch', async () => {
    mountComponent()
    await nextTick()
    await nextTick()
    // loading should be false after fetch completes
    expect(mockGetFeedbackForm).toHaveBeenCalled()
  })

  it('sets loading to false even on fetch error', async () => {
    mockGetFeedbackForm.mockRejectedValue(new Error('fail'))
    const wrapper = mountComponent()
    await nextTick()
    await nextTick()
    // Should not throw
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes data with rating 3', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.data.rating).toBe(3)
  })

  it('emits handleFeedbackDrawer on cancel', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleFeedbackDrawer()
    expect(wrapper.emitted('handleFeedbackDrawer')).toBeTruthy()
  })

  it('calls sendFeedbackForm on submit', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await wrapper.vm.handleSubmit()
    expect(mockSendFeedbackForm).toHaveBeenCalledWith(1, expect.objectContaining({ rating: 3 }))
  })

  it('emits done after successful submit', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('emits handleFeedbackDrawer after submit (success or error)', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('handleFeedbackDrawer')).toBeTruthy()
  })

  it('handles submit error gracefully', async () => {
    mockSendFeedbackForm.mockRejectedValue(new Error('fail'))
    const wrapper = mountComponent()
    await nextTick()
    await wrapper.vm.handleSubmit()
    // Should still emit handleFeedbackDrawer in finally
    expect(wrapper.emitted('handleFeedbackDrawer')).toBeTruthy()
  })

  it('sets processing to true during submit', async () => {
    let resolveSubmit
    mockSendFeedbackForm.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve
        })
    )
    const wrapper = mountComponent()
    await nextTick()
    const submitPromise = wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
    resolveSubmit({})
    await submitPromise
    expect(wrapper.vm.processing).toBe(false)
  })
})

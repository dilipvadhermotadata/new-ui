import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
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

import ExpiryReminderBtn from '../../components/expiry-reminder-btn.vue'

describe('ExpiryReminderBtn', () => {
  const mockUpdateApi = vi.fn()

  const activeResource = {
    contractStatus: 'active',
    userIds: [1, 2],
    notifyEmails: ['a@b.com'],
    notifyBeforeDays: 10,
    notifyReminderDays: 3,
  }

  const expiredResource = {
    contractStatus: 'expired',
    userIds: [5],
    notifyEmails: ['x@y.com'],
    notifyBeforeDays: 7,
    notifyReminderDays: 2,
  }

  const notStartedResource = {
    contractStatus: 'not_started',
    userIds: [],
    notifyEmails: [],
    notifyBeforeDays: 0,
    notifyReminderDays: 0,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(ExpiryReminderBtn, {
      global: { plugins: [createPinia()] },
      props: {
        updateApi: mockUpdateApi,
        resource: activeResource,
      },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts updateApi and resource props', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('updateApi')).toBe(mockUpdateApi)
    expect(wrapper.props('resource')).toEqual(activeResource)
  })

  it('resource prop defaults to empty object', () => {
    const wrapper = shallowMount(ExpiryReminderBtn, {
      global: { plugins: [createPinia()] },
      props: { updateApi: mockUpdateApi },
    })
    expect(wrapper.props('resource')).toEqual({})
  })

  it('computes formData from resource via pick of specific keys', async () => {
    const wrapper = mountComponent()
    await nextTick()
    const formData = wrapper.vm.formData
    expect(formData).toEqual({
      userIds: [1, 2],
      notifyEmails: ['a@b.com'],
      notifyBeforeDays: 10,
      notifyReminderDays: 3,
    })
  })

  it('isDisabled returns false when contractStatus is active', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('isDisabled returns false when contractStatus is not_started', () => {
    const wrapper = mountComponent({
      props: { updateApi: mockUpdateApi, resource: notStartedResource },
    })
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('isDisabled returns true when contractStatus is expired', () => {
    const wrapper = mountComponent({
      props: { updateApi: mockUpdateApi, resource: expiredResource },
    })
    expect(wrapper.vm.isDisabled).toBe(true)
  })

  it('isDisabled returns true when contractStatus is cancelled', () => {
    const wrapper = mountComponent({
      props: {
        updateApi: mockUpdateApi,
        resource: { ...activeResource, contractStatus: 'cancelled' },
      },
    })
    expect(wrapper.vm.isDisabled).toBe(true)
  })

  it('handleSubmit sets processing and calls updateApi with formData', async () => {
    mockUpdateApi.mockImplementation(() => new Promise(() => {}))
    const wrapper = mountComponent()
    await nextTick()

    wrapper.vm.handleSubmit()

    expect(wrapper.vm.processing).toBe(true)
    expect(mockUpdateApi).toHaveBeenCalledWith({
      userIds: [1, 2],
      notifyEmails: ['a@b.com'],
      notifyBeforeDays: 10,
      notifyReminderDays: 3,
    })
  })

  it('handleSubmit resets processing after updateApi resolves', async () => {
    mockUpdateApi.mockResolvedValue({})
    const wrapper = mountComponent()
    await nextTick()

    wrapper.vm.handleSubmit()
    await vi.waitFor(() => {
      expect(wrapper.vm.processing).toBe(false)
    })
  })

  it('handleCancel resets formData to defaultData clone', async () => {
    const wrapper = mountComponent()
    await nextTick()

    // Modify formData
    wrapper.vm.formData.notifyBeforeDays = 999
    expect(wrapper.vm.formData.notifyBeforeDays).toBe(999)

    // Cancel should reset
    wrapper.vm.handleCancel()
    expect(wrapper.vm.formData.notifyBeforeDays).toBe(10)
  })

  it('watcher updates formData when resource changes', async () => {
    const wrapper = mountComponent()
    await nextTick()

    expect(wrapper.vm.formData.notifyBeforeDays).toBe(10)

    await wrapper.setProps({
      resource: { ...activeResource, notifyBeforeDays: 50 },
    })
    await nextTick()

    expect(wrapper.vm.formData.notifyBeforeDays).toBe(50)
  })

  // Cancel and a successful save both dismiss the popover they now live in.
  it('hides the popover after a successful update and on cancel', async () => {
    mockUpdateApi.mockResolvedValue({})
    const wrapper = mountComponent()
    const hide = vi.fn()
    await wrapper.vm.handleSubmit(hide)
    expect(hide).toHaveBeenCalledTimes(1)
    wrapper.vm.handleCancel(hide)
    expect(hide).toHaveBeenCalledTimes(2)
  })

  it('keeps the popover open when the update fails', async () => {
    mockUpdateApi.mockRejectedValue(new Error('nope'))
    const wrapper = mountComponent()
    const hide = vi.fn()
    await wrapper.vm.handleSubmit(hide).catch(() => {})
    expect(hide).not.toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })

  describe('popover content', () => {
    const hide = vi.fn()
    const stubs = {
      MPopover: {
        name: 'MPopover',
        template: '<div><slot name="trigger" /><slot name="content" :hide="hide" /></div>',
        methods: { hide: () => hide() },
      },
      FlotoForm: {
        name: 'FlotoForm',
        template: '<form><slot /><slot name="submit" /></form>',
      },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    }
    const mountFull = (resource = activeResource) =>
      mount(ExpiryReminderBtn, {
        props: { updateApi: mockUpdateApi, resource },
        global: { stubs, plugins: [createPinia()] },
      })

    beforeEach(() => hide.mockClear())

    it('writes picker and number updates into the form data', async () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$emit('update:modelValue', ['z@z.com'])
      wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:modelValue', [9])
      wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 20)
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      items[3].vm.$emit('update:modelValue', 4)
      await flushPromises()
      expect(wrapper.vm.formData).toEqual({
        userIds: [9],
        notifyEmails: ['z@z.com'],
        notifyBeforeDays: 20,
        notifyReminderDays: 4,
      })
    })

    it('disables the inputs for an expired contract', () => {
      const wrapper = mountFull(expiredResource)
      expect(wrapper.findComponent({ name: 'FlotoTagsPicker' }).attributes('disabled')).toBe('true')
      expect(wrapper.findComponent({ name: 'MInputNumber' }).attributes('disabled')).toBe('true')
    })

    it('submits through the form, then hides the popover', async () => {
      mockUpdateApi.mockResolvedValue({})
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(mockUpdateApi).toHaveBeenCalledWith({
        userIds: [1, 2],
        notifyEmails: ['a@b.com'],
        notifyBeforeDays: 10,
        notifyReminderDays: 3,
      })
      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('cancel reverts edits and hides the popover', async () => {
      const wrapper = mountFull()
      wrapper.vm.formData.notifyBeforeDays = 99
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      await buttons.find((b) => b.text() === 'cancel').trigger('click')
      expect(wrapper.vm.formData.notifyBeforeDays).toBe(10)
      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('mounts picker dropdowns inside the popover content, falling back to body', () => {
      const wrapper = mountFull()
      expect(wrapper.vm.getPopupContainer()).toBe(wrapper.vm.contentRef)
      expect(wrapper.vm.contentRef).toBeInstanceOf(HTMLElement)
      wrapper.vm.contentRef = null
      expect(wrapper.vm.getPopupContainer()).toBe(document.body)
    })
  })
})

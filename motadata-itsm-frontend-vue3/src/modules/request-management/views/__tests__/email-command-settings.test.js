import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn((m) => ({ name: m })) })),
}))

const { mockGetTenantPrefrencesApi, mockUpdateTenantPrefrencesApi } = vi.hoisted(() => ({
  mockGetTenantPrefrencesApi: vi.fn(),
  mockUpdateTenantPrefrencesApi: vi.fn(),
}))

vi.mock('../../../organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: mockGetTenantPrefrencesApi,
  updateTenantPrefrencesApi: mockUpdateTenantPrefrencesApi,
}))

import EmailCommandSettings from '../email-command-settings.vue'

describe('views/email-command-settings.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTenantPrefrencesApi.mockResolvedValue({ emailCommand: 'itsm' })
    mockUpdateTenantPrefrencesApi.mockResolvedValue({ emailCommand: 'updated' })
  })

  const mountComponent = () =>
    shallowMount(EmailCommandSettings, {
      global: {
        stubs: { AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' } },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('populates data from API response', async () => {
    mockGetTenantPrefrencesApi.mockResolvedValueOnce({ emailCommand: 'mycommand' })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.data.emailCommand).toBe('mycommand')
  })

  it('content computed includes emailCommand in preview text', async () => {
    mockGetTenantPrefrencesApi.mockResolvedValueOnce({ emailCommand: 'ping' })
    const wrapper = mountComponent()
    await flushPromises()
    const content = wrapper.vm.$.setupState.content
    expect(content).toContain('@ping')
  })

  it('handleSubmit sets processing to true then false', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const promise = wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleSubmit calls updateTenantPrefrencesApi with data and section', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
      expect.any(Object),
      'email_command_settings'
    )
  })

  it('handleSubmit updates data from API response', async () => {
    mockUpdateTenantPrefrencesApi.mockResolvedValueOnce({ emailCommand: 'newcmd' })
    const wrapper = mountComponent()
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.data.emailCommand).toBe('newcmd')
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('email-command FlotoFormItem: update:modelValue writes data.emailCommand and reaches the save payload', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      await findById(wrapper, 'email-command-input').vm.$emit('update:modelValue', 'servicedesk')
      expect(wrapper.vm.$.setupState.data.emailCommand).toBe('servicedesk')
      await wrapper.vm.$.setupState.handleSubmit()
      expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
        expect.objectContaining({ emailCommand: 'servicedesk' }),
        'email_command_settings'
      )
    })

    it('email-command update also re-derives the read-only content preview', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      await findById(wrapper, 'email-command-input').vm.$emit('update:modelValue', 'servicedesk')
      expect(wrapper.vm.$.setupState.content).toContain('@servicedesk')
    })

    it('to FlotoFormItem: update:modelValue writes the `to` ref', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      await findById(wrapper, 'to-input').vm.$emit('update:modelValue', 'helpdesk@acme.com')
      expect(wrapper.vm.$.setupState.to).toBe('helpdesk@acme.com')
    })

    it('subject FlotoFormItem: update:modelValue writes the `subject` ref', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      await findById(wrapper, 'subject-input').vm.$emit('update:modelValue', '[INC-2] Printer down')
      expect(wrapper.vm.$.setupState.subject).toBe('[INC-2] Printer down')
    })

    // `content` is a getter-only computed, so `v-model="content"` on the editor can
    // only ever flow downwards. Assert the real contract (derived value reaches the
    // editor) rather than a write that the source cannot honour — see TEST_PLAN.md.
    it('FlotoRichEditor receives the derived content as its bound value', async () => {
      mockGetTenantPrefrencesApi.mockResolvedValueOnce({ emailCommand: 'itsm' })
      const wrapper = shallowMount(EmailCommandSettings, {
        global: {
          stubs: {
            AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
            FlotoRichEditor: {
              name: 'FlotoRichEditor',
              props: { modelValue: String, disabled: Boolean },
              template: '<div class="stub-editor" />',
            },
          },
        },
      })
      await flushPromises()
      const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
      expect(editor.props('modelValue')).toContain('@itsm')
      expect(editor.props('disabled')).toBe(true)
    })
  })
})

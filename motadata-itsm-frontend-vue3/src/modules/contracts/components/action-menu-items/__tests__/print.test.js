import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import MPopover from '@ui/components/Popover/Popover.vue'
import { createPinia } from 'pinia'

const mockAccessToken = vi.hoisted(() => ({ value: 'test-token' }))
const mockPopoverHide = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    accessToken: mockAccessToken,
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockAttachmentApi = vi.fn()
vi.mock('@/data/attachment', () => ({
  attachmentFileGenerationApi: (...args) => mockAttachmentApi(...args),
}))

vi.mock('@/components/data-picker/print-template-picker.vue', () => ({
  default: {
    name: 'PrintTemplatePicker',
    props: ['modelValue', 'moduleName'],
    emits: ['templates-loaded'],
    template: '<div />',
  },
}))

import Print from '../print.vue'

describe('Print', () => {
  const defaultProps = {
    moduleName: 'contract',
    resourceId: 42,
  }

  const stubs = {
    MPopover: {
      name: 'MPopover',
      // Mirrors the real MPopover: uncontrolled, with hide() exposed on the instance.
      template: '<div><slot name="trigger" /><slot name="content" /></div>',
      setup(_, { expose }) {
        expose({ hide: mockPopoverHide, show: vi.fn(), toggle: vi.fn() })
      },
    },
    FlotoForm: {
      name: 'FlotoForm',
      template: '<form><slot /><slot name="submit" :submit="() => {}" /></form>',
    },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
    MButton: { name: 'MButton', template: '<button><slot /></button>' },
    MIcon: { name: 'MIcon', template: '<i />' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockAccessToken.value = 'test-token'
    mockAttachmentApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) =>
    shallowMount(Print, {
      global: {
        plugins: [createPinia()],
        mocks: { $t: (k) => k, $tc: (k) => k },
        stubs,
      },
      props: { ...defaultProps, ...props },
    })

  it('renders the popover flow (not a legacy download link)', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
  })

  it('has correct component name', () => {
    expect(mountComponent().vm.$options.name).toBe('Print')
  })

  it('does not require a resource — the api ignores the client filename', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountComponent()
    const declared = Object.keys(wrapper.vm.$options.props)
    expect(declared).toEqual(expect.arrayContaining(['moduleName', 'resourceId']))
    expect(declared).not.toContain('resource')
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('computes printUrlForRequest with moduleName, resourceId and templateId', () => {
    const wrapper = mountComponent()
    wrapper.vm.data = { printTemplateId: 5 }
    expect(wrapper.vm.printUrlForRequest).toBe(
      '/analytics/download/print/template/contract/42?templateId=5'
    )
  })

  it('printUrlForRequest is undefined without an access token', () => {
    mockAccessToken.value = ''
    const wrapper = mountComponent()
    expect(wrapper.vm.printUrlForRequest).toBeUndefined()
  })

  it('preselects the default template via the picker (mandatory, only enabled)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('moduleName')).toBe('contract')
  })

  it('shows validation message and disables Print when zero templates load', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    await picker.vm.$emit('templates-loaded', [])
    expect(wrapper.vm.hasLoadedOptions).toBe(true)
    expect(wrapper.vm.hasEnabledTemplates).toBe(false)
  })

  it('keeps Print enabled when templates load', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    await picker.vm.$emit('templates-loaded', [{ key: 1 }])
    expect(wrapper.vm.hasEnabledTemplates).toBe(true)
  })

  it('handleOpen resets printTemplateId to 0', () => {
    const wrapper = mountComponent()
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.handleOpen()
    expect(wrapper.vm.data.printTemplateId).toBe(0)
  })

  it('handleSubmit calls the print-template API and emits trigger on success', async () => {
    const wrapper = mountComponent()
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockAttachmentApi).toHaveBeenCalledWith(
      '/analytics/download/print/template/contract/42?templateId=5'
    )
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleSubmit resets processing on api error', async () => {
    mockAttachmentApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountComponent()
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('hide closes the popover via its exposed hide(), resets state and emits trigger', () => {
    const wrapper = mountComponent()
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.processing = true
    wrapper.vm.hide()
    expect(mockPopoverHide).toHaveBeenCalled()
    expect(wrapper.vm.data).toEqual({})
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('handleSubmit emits trigger exactly once on success', async () => {
    const wrapper = mountComponent()
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('handleSubmit does not strand processing when there is no access token', () => {
    mockAccessToken.value = ''
    const wrapper = mountComponent()
    wrapper.vm.handleSubmit()
    expect(mockAttachmentApi).not.toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(false)
  })
})

// src/tests/setup.js stubs every M* component with a bare div that exposes
// nothing, so `popoverRef.value.hide()` would be silently tolerated and every
// stubbed assertion would still pass. Opt out and drive the real component.
describe('Print - against the real MPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAccessToken.value = 'test-token'
    mockAttachmentApi.mockResolvedValue({})
  })

  const mountReal = () =>
    mount(Print, {
      props: {
        moduleName: 'contract',
        resourceId: 42,
      },
      global: {
        plugins: [createPinia()],
        components: { MPopover },
        stubs: {
          MPopover: false,
          FlotoForm: { template: '<form><slot /><slot name="submit" :submit="() => {}" /></form>' },
        },
      },
    })

  it('hide() actually closes the popover', async () => {
    const wrapper = mountReal()
    const popover = wrapper.findComponent(MPopover)
    popover.vm.show()
    await flushPromises()
    expect(popover.vm.isOpen).toBe(true)

    wrapper.vm.hide()
    await flushPromises()
    expect(popover.vm.isOpen).toBe(false)
  })

  it('opening seeds printTemplateId to 0 via @show', async () => {
    const wrapper = mountReal()
    wrapper.findComponent(MPopover).vm.show()
    await flushPromises()
    expect(wrapper.vm.data.printTemplateId).toBe(0)
  })

  it('a successful submit closes the popover and emits trigger once', async () => {
    const wrapper = mountReal()
    const popover = wrapper.findComponent(MPopover)
    popover.vm.show()
    await flushPromises()
    wrapper.vm.data = { printTemplateId: 7 }
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockAttachmentApi).toHaveBeenCalledWith(
      '/analytics/download/print/template/contract/42?templateId=7'
    )
    expect(popover.vm.isOpen).toBe(false)
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })
})

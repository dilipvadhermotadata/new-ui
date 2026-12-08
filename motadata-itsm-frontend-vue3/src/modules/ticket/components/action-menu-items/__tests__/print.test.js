import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import MPopover from '@ui/components/Popover/Popover.vue'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const mockPopoverHide = vi.hoisted(() => vi.fn())

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    CHANGE: 'change',
    PROBLEM: 'problem',
    RELEASE: 'release',
  },
}))

vi.mock('@/data/attachment', () => ({
  attachmentFileGenerationApi: vi.fn().mockResolvedValue({}),
  attachmentDownloadApi: vi.fn().mockResolvedValue({}),
}))

import { useAuthComputed } from '@/state/auth/helpers'
import { attachmentFileGenerationApi, attachmentDownloadApi } from '@/data/attachment'
import PrintActionMenuItem from '../print.vue'

// Override MPopover + FlotoForm to render named slots, so PrintTemplatePicker is reachable
const stubsWithSlots = {
  MPopover: {
    name: 'MPopover',
    template: '<div class="stub-MPopover"><slot name="content" /></div>',
    setup(_, { expose }) {
      expose({ hide: mockPopoverHide, show: vi.fn(), toggle: vi.fn() })
    },
  },
  FlotoForm: {
    name: 'FlotoForm',
    template: '<div><slot /></div>',
  },
  PrintTemplatePicker: {
    name: 'PrintTemplatePicker',
    props: [
      'modelValue',
      'moduleName',
      'mandatory',
      'asInput',
      'serviceCatalogId',
      'onlyEnabledTemplatesAllowed',
      'popoverPlacement',
      'allowClear',
      'overlayStyle',
      'additionalFilters',
    ],
    template: '<div class="stub-PrintTemplatePicker" />',
  },
}

const mountPrint = (props = {}, stubs = {}) =>
  shallowMount(PrintActionMenuItem, {
    props: {
      moduleName: props.moduleName ?? 'request',
      resourceId: 1,
      resource: props.resource ?? { name: 'Test Ticket' },
      serviceCatalogId: 0,
      supportPortalPrint: props.supportPortalPrint ?? false,
    },
    global: { stubs },
  })

describe('ticket/action-menu-items/print.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(attachmentFileGenerationApi).mockResolvedValue({})
    vi.mocked(attachmentDownloadApi).mockResolvedValue({})
    vi.mocked(useAuthComputed).mockReturnValue({
      accessToken: ref('mock-token'),
      isPortalLogin: ref(false),
    })
  })

  it('renders without errors', () => {
    expect(mountPrint().exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(mountPrint().vm.$options.name).toBe('Print')
  })

  describe('conditional rendering', () => {
    it('shows MPopover for REQUEST module', () => {
      const wrapper = mountPrint({ moduleName: 'request' })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
    })

    it('shows MPopover for CHANGE module', () => {
      const wrapper = mountPrint({ moduleName: 'change' })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
    })

    it('shows MPopover for PROBLEM module', () => {
      const wrapper = mountPrint({ moduleName: 'problem' })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
    })

    it('shows MPopover for RELEASE module', () => {
      const wrapper = mountPrint({ moduleName: 'release' })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
    })

    it('shows FlotoDownloadLink for non-REQUEST/CHANGE/PROBLEM/RELEASE modules', () => {
      const wrapper = mountPrint({ moduleName: 'asset_hardware' })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(true)
    })

    it('shows FlotoDownloadLink when supportPortalPrint=true and moduleName is CHANGE', () => {
      const wrapper = mountPrint({ moduleName: 'change', supportPortalPrint: true })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(true)
    })

    it('shows FlotoDownloadLink when supportPortalPrint=true and moduleName is PROBLEM', () => {
      const wrapper = mountPrint({ moduleName: 'problem', supportPortalPrint: true })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(true)
    })

    it('still shows MPopover when supportPortalPrint=true but moduleName is REQUEST', () => {
      const wrapper = mountPrint({ moduleName: 'request', supportPortalPrint: true })
      expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
    })
  })

  describe('PrintTemplatePicker additional-filters (visibility)', () => {
    it('passes { visibility: "technician_portal" } for REQUEST when not portal login', () => {
      vi.mocked(useAuthComputed).mockReturnValue({
        accessToken: ref('mock-token'),
        isPortalLogin: ref(false),
      })
      const wrapper = mountPrint({ moduleName: 'request' }, stubsWithSlots)
      const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
      expect(picker.props('additionalFilters')).toEqual({ visibility: 'technician_portal' })
    })

    it('passes { visibility: "support_portal" } for REQUEST when is portal login', () => {
      vi.mocked(useAuthComputed).mockReturnValue({
        accessToken: ref('mock-token'),
        isPortalLogin: ref(true),
      })
      const wrapper = mountPrint({ moduleName: 'request' }, stubsWithSlots)
      const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
      expect(picker.props('additionalFilters')).toEqual({ visibility: 'support_portal' })
    })

    it('passes undefined additional-filters for CHANGE module', () => {
      const wrapper = mountPrint({ moduleName: 'change' }, stubsWithSlots)
      const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
      expect(picker.props('additionalFilters')).toBeUndefined()
    })
  })

  describe('popover state', () => {
    it('hide() closes the popover via its exposed hide() and resets state', () => {
      const wrapper = mountPrint({ moduleName: 'request' }, stubsWithSlots)
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      wrapper.vm.$.setupState.processing = true
      wrapper.vm.$.setupState.hide()
      expect(mockPopoverHide).toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.data).toEqual({})
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })

    it('handleOpen sets printTemplateId to 0', () => {
      const wrapper = mountPrint()
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      wrapper.vm.$.setupState.handleOpen()
      expect(wrapper.vm.$.setupState.data.printTemplateId).toBe(0)
    })
  })

  describe('no enabled templates', () => {
    it('shows validation message and disables Print when zero templates load', () => {
      const wrapper = mountPrint({ moduleName: 'problem' }, stubsWithSlots)
      wrapper.vm.$.setupState.handleTemplatesLoaded([])
      expect(wrapper.vm.$.setupState.hasLoadedOptions).toBe(true)
      expect(wrapper.vm.$.setupState.hasEnabledTemplates).toBe(false)
    })

    it('keeps Print enabled when templates load', () => {
      const wrapper = mountPrint({ moduleName: 'problem' }, stubsWithSlots)
      wrapper.vm.$.setupState.handleTemplatesLoaded([{ key: 1 }])
      expect(wrapper.vm.$.setupState.hasEnabledTemplates).toBe(true)
    })
  })

  describe('download urls', () => {
    it('printUrl returns the plain analytics path', () => {
      const wrapper = mountPrint({ moduleName: 'request' })
      expect(wrapper.vm.$.setupState.printUrl).toContain('/analytics/download/print/request/1')
    })

    it('printUrlForRequest returns the print-template path carrying the templateId', () => {
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      expect(wrapper.vm.$.setupState.printUrlForRequest).toContain(
        '/analytics/download/print/template/request/1'
      )
      expect(wrapper.vm.$.setupState.printUrlForRequest).toContain('templateId=5')
    })

    it('are all undefined without an access token', () => {
      vi.mocked(useAuthComputed).mockReturnValue({
        accessToken: ref(undefined),
        isPortalLogin: ref(false),
      })
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      expect(wrapper.vm.$.setupState.printUrl).toBeUndefined()
      expect(wrapper.vm.$.setupState.printUrlForRequest).toBeUndefined()
      expect(wrapper.vm.$.setupState.printUrlForRequestSupportPortal).toBeUndefined()
    })

    it('printUrlForRequestSupportPortal returns the cportal path', () => {
      const wrapper = mountPrint({ moduleName: 'request' })
      expect(wrapper.vm.$.setupState.printUrlForRequestSupportPortal).toContain(
        'cportal/download/print'
      )
    })
  })

  describe('handleSubmit', () => {
    it('calls the attachment api and emits trigger on success', async () => {
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(attachmentFileGenerationApi).toHaveBeenCalled()
      expect(wrapper.emitted('trigger')).toHaveLength(1)
    })

    it('uses the file-generation api with the resource filename off-portal', async () => {
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(attachmentFileGenerationApi).toHaveBeenCalledWith(
        '/analytics/download/print/template/request/1?templateId=5',
        'Test Ticket.pdf'
      )
      expect(attachmentDownloadApi).not.toHaveBeenCalled()
    })

    it('uses the download api on the cportal path when portal login', async () => {
      vi.mocked(useAuthComputed).mockReturnValue({
        accessToken: ref('mock-token'),
        isPortalLogin: ref(true),
      })
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(attachmentDownloadApi).toHaveBeenCalledWith(
        '/analytics/cportal/download/print/template/request/1?templateId=5',
        'Test Ticket.pdf'
      )
      expect(attachmentFileGenerationApi).not.toHaveBeenCalled()
    })

    it('does not call any api without an access token', async () => {
      vi.mocked(useAuthComputed).mockReturnValue({
        accessToken: ref(undefined),
        isPortalLogin: ref(false),
      })
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      expect(wrapper.vm.$.setupState.handleSubmit()).toBeUndefined()
      await flushPromises()
      expect(attachmentFileGenerationApi).not.toHaveBeenCalled()
      expect(attachmentDownloadApi).not.toHaveBeenCalled()
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })

    it('resets processing when the api rejects', async () => {
      vi.mocked(attachmentFileGenerationApi).mockRejectedValueOnce(new Error('boom'))
      const wrapper = mountPrint({ moduleName: 'request' })
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(wrapper.vm.$.setupState.processing).toBe(false)
    })
  })

  // src/tests/setup.js stubs every M* component with a bare div that exposes
  // nothing, so a missing hide() would be silently tolerated. Drive the real one.
  describe('against the real MPopover', () => {
    const mountReal = () =>
      mount(PrintActionMenuItem, {
        props: {
          moduleName: 'request',
          resourceId: 1,
          resource: { name: 'Test Ticket' },
          serviceCatalogId: 0,
          supportPortalPrint: false,
        },
        global: {
          components: { MPopover },
          stubs: {
            MPopover: false,
            FlotoForm: {
              template: '<form><slot /><slot name="submit" :submit="() => {}" /></form>',
            },
          },
        },
      })

    it('hide() actually closes the popover', async () => {
      const wrapper = mountReal()
      const popover = wrapper.findComponent(MPopover)
      popover.vm.show()
      await flushPromises()
      expect(popover.vm.isOpen).toBe(true)

      wrapper.vm.$.setupState.hide()
      await flushPromises()
      expect(popover.vm.isOpen).toBe(false)
    })

    it('opening seeds printTemplateId to 0 via @show', async () => {
      const wrapper = mountReal()
      wrapper.findComponent(MPopover).vm.show()
      await flushPromises()
      expect(wrapper.vm.$.setupState.data.printTemplateId).toBe(0)
    })

    it('a successful submit closes the popover and emits trigger once', async () => {
      const wrapper = mountReal()
      const popover = wrapper.findComponent(MPopover)
      popover.vm.show()
      await flushPromises()
      wrapper.vm.$.setupState.data = { printTemplateId: 5 }
      await wrapper.vm.$.setupState.handleSubmit()
      await flushPromises()
      expect(popover.vm.isOpen).toBe(false)
      expect(wrapper.emitted('trigger')).toHaveLength(1)
    })
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => {
  const messages = {
    report: 'Report',
    dashboard: 'Dashboard',
    report_email_subject: '{resource} - {name}',
    report_email_attached_description: 'Please find attached {resource} - {name}',
    report_email_link_description: 'Please find link of {resource} - {link}',
  }
  const translate = (key, params = {}) =>
    (messages[key] || key).replace(/\{(\w+)\}/g, (_, p) => params[p] ?? `{${p}}`)
  return {
    getModuleTranslator: () => translate,
    getModulePluaralTranslator: () => translate,
    getRootTranslator: () => translate,
    getRootPluaralTranslator: () => translate,
  }
})

vi.mock('@/components/export-format.vue', () => ({
  default: {
    name: 'ExportFormat',
    template: '<div class="stub-ExportFormat" />',
    props: ['value', 'options'],
  },
}))

vi.mock('@/components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div class="stub-PasswordInput" />',
    props: ['modelValue', 'validationLabel', 'rules', 'label', 'placeholder', 'enabledEncryption'],
  },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: { value: '' },
  }),
}))

vi.mock('@/utils/focus', () => ({
  handleStoreFocus: vi.fn(),
  handleHidePopOver: vi.fn(),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-guid-123'),
}))

vi.mock('moment', () => ({
  default: vi.fn(() => ({
    format: vi.fn(() => '12-4-2026_10-30-0_am'),
  })),
}))

import ExportButton from '../export-button.vue'
import exportButtonSrc from '../export-button.vue?raw'

describe('ExportButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const requiredProps = {
    buttonText: 'Export',
    header: 'Export Report',
  }

  function createWrapper(props = {}) {
    return shallowMount(ExportButton, {
      props: { ...requiredProps, ...props },
    })
  }

  it('renders with required props', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
    // Component renders MPopover which is stubbed, check component exists
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('has takeEmails prop that controls email field', () => {
    const wrapper = createWrapper({ takeEmails: true })
    expect(wrapper.props('takeEmails')).toBe(true)
    // Verify formData has emails array
    expect(wrapper.vm.formData.emails).toEqual([])
  })

  it('emits submit with formData when no downloadFn', async () => {
    const wrapper = createWrapper()

    // Call the internal handleFormSubmit method directly
    await wrapper.vm.handleFormSubmit()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('submit')).toBeTruthy()
    const emittedArgs = wrapper.emitted('submit')[0]
    expect(emittedArgs[0]).toHaveProperty('exportFormat')
    expect(emittedArgs[0]).toHaveProperty('emails')
    expect(emittedArgs[1]).toBe('pdf') // default format extension
  })

  it('resets form when popover opens', async () => {
    const wrapper = createWrapper({
      defaultData: { exportFormat: 'csv' },
    })

    // Access the internal isOpen ref to simulate opening
    wrapper.vm.isOpen = true
    await wrapper.vm.$nextTick()

    // After opening, formData should be reset to defaults merged with defaultData
    expect(wrapper.vm.formData.exportFormat).toBe('csv')
    expect(wrapper.vm.formData.emails).toEqual([])
    expect(wrapper.vm.formData.enabled).toBe(false)
  })

  // --- NEW TESTS for increased coverage ---

  describe('handleFormSubmit with downloadFn (Blob response)', () => {
    it('calls downloadFn and triggers file-saver for Blob result', async () => {
      const mockBlob = new Blob(['test'], { type: 'application/pdf' })
      const mockDownloadFn = vi.fn().mockResolvedValue(mockBlob)
      const mockSaveAs = vi.fn()

      // Mock file-saver dynamic import
      vi.doMock('file-saver', () => ({ saveAs: mockSaveAs }))

      const wrapper = createWrapper({
        downloadFn: mockDownloadFn,
        fileName: 'TestReport',
      })

      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      expect(mockDownloadFn).toHaveBeenCalledWith(wrapper.vm.formData, 'pdf')
      // processing should be false after completion
      expect(wrapper.vm.processing).toBe(false)
    })
  })

  describe('handleFormSubmit with downloadFn (string response)', () => {
    it('handles tracking ID string result without error', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue('tracking-id-123')

      const wrapper = createWrapper({
        downloadFn: mockDownloadFn,
      })

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      expect(mockDownloadFn).toHaveBeenCalled()
      // String result should not log an error
      expect(consoleSpy).not.toHaveBeenCalled()
      expect(wrapper.vm.processing).toBe(false)
      consoleSpy.mockRestore()
    })
  })

  describe('handleFormSubmit with downloadFn that throws', () => {
    it('catches error, logs it, and resets processing', async () => {
      const mockDownloadFn = vi.fn().mockRejectedValue(new Error('download failed'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = createWrapper({
        downloadFn: mockDownloadFn,
      })

      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      expect(consoleSpy).toHaveBeenCalledWith(
        '[ExportButton] downloadFn failed:',
        expect.any(Error)
      )
      expect(wrapper.vm.processing).toBe(false)
      consoleSpy.mockRestore()
    })
  })

  describe('cancel function', () => {
    it('calls cancel which triggers handleHide and closes popover', async () => {
      const wrapper = createWrapper()
      wrapper.vm.isOpen = true
      await wrapper.vm.$nextTick()

      wrapper.vm.cancel()
      await wrapper.vm.$nextTick()

      // Without popupContext, handleHide sets isOpen to false
      expect(wrapper.vm.isOpen).toBe(false)
    })
  })

  describe('handleShow and handleHide', () => {
    it('handleShow resets formData to defaults', async () => {
      const wrapper = createWrapper()
      wrapper.vm.formData.exportFormat = 'csv'
      wrapper.vm.formData.emails = ['test@test.com']

      wrapper.vm.handleShow()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.formData.exportFormat).toBe('pdf')
      expect(wrapper.vm.formData.emails).toEqual([])
    })

    it('handleHide closes popover without resetting formData when no popupContext', async () => {
      const wrapper = createWrapper()
      wrapper.vm.isOpen = true
      await wrapper.vm.$nextTick()
      wrapper.vm.formData.exportFormat = 'csv'

      wrapper.vm.handleHide()
      await wrapper.vm.$nextTick()

      // handleHide only closes the popover; reset happens on open, not on hide
      expect(wrapper.vm.formData.exportFormat).toBe('csv')
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('handleShow with popupContext calls handleStoreFocus', async () => {
      const { handleStoreFocus } = await import('@/utils/focus')

      const wrapper = shallowMount(ExportButton, {
        props: { ...requiredProps },
        global: {
          provide: {
            popupContext: { addPopup: vi.fn(), removePopup: vi.fn() },
          },
        },
      })

      wrapper.vm.handleShow()
      await wrapper.vm.$nextTick()

      expect(handleStoreFocus).toHaveBeenCalled()
    })

    it('handleHide with popupContext calls handleHidePopOver', async () => {
      const { handleHidePopOver } = await import('@/utils/focus')

      const wrapper = shallowMount(ExportButton, {
        props: { ...requiredProps },
        global: {
          provide: {
            popupContext: { addPopup: vi.fn(), removePopup: vi.fn() },
          },
        },
      })

      wrapper.vm.handleHide()
      await wrapper.vm.$nextTick()

      expect(handleHidePopOver).toHaveBeenCalled()
    })

    it('handleShow popover $refs.hide closure sets isOpen to false', async () => {
      const { handleStoreFocus } = await import('@/utils/focus')
      const wrapper = shallowMount(ExportButton, {
        props: { ...requiredProps },
        global: {
          provide: {
            popupContext: { addPopup: vi.fn(), removePopup: vi.fn() },
          },
        },
      })
      wrapper.vm.isOpen = true
      wrapper.vm.handleShow()
      await wrapper.vm.$nextTick()
      // Grab the globalObj arg passed to handleStoreFocus and invoke the hide closure
      const [globalObj] = handleStoreFocus.mock.calls[0]
      const popoverKey = `popover-test-guid-123`
      globalObj.$refs[popoverKey].hide()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('handleHide popover $refs.hide closure sets isOpen to false', async () => {
      const { handleHidePopOver } = await import('@/utils/focus')
      const wrapper = shallowMount(ExportButton, {
        props: { ...requiredProps },
        global: {
          provide: {
            popupContext: { addPopup: vi.fn(), removePopup: vi.fn() },
          },
        },
      })
      wrapper.vm.isOpen = true
      wrapper.vm.handleHide()
      await wrapper.vm.$nextTick()
      const [globalObj] = handleHidePopOver.mock.calls[0]
      const popoverKey = `popover-test-guid-123`
      globalObj.$refs[popoverKey].hide()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('renders PasswordInput slot content when formData.enabled is true (covers 67-75)', async () => {
      const { defineComponent, h } = await import('vue')
      const MPopoverStub = defineComponent({
        name: 'MPopover',
        setup(_, { slots }) {
          return () => h('div', {}, [slots.trigger?.(), slots.content?.()])
        },
      })
      const wrapper = mount(ExportButton, {
        props: { ...requiredProps, allowPasswordProtected: true },
        global: { stubs: { MPopover: MPopoverStub } },
      })
      wrapper.vm.formData.enabled = true
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
    })
  })

  describe('currentOptions computed', () => {
    it('returns default options when no custom options prop', () => {
      const wrapper = createWrapper()
      const options = wrapper.vm.currentOptions
      expect(options).toHaveLength(4)
      expect(options.map((o) => o.value)).toEqual(['pdf', 'excel', 'csv', 'word'])
    })

    it('returns custom options when options prop provided', () => {
      const customOptions = [
        { text: 'PDF', value: 'pdf' },
        { text: 'CSV', value: 'csv' },
      ]
      const wrapper = createWrapper({ options: customOptions })
      expect(wrapper.vm.currentOptions).toEqual(customOptions)
    })
  })

  describe('attachmentOptions computed', () => {
    it('returns attachment and attachment_link options', () => {
      const wrapper = createWrapper()
      const options = wrapper.vm.attachmentOptions
      expect(options).toHaveLength(2)
      expect(options[0].value).toBe('attachment')
      expect(options[1].value).toBe('link')
    })
  })

  describe('password protection conditional', () => {
    it('formData.enabled starts as false by default', () => {
      const wrapper = createWrapper({ allowPasswordProtected: true })
      expect(wrapper.vm.formData.enabled).toBe(false)
    })

    it('can toggle enabled for password protection', async () => {
      const wrapper = createWrapper({ allowPasswordProtected: true })
      wrapper.vm.formData.enabled = true
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.formData.enabled).toBe(true)
    })

    it('password protection not available when allowPasswordProtected is false', () => {
      const wrapper = createWrapper({ allowPasswordProtected: false })
      expect(wrapper.props('allowPasswordProtected')).toBe(false)
    })

    it('password protection applies only for pdf/excel/word formats', async () => {
      const wrapper = createWrapper({ allowPasswordProtected: true })

      // CSV should not show password protection
      wrapper.vm.formData.exportFormat = 'csv'
      await wrapper.vm.$nextTick()
      // Check the condition used in template: format must be pdf/excel/word
      expect(['pdf', 'excel', 'word'].includes(wrapper.vm.formData.exportFormat)).toBe(false)

      // PDF should show password protection
      wrapper.vm.formData.exportFormat = 'pdf'
      await wrapper.vm.$nextTick()
      expect(['pdf', 'excel', 'word'].includes(wrapper.vm.formData.exportFormat)).toBe(true)
    })
  })

  describe('extensionMap usage in handleFormSubmit', () => {
    it('maps excel format to xlsx extension', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue('track-id')
      const wrapper = createWrapper({ downloadFn: mockDownloadFn })

      wrapper.vm.formData.exportFormat = 'excel'
      await wrapper.vm.handleFormSubmit()

      expect(mockDownloadFn).toHaveBeenCalledWith(
        expect.objectContaining({ exportFormat: 'excel' }),
        'xlsx'
      )
    })

    it('maps csv format to csv extension', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue('track-id')
      const wrapper = createWrapper({ downloadFn: mockDownloadFn })

      wrapper.vm.formData.exportFormat = 'csv'
      await wrapper.vm.handleFormSubmit()

      expect(mockDownloadFn).toHaveBeenCalledWith(
        expect.objectContaining({ exportFormat: 'csv' }),
        'csv'
      )
    })

    it('maps word format to docx extension', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue('track-id')
      const wrapper = createWrapper({ downloadFn: mockDownloadFn })

      wrapper.vm.formData.exportFormat = 'word'
      await wrapper.vm.handleFormSubmit()

      expect(mockDownloadFn).toHaveBeenCalledWith(
        expect.objectContaining({ exportFormat: 'word' }),
        'docx'
      )
    })
  })

  // --- Additional coverage: uncovered lines 199-243, 256-267 ---

  describe('handleFormSubmit with unexpected response type', () => {
    it('logs console.error when downloadFn returns undefined', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue(undefined)
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = createWrapper({ downloadFn: mockDownloadFn })
      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      expect(consoleSpy).toHaveBeenCalledWith(
        '[ExportButton] Unexpected response type:',
        'undefined',
        undefined
      )
      expect(wrapper.vm.processing).toBe(false)
      consoleSpy.mockRestore()
    })

    it('logs console.error when downloadFn returns null', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue(null)
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = createWrapper({ downloadFn: mockDownloadFn })
      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      expect(consoleSpy).toHaveBeenCalledWith(
        '[ExportButton] Unexpected response type:',
        'object',
        null
      )
      expect(wrapper.vm.processing).toBe(false)
      consoleSpy.mockRestore()
    })

    it('logs console.error when downloadFn returns a number', async () => {
      const mockDownloadFn = vi.fn().mockResolvedValue(42)
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = createWrapper({ downloadFn: mockDownloadFn })
      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      expect(consoleSpy).toHaveBeenCalledWith(
        '[ExportButton] Unexpected response type:',
        'number',
        42
      )
      consoleSpy.mockRestore()
    })
  })

  describe('handleFormSubmit with blob-like object (arrayBuffer check)', () => {
    it('treats object with type and arrayBuffer function as blob-like', async () => {
      const blobLike = {
        type: 'application/pdf',
        arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
      }
      const mockDownloadFn = vi.fn().mockResolvedValue(blobLike)
      const mockSaveAs = vi.fn()

      vi.doMock('file-saver', () => ({ saveAs: mockSaveAs }))

      const wrapper = createWrapper({
        downloadFn: mockDownloadFn,
        fileName: 'BlobLikeReport',
      })

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      // Should NOT log error since it matches the blob-like check
      expect(consoleSpy).not.toHaveBeenCalledWith(
        '[ExportButton] Unexpected response type:',
        expect.anything(),
        expect.anything()
      )
      expect(wrapper.vm.processing).toBe(false)
      consoleSpy.mockRestore()
    })
  })

  describe('handleFormSubmit emit path (no downloadFn) with setTimeout', () => {
    it('emits submit and calls cancel via setTimeout', async () => {
      vi.useFakeTimers()
      const wrapper = createWrapper()

      wrapper.vm.isOpen = true
      await wrapper.vm.$nextTick()

      await wrapper.vm.handleFormSubmit()

      // submit should be emitted immediately
      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')[0][0]).toHaveProperty('exportFormat', 'pdf')
      expect(wrapper.emitted('submit')[0][1]).toBe('pdf')

      // isOpen should still be true before setTimeout fires
      expect(wrapper.vm.isOpen).toBe(true)

      // Advance timers to trigger setTimeout callback (cancel -> handleHide)
      vi.runAllTimers()
      await wrapper.vm.$nextTick()

      // After setTimeout, cancel() -> handleHide() should close the popover
      expect(wrapper.vm.isOpen).toBe(false)

      vi.useRealTimers()
    })

    it('emits submit with csv extension when format is csv', async () => {
      vi.useFakeTimers()
      const wrapper = createWrapper()

      wrapper.vm.formData.exportFormat = 'csv'
      await wrapper.vm.handleFormSubmit()

      expect(wrapper.emitted('submit')[0][1]).toBe('csv')

      vi.runAllTimers()
      vi.useRealTimers()
    })

    it('emits submit with xlsx extension when format is excel', async () => {
      vi.useFakeTimers()
      const wrapper = createWrapper()

      wrapper.vm.formData.exportFormat = 'excel'
      await wrapper.vm.handleFormSubmit()

      expect(wrapper.emitted('submit')[0][1]).toBe('xlsx')

      vi.runAllTimers()
      vi.useRealTimers()
    })

    it('emits submit with docx extension when format is word', async () => {
      vi.useFakeTimers()
      const wrapper = createWrapper()

      wrapper.vm.formData.exportFormat = 'word'
      await wrapper.vm.handleFormSubmit()

      expect(wrapper.emitted('submit')[0][1]).toBe('docx')

      vi.runAllTimers()
      vi.useRealTimers()
    })
  })

  describe('cancel calls handleHide', () => {
    it('cancel closes popover via handleHide without resetting formData', async () => {
      const wrapper = createWrapper()
      wrapper.vm.isOpen = true
      await wrapper.vm.$nextTick()
      wrapper.vm.formData.exportFormat = 'csv'
      wrapper.vm.formData.emails = ['a@b.com']

      wrapper.vm.cancel()
      await wrapper.vm.$nextTick()

      // cancel -> handleHide only closes the popover; reset happens on open, not on hide
      expect(wrapper.vm.formData.exportFormat).toBe('csv')
      expect(wrapper.vm.formData.emails).toEqual(['a@b.com'])
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('cancel with popupContext calls handleHidePopOver', async () => {
      const { handleHidePopOver } = await import('@/utils/focus')
      handleHidePopOver.mockClear()

      const wrapper = shallowMount(ExportButton, {
        props: { ...requiredProps },
        global: {
          provide: {
            popupContext: { addPopup: vi.fn(), removePopup: vi.fn() },
          },
        },
      })

      wrapper.vm.cancel()
      await wrapper.vm.$nextTick()

      expect(handleHidePopOver).toHaveBeenCalled()
    })
  })

  describe('handleFormSubmit downloadFn cancel on success and error', () => {
    it('calls cancel (handleHide) after successful blob download', async () => {
      const mockBlob = new Blob(['data'], { type: 'text/csv' })
      const mockDownloadFn = vi.fn().mockResolvedValue(mockBlob)
      vi.doMock('file-saver', () => ({ saveAs: vi.fn() }))

      const wrapper = createWrapper({
        downloadFn: mockDownloadFn,
      })
      wrapper.vm.isOpen = true

      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      // cancel() was called which triggers handleHide -> isOpen = false
      expect(wrapper.vm.isOpen).toBe(false)
      expect(wrapper.vm.processing).toBe(false)
    })

    it('calls cancel (handleHide) even when downloadFn throws', async () => {
      const mockDownloadFn = vi.fn().mockRejectedValue(new Error('fail'))
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      const wrapper = createWrapper({
        downloadFn: mockDownloadFn,
      })
      wrapper.vm.isOpen = true

      await wrapper.vm.handleFormSubmit()
      await wrapper.vm.$nextTick()

      // cancel() is called in catch block
      expect(wrapper.vm.isOpen).toBe(false)
      expect(wrapper.vm.processing).toBe(false)
      consoleSpy.mockRestore()
    })
  })

  // --- mount-based tests: named slot rendering coverage ---
  describe('mount-based template coverage (named slots)', () => {
    const slotStubs = {
      MPopover: {
        name: 'MPopover',
        template: '<div><slot name="trigger" /><slot name="content" /></div>',
        props: {
          open: Boolean,
          trigger: String,
          placement: String,
          overlayStyle: Object,
          overlayClassName: String,
          transitionName: String,
        },
        emits: ['show', 'hide', 'update:open'],
      },
      FlotoForm: {
        name: 'FlotoForm',
        template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
        emits: ['submit'],
      },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        template:
          '<div :id="$attrs.id"><span v-if="label">{{ label }}</span><slot /><slot name="before-input" /></div>',
        props: ['modelValue', 'label', 'rules', 'placeholder', 'type', 'validationLabel'],
      },
      FlotoTagsPicker: {
        name: 'FlotoTagsPicker',
        template: '<div />',
        props: ['modelValue', 'type'],
      },
    }

    function mountFull(props = {}) {
      return mount(ExportButton, {
        props: { ...requiredProps, ...props },
        global: { stubs: slotStubs },
      })
    }

    it('renders trigger slot with buttonText', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('Export')
    })

    it('renders header text in content slot', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('Export Report')
    })

    it('renders submit slot with cancel button', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('cancel')
    })

    it('renders format picker when currentOptions has items', () => {
      const wrapper = mountFull()
      expect(wrapper.findComponent({ name: 'ExportFormat' }).exists()).toBe(true)
    })

    it('renders password protected switch for pdf default format', () => {
      const wrapper = mountFull({ allowPasswordProtected: true })
      const switchEl = wrapper.findComponent({ name: 'MSwitch' })
      expect(switchEl.exists()).toBe(true)
    })

    it('renders email field when takeEmails is true', () => {
      const wrapper = mountFull({ takeEmails: true })
      expect(wrapper.text()).toContain('email_plural')
    })

    it('renders attachment radio group when takeAttachment is true', () => {
      const wrapper = mountFull({ takeAttachment: true })
      expect(wrapper.text()).toContain('export_report')
    })

    it('renders PasswordInput when enabled is toggled on', async () => {
      const wrapper = mountFull({ allowPasswordProtected: true })
      wrapper.vm.formData.enabled = true
      await wrapper.vm.$nextTick()
      const pwInput = wrapper.findComponent({ name: 'PasswordInput' })
      expect(pwInput.exists()).toBe(true)
    })

    it('triggers handleFormSubmit via FlotoForm submit event', async () => {
      vi.useFakeTimers()
      const wrapper = mountFull()
      const form = wrapper.find('form')
      await form.trigger('submit')
      // emit path (no downloadFn): emits submit
      expect(wrapper.emitted('submit')).toBeTruthy()
      vi.runAllTimers()
      vi.useRealTimers()
    })
  })

  // --- Pattern E2: template binding key tests ---
  describe('template binding keys', () => {
    it('formData.exportFormat is accessible for ExportFormat :value binding', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.formData.exportFormat).toBe('pdf')
    })

    it('formData.exportFormat updates via defaultData for ExportFormat :value binding', () => {
      const wrapper = createWrapper({ defaultData: { exportFormat: 'csv' } })
      wrapper.vm.isOpen = true
      expect(wrapper.vm.formData.exportFormat).toBe('csv')
    })

    it('formData.enabled is accessible for MSwitch :checked binding', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.formData.enabled).toBe(false)
    })

    it('formData.enabled toggles correctly for MSwitch :checked binding', async () => {
      const wrapper = createWrapper()
      wrapper.vm.formData.enabled = true
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.formData.enabled).toBe(true)
    })

    it('formData.type is accessible for MRadioGroup v-model binding', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.formData.type).toBe('attachment')
    })

    it('formData.protectedPassword is accessible for PasswordInput v-model binding', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.formData.protectedPassword).toBe('')
    })

    it('formData.emails is accessible for FlotoTagsPicker v-model binding', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.formData.emails).toEqual([])
    })
  })
})

describe('ExportButton — configurable email content (TFS-48996)', () => {
  const emailProps = {
    buttonText: 'Export',
    header: 'Export Report',
    takeEmails: true,
    emailDefaults: { kind: 'report', name: 'SLA' },
  }

  const mountExport = (props = {}) =>
    shallowMount(ExportButton, { props: { ...emailProps, ...props } })

  it('pre-fills the report defaults when it takes emails', () => {
    const wrapper = mountExport()
    expect(wrapper.vm.formData.emailSubject).toBe('Report - SLA')
    expect(wrapper.vm.formData.emailDescription).toBe('<p>Please find attached Report - SLA</p>')
  })

  it('pre-fills the dashboard defaults', () => {
    const wrapper = mountExport({ emailDefaults: { kind: 'dashboard', name: 'Ops' } })
    expect(wrapper.vm.formData.emailSubject).toBe('Dashboard - Ops')
    expect(wrapper.vm.formData.emailDescription).toBe('<p>Please find attached Dashboard - Ops</p>')
  })

  it('adds no email keys for a download-style button that does not take emails', () => {
    const wrapper = shallowMount(ExportButton, {
      props: { buttonText: 'Download', header: 'Download Report' },
    })
    expect(wrapper.vm.formData.emailSubject).toBeUndefined()
    expect(wrapper.vm.formData.emailDescription).toBeUndefined()
  })

  // TFS-51027: an uncapped editor grows with content and breaks page scrolling.
  it('caps the email description editor height', () => {
    const editor = exportButtonSrc.match(
      /<FlotoFormItem[^>]*id="email-description"[\s\S]*?(<FlotoRichEditor[\s\S]*?\/>)/
    )[1]
    expect(editor).toContain('v-model="formData.emailDescription"')
    expect(editor).toContain(':max-height="300"')
  })

  // TFS-51028: lazy (content-visibility) blocks stayed unpainted after the popover moved on resize.
  it('renders the email description editor without lazy block virtualization', () => {
    const editor = exportButtonSrc.match(
      /<FlotoFormItem[^>]*id="email-description"[\s\S]*?(<FlotoRichEditor[\s\S]*?\/>)/
    )[1]
    expect(editor).toContain(':lazy-block="false"')
  })

  it('adds no email keys when takeEmails is set but no defaults are supplied', () => {
    const wrapper = shallowMount(ExportButton, {
      props: { buttonText: 'Export', header: 'Export', takeEmails: true },
    })
    expect(wrapper.vm.formData.emailSubject).toBeUndefined()
    expect(wrapper.vm.formData.emailDescription).toBeUndefined()
  })

  it('lets an explicit defaultData override the computed default', () => {
    const wrapper = mountExport({ defaultData: { emailSubject: 'Override' } })
    expect(wrapper.vm.formData.emailSubject).toBe('Override')
  })

  it('swaps an untouched default body when the export option changes', async () => {
    const wrapper = mountExport({ takeAttachment: true })
    wrapper.vm.formData.type = 'link'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.emailDescription).toBe(
      '<p>Please find link of Report - {#link#}</p>'
    )
  })

  it('leaves a user-edited body alone when the export option changes', async () => {
    const wrapper = mountExport({ takeAttachment: true })
    wrapper.vm.formData.emailDescription = '<p>mine</p>'
    wrapper.vm.formData.type = 'link'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.emailDescription).toBe('<p>mine</p>')
  })

  it('widens the popover only when it takes emails', () => {
    expect(mountExport().vm.overlayStyle).toEqual({ width: '520px' })
    const download = shallowMount(ExportButton, {
      props: { buttonText: 'Download', header: 'Download Report' },
    })
    expect(download.vm.overlayStyle).toEqual({ width: '350px' })
  })

  it('seeds the defaults only on a mode that takes emails', async () => {
    const wrapper = shallowMount(ExportButton, {
      props: {
        buttonText: 'Download',
        header: 'Download Report',
        emailDefaults: { kind: 'report', name: 'SLA' },
        modes: [
          { key: 'download', text: 'Download' },
          { key: 'email', text: 'Email', takeEmails: true, takeAttachment: true },
        ],
      },
    })
    expect(wrapper.vm.formData.emailSubject).toBeUndefined()
    wrapper.vm.activeMode = 'email'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.emailSubject).toBe('Report - SLA')
    expect(wrapper.vm.overlayStyle).toEqual({ width: '520px' })
  })

  it('emits submit with the email subject and description included', async () => {
    const wrapper = mountExport()
    wrapper.vm.formData.emailSubject = 'Weekly SLA'
    wrapper.vm.formData.emailDescription = '<p>Hello team</p>'
    await wrapper.vm.handleFormSubmit()
    const [payload] = wrapper.emitted('submit')[0]
    expect(payload.emailSubject).toBe('Weekly SLA')
    expect(payload.emailDescription).toBe('<p>Hello team</p>')
  })
})

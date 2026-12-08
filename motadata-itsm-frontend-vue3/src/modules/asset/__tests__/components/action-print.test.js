import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import MPopover from '@ui/components/Popover/Popover.vue'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    _name: 'asset',
    get name() {
      return this._name
    },
    set name(value) {
      this._name = value
    },
  }),
}))

vi.mock('@/constants', () => ({
  default: { CMDB: 'cmdb', ASSET: 'asset' },
}))

const mockAccessToken = vi.hoisted(() => ({ value: 'mock-token' }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: mockAccessToken }),
}))

vi.mock('@/components/data-picker/print-template-picker.vue', () => ({
  default: {
    name: 'PrintTemplatePicker',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'assetTypeId', 'ciTypeId'],
    emits: ['templates-loaded'],
  },
}))

const mockPopoverHide = vi.fn()
const mockAttachmentFileGenerationApi = vi.fn().mockResolvedValue({})
vi.mock('@/data/attachment', () => ({
  attachmentFileGenerationApi: (...args) => mockAttachmentFileGenerationApi(...args),
}))

import Print from '../../components/action-menu-items/print.vue'

const defaultPropsForReal = { assetTypeId: 1, moduleName: 'asset_hardware', resourceId: 101 }

describe('Print', () => {
  let wrapper

  const defaultProps = {
    assetTypeId: 1,
    moduleName: 'asset_hardware',
    resourceId: 101,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(Print, {
      props: { ...defaultProps, ...props },
    })
  }

  // Override MPopover + FlotoForm to render named slots, so PrintTemplatePicker is reachable
  const slotStubs = {
    MPopover: {
      name: 'MPopover',
      template: '<div><slot name="trigger" /><slot name="content" /></div>',
      setup(_, { expose }) {
        expose({ hide: mockPopoverHide, show: vi.fn(), toggle: vi.fn() })
      },
    },
    FlotoForm: {
      name: 'FlotoForm',
      template: '<form><slot /><slot name="submit" :submit="() => {}" /></form>',
    },
  }

  const createWrapperWithSlots = (props = {}) =>
    shallowMount(Print, {
      props: { ...defaultProps, ...props },
      global: { stubs: slotStubs },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('Print')
  })

  it('renders MPopover when moduleName is not CMDB', () => {
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('renders MPopover (not a legacy download link) when moduleName is CMDB', () => {
    wrapper = createWrapper({ moduleName: 'cmdb', assetTypeId: undefined })
    expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
  })

  // CMDB templates are scoped by CI type; asset modules by asset type. Passing the
  // wrong one would silently widen the list to every template in the module.
  it('passes undefined asset-type-id to the picker for CMDB', () => {
    wrapper = createWrapperWithSlots({ moduleName: 'cmdb', assetTypeId: 5 })
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    expect(picker.props('assetTypeId')).toBeUndefined()
  })

  it('passes ci-type-id to the picker for CMDB', () => {
    wrapper = createWrapperWithSlots({ moduleName: 'cmdb', assetTypeId: 5, ciTypeId: 7 })
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    expect(picker.props('ciTypeId')).toBe(7)
    expect(picker.props('assetTypeId')).toBeUndefined()
  })

  it('passes asset-type-id and no ci-type-id for asset modules', () => {
    wrapper = createWrapperWithSlots({ moduleName: 'asset_hardware', assetTypeId: 5, ciTypeId: 7 })
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    expect(picker.props('assetTypeId')).toBe(5)
    expect(picker.props('ciTypeId')).toBeUndefined()
  })

  it('shows validation message and disables Print when zero templates load', async () => {
    wrapper = createWrapperWithSlots()
    const picker = wrapper.findComponent({ name: 'PrintTemplatePicker' })
    await picker.vm.$emit('templates-loaded', [])
    expect(wrapper.vm.hasLoadedOptions).toBe(true)
    expect(wrapper.vm.hasEnabledTemplates).toBe(false)
  })

  it('resets data on handleOpen', () => {
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.handleOpen()
    expect(wrapper.vm.data).toEqual({ printTemplateId: 0 })
  })

  it('closes the popover via its exposed hide() and resets state', () => {
    wrapper = createWrapperWithSlots()
    wrapper.vm.data = { printTemplateId: 5 }
    wrapper.vm.processing = true
    wrapper.vm.hide()
    expect(mockPopoverHide).toHaveBeenCalled()
    expect(wrapper.vm.data).toEqual({})
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits trigger exactly once on hide', () => {
    wrapper.vm.hide()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('emits trigger exactly once on a successful submit', async () => {
    wrapper.vm.data = { printTemplateId: 10 }
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('calls attachmentFileGenerationApi on handleSubmit with valid URL', async () => {
    mockAttachmentFileGenerationApi.mockResolvedValue({})
    wrapper.vm.data = { printTemplateId: 10 }
    await wrapper.vm.handleSubmit()
    expect(mockAttachmentFileGenerationApi).toHaveBeenCalled()
  })

  it('computes printUrlForRequest with template and printTemplateId', () => {
    wrapper.vm.data = { printTemplateId: 42 }
    expect(wrapper.vm.printUrlForRequest).toBe(
      '/analytics/download/print/template/asset_hardware/101?templateId=42'
    )
  })

  it('sends only the url — attachmentFileGenerationApi ignores a client filename', async () => {
    wrapper.vm.data = { printTemplateId: 42 }
    await wrapper.vm.handleSubmit()
    expect(mockAttachmentFileGenerationApi).toHaveBeenCalledWith(
      '/analytics/download/print/template/asset_hardware/101?templateId=42'
    )
  })

  describe('without an access token', () => {
    beforeEach(() => {
      mockAccessToken.value = undefined
    })

    afterEach(() => {
      mockAccessToken.value = 'mock-token'
    })

    it('leaves printUrlForRequest undefined', () => {
      const w = createWrapper()
      w.vm.data = { printTemplateId: 42 }
      expect(w.vm.printUrlForRequest).toBeUndefined()
    })

    it('does not call the api and does not strand processing', async () => {
      const w = createWrapper()
      w.vm.data = { printTemplateId: 42 }
      expect(w.vm.handleSubmit()).toBeUndefined()
      await flushPromises()
      expect(mockAttachmentFileGenerationApi).not.toHaveBeenCalled()
      expect(w.vm.processing).toBe(false)
      expect(w.emitted('trigger')).toBeUndefined()
    })
  })
})

// src/tests/setup.js stubs every M* component with a bare div that exposes
// nothing, so `popoverRef.value?.hide()` would optional-chain into a no-op and
// every stubbed assertion would still pass. Opt out and drive the real one.
describe('Print - against the real MPopover', () => {
  const mountReal = (props = {}) =>
    mount(Print, {
      props: { ...defaultPropsForReal, ...props },
      global: {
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

  it('opening the popover seeds printTemplateId to 0 via @show', async () => {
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
    wrapper.vm.$.setupState.data = { printTemplateId: 10 }
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(popover.vm.isOpen).toBe(false)
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — PrintTemplatePicker sits in MPopover's named #content slot,
// which the global MPopover stub does not render. Override it locally.
// ---------------------------------------------------------------------------
describe('Print — v-model binding', () => {
  const popoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /><slot /></div>',
  }

  const mountWithContent = (props = {}) =>
    shallowMount(Print, {
      props: {
        assetTypeId: 1,
        moduleName: 'asset_hardware',
        resourceId: 101,
        resource: { name: 'Test Asset' },
        ...props,
      },
      global: { stubs: { MPopover: popoverStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders PrintTemplatePicker inside the popover content slot', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'PrintTemplatePicker' }).exists()).toBe(true)
  })

  it('passes data.printTemplateId down to PrintTemplatePicker as modelValue', async () => {
    const w = mountWithContent()
    w.vm.handleOpen()
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'PrintTemplatePicker' }).props('modelValue')).toBe(0)
  })

  it('updates data.printTemplateId when PrintTemplatePicker emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'PrintTemplatePicker' }).vm.$emit('update:modelValue', 42)
    expect(w.vm.data.printTemplateId).toBe(42)
  })

  it('reflects the v-model value in printUrlForRequest', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'PrintTemplatePicker' }).vm.$emit('update:modelValue', 42)
    expect(w.vm.printUrlForRequest).toBe(
      '/analytics/download/print/template/asset_hardware/101?templateId=42'
    )
  })

  it('submits the template id received through v-model', async () => {
    mockAttachmentFileGenerationApi.mockResolvedValue({})
    const w = mountWithContent()
    await w.findComponent({ name: 'PrintTemplatePicker' }).vm.$emit('update:modelValue', 7)
    await w.vm.handleSubmit()
    expect(mockAttachmentFileGenerationApi).toHaveBeenCalledWith(
      '/analytics/download/print/template/asset_hardware/101?templateId=7'
    )
  })

  it('passes moduleName through to PrintTemplatePicker', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'PrintTemplatePicker' }).props('moduleName')).toBe(
      'asset_hardware'
    )
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PrintTemplatePicker from '../print-template-picker.vue'

vi.mock('@/modules/print-template/print-template-api', () => ({
  getPrintTemplatesApi: vi.fn(),
}))

import { getPrintTemplatesApi } from '@/modules/print-template/print-template-api'

const DEFAULT_ITEMS = [
  { id: 1, name: 'Template A', enabled: true, primary: true },
  { id: 2, name: 'Template B', enabled: true, primary: false },
  { id: 3, name: 'Template C', enabled: false, primary: false },
]

// A request that came from a service catalog: the module's own templates
// (refModel "request") arrive alongside the catalog's (refModel "service_catalog").
const MIXED_ITEMS = [
  { id: 1, name: 'Standard', refModel: 'request', enabled: true, primary: true },
  { id: 2, name: 'Copy of Standard', refModel: 'request', enabled: true, primary: false },
  { id: 21, name: 'Catalog Standard', refModel: 'service_catalog', enabled: true, primary: false },
]

describe('PrintTemplatePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getPrintTemplatesApi.mockResolvedValue({ items: DEFAULT_ITEMS })
  })

  const wrap = (props = {}) =>
    mount(PrintTemplatePicker, {
      props: { moduleName: 'incident', ...props },
    })

  const mountWith = async (items, props = {}) => {
    getPrintTemplatesApi.mockResolvedValue({ items })
    const wrapper = wrap({ moduleName: 'request', ...props })
    await flushPromises()
    return wrapper
  }

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('loads templates on mount', async () => {
    const wrapper = wrap()
    await flushPromises()
    const templates = wrapper.vm.$.setupState.templates
    expect(templates).toHaveLength(3)
    expect(templates[0]).toMatchObject({ key: 1 })
  })

  it('filters to only enabled templates when onlyEnabledTemplatesAllowed', async () => {
    const wrapper = wrap({ onlyEnabledTemplatesAllowed: true })
    await flushPromises()
    const templates = wrapper.vm.$.setupState.templates
    expect(templates).toHaveLength(2)
    expect(templates.every((t) => t.enabled)).toBe(true)
  })

  it('sets default value to primary template when mandatory and no modelValue', async () => {
    const wrapper = wrap({ mandatory: true })
    await flushPromises()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1]
    expect(lastEmit).toEqual([1])
  })

  it('does not set default value when modelValue is provided', async () => {
    const wrapper = wrap({ mandatory: true, modelValue: 2 })
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('shows the default template when the selected one no longer exists', async () => {
    const wrapper = wrap({ modelValue: 99 })
    await flushPromises()
    expect(wrapper.vm.$.setupState.resolvedValue).toBe(1)
  })

  it('emits the default so the form saves what it shows', async () => {
    const wrapper = wrap({ modelValue: 99 })
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
    expect(wrapper.emitted('change')).toEqual([[1]])
  })

  it('leaves a dangling value alone when no default template exists', async () => {
    getPrintTemplatesApi.mockResolvedValue({
      items: DEFAULT_ITEMS.map((i) => ({ ...i, primary: false })),
    })
    const wrapper = wrap({ modelValue: 99 })
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('leaves an unset value unset rather than showing the default', async () => {
    const wrapper = wrap()
    await flushPromises()
    expect(wrapper.vm.$.setupState.resolvedValue).toBeUndefined()
  })

  it('passes serviceCatalogId to API filter', async () => {
    wrap({ serviceCatalogId: 42 })
    await flushPromises()
    expect(getPrintTemplatesApi).toHaveBeenCalledWith(
      'incident',
      { enabled: true },
      {},
      undefined,
      undefined,
      undefined,
      { serviceCatalogId: 42 }
    )
  })

  // CMDB scopes templates by CI type exactly as asset modules scope by asset type.
  describe('context filter', () => {
    const contextArg = () => getPrintTemplatesApi.mock.calls[0][6]

    // The server takes one assetCiTypeId param for both scopes.
    it('sends the CI type as assetCiTypeId', async () => {
      wrap({ moduleName: 'cmdb', ciTypeId: 7 })
      await flushPromises()
      expect(contextArg()).toEqual({ assetCiTypeId: 7 })
    })

    it('sends the asset type as assetCiTypeId', async () => {
      wrap({ moduleName: 'asset_hardware', assetTypeId: 3 })
      await flushPromises()
      expect(contextArg()).toEqual({ assetCiTypeId: 3 })
    })

    it('never sends the legacy assetTypeId/ciTypeId params', async () => {
      wrap({ moduleName: 'cmdb', ciTypeId: 7 })
      await flushPromises()
      expect(contextArg()).not.toHaveProperty('ciTypeId')
      expect(contextArg()).not.toHaveProperty('assetTypeId')
    })

    it('sends no context filter when neither type is given', async () => {
      wrap({ moduleName: 'cmdb' })
      await flushPromises()
      expect(contextArg()).toEqual({})
    })

    // Only one scope can win; asset type is checked first, so a component that
    // wrongly passed both would silently drop the CI type rather than send both.
    it('prefers assetTypeId over ciTypeId when both are passed', async () => {
      wrap({ moduleName: 'cmdb', assetTypeId: 3, ciTypeId: 7 })
      await flushPromises()
      expect(contextArg()).toEqual({ assetCiTypeId: 3 })
    })

    it('prefers serviceCatalogId over ciTypeId', async () => {
      wrap({ moduleName: 'request', serviceCatalogId: 42, ciTypeId: 7 })
      await flushPromises()
      expect(contextArg()).toEqual({ serviceCatalogId: 42 })
    })
  })

  describe('templates-loaded signal', () => {
    const lastEmit = (wrapper) => {
      const emitted = wrapper.emitted('templates-loaded')
      expect(emitted).toBeTruthy()
      return emitted[emitted.length - 1]
    }

    it('emits the loaded (enabled-only) templates after fetch resolves', async () => {
      const wrapper = wrap({ onlyEnabledTemplatesAllowed: true })
      await flushPromises()
      const [templates, meta] = lastEmit(wrapper)
      expect(templates).toHaveLength(2)
      expect(templates.every((t) => t.enabled)).toBe(true)
      expect(meta).toEqual({ failed: false })
    })

    it('emits an empty array, not a failure, when the module has no templates', async () => {
      getPrintTemplatesApi.mockResolvedValue({ items: [] })
      const wrapper = wrap({ onlyEnabledTemplatesAllowed: true })
      await flushPromises()
      expect(lastEmit(wrapper)).toEqual([[], { failed: false }])
    })

    // A rejected fetch must be distinguishable from a genuinely empty module:
    // the api client already toasts the error, and consumers rely on the flag to
    // avoid claiming "no print template available" and disabling Print.
    it('flags a failed fetch so it is not mistaken for an empty module', async () => {
      const err = vi.spyOn(console, 'error').mockImplementation(() => {})
      getPrintTemplatesApi.mockRejectedValue(new Error('boom'))
      const wrapper = wrap({ onlyEnabledTemplatesAllowed: true })
      await flushPromises()
      expect(lastEmit(wrapper)).toEqual([[], { failed: true }])
      err.mockRestore()
    })

    it('clears previously loaded templates when a later fetch fails', async () => {
      const err = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = wrap({ onlyEnabledTemplatesAllowed: true })
      await flushPromises()
      expect(lastEmit(wrapper)[0]).toHaveLength(2)

      getPrintTemplatesApi.mockRejectedValue(new Error('boom'))
      await wrapper.vm.$.setupState.loadTemplates()
      expect(lastEmit(wrapper)).toEqual([[], { failed: true }])
      err.mockRestore()
    })
  })

  describe('incident / service request sections', () => {
    it('splits templates by refModel with a header above each section', async () => {
      const wrapper = await mountWith(MIXED_ITEMS)
      const { grouped, options } = wrapper.vm.$.setupState

      expect(grouped).toBe(true)
      expect(options.map((o) => [o.isGroupHeader === true, o.headerLabel ?? o.text])).toEqual([
        [true, 'incident'],
        [false, 'Standard'],
        [false, 'Copy of Standard'],
        [true, 'service_request'],
        [false, 'Catalog Standard'],
      ])
    })

    it('does not group when every template shares one refModel', async () => {
      const wrapper = await mountWith(MIXED_ITEMS.filter((i) => i.refModel === 'request'))
      const { grouped, options } = wrapper.vm.$.setupState

      expect(grouped).toBe(false)
      expect(options.some((o) => o.isGroupHeader)).toBe(false)
    })

    it('does not group modules other than request', async () => {
      getPrintTemplatesApi.mockResolvedValue({ items: MIXED_ITEMS })
      const wrapper = wrap({ moduleName: 'purchase' })
      await flushPromises()

      expect(wrapper.vm.$.setupState.grouped).toBe(false)
    })

    it('treats a missing refModel as an incident template rather than dropping it', async () => {
      const wrapper = await mountWith([...MIXED_ITEMS, { id: 9, name: 'Legacy', enabled: true }])
      const { options } = wrapper.vm.$.setupState

      const incidentNames = options
        .slice(
          1,
          options.findIndex((o) => o.headerLabel === 'service_request')
        )
        .map((o) => o.text)
      expect(incidentNames).toContain('Legacy')
    })

    // The base picker filters options on `text`. Headers carry their section's
    // template names there so they survive search alongside a matching template,
    // while the section title itself stays unmatchable.
    it('gives each header its own templates as searchable text, not the section title', async () => {
      const wrapper = await mountWith(MIXED_ITEMS)
      const headers = wrapper.vm.$.setupState.options.filter((o) => o.isGroupHeader)

      expect(headers.map((h) => h.text)).toEqual(['Standard\nCopy of Standard', 'Catalog Standard'])
      expect(headers.some((h) => h.text.includes(h.headerLabel))).toBe(false)
    })

    it('does not match a header on a query straddling two of its template names', async () => {
      const wrapper = await mountWith(MIXED_ITEMS)
      const [incidentHeader] = wrapper.vm.$.setupState.options.filter((o) => o.isGroupHeader)

      // "Standard" + "Copy of Standard" must not make "standard copy" matchable,
      // or the header would render with every one of its templates filtered out.
      const matches = (query) => incidentHeader.text.toLowerCase().includes(query.toLowerCase())

      expect(matches('standard copy')).toBe(false)
      expect(matches('copy of')).toBe(true)
    })

    it('still resolves the mandatory default to the primary template', async () => {
      const wrapper = await mountWith(MIXED_ITEMS, { mandatory: true })
      const emitted = wrapper.emitted('update:modelValue')

      expect(emitted[emitted.length - 1]).toEqual([1])
    })
  })
})

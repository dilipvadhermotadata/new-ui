import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePrintTemplatePopover } from '@/composables/usePrintTemplatePopover'

describe('usePrintTemplatePopover', () => {
  let emit
  let submit
  let buildUrl

  const setup = (overrides = {}) =>
    usePrintTemplatePopover({
      emit,
      buildUrl,
      submit,
      ...overrides,
    })

  beforeEach(() => {
    emit = vi.fn()
    submit = vi.fn(() => Promise.resolve())
    buildUrl = vi.fn((templateId) => `/print?templateId=${templateId}`)
  })

  describe('initial state', () => {
    it('starts with no popover, no data and nothing loaded', () => {
      const p = setup()
      expect(p.popoverRef.value).toBeNull()
      expect(p.data.value).toEqual({})
      expect(p.processing.value).toBe(false)
      expect(p.hasLoadedOptions.value).toBe(false)
      expect(p.hasEnabledTemplates.value).toBe(false)
    })
  })

  describe('handleOpen', () => {
    it('seeds an empty template selection', () => {
      const p = setup()
      p.handleOpen()
      expect(p.data.value).toEqual({ printTemplateId: 0 })
    })

    it('clears the loaded flags so a reopen re-evaluates the templates', () => {
      const p = setup()
      p.handleTemplatesLoaded([])
      expect(p.hasLoadedOptions.value).toBe(true)
      expect(p.hasEnabledTemplates.value).toBe(false)

      p.handleOpen()
      expect(p.hasLoadedOptions.value).toBe(false)
      expect(p.hasEnabledTemplates.value).toBe(false)
    })
  })

  describe('handleTemplatesLoaded', () => {
    it('marks templates available when the picker returns some', () => {
      const p = setup()
      p.handleTemplatesLoaded([{ id: 1 }, { id: 2 }])
      expect(p.hasLoadedOptions.value).toBe(true)
      expect(p.hasEnabledTemplates.value).toBe(true)
    })

    it('marks templates unavailable on an empty list', () => {
      const p = setup()
      p.handleTemplatesLoaded([])
      expect(p.hasLoadedOptions.value).toBe(true)
      expect(p.hasEnabledTemplates.value).toBe(false)
    })

    it.each([[undefined], [null]])('treats %s as no templates', (value) => {
      const p = setup()
      p.handleTemplatesLoaded(value)
      expect(p.hasLoadedOptions.value).toBe(true)
      expect(p.hasEnabledTemplates.value).toBe(false)
    })

    // A failed fetch must not read as "this module has no templates": the api
    // client already toasted the error, so the empty-state copy stays hidden and
    // Print stays enabled instead of dead-ending the user.
    it('does not count a failed load as loaded', () => {
      const p = setup()
      p.handleTemplatesLoaded([], { failed: true })
      expect(p.hasLoadedOptions.value).toBe(false)
      expect(p.hasEnabledTemplates.value).toBe(false)
    })

    it('treats a missing meta argument as a successful load', () => {
      const p = setup()
      p.handleTemplatesLoaded([])
      expect(p.hasLoadedOptions.value).toBe(true)
    })

    it('recovers on a later successful load after a failure', () => {
      const p = setup()
      p.handleTemplatesLoaded([], { failed: true })
      p.handleTemplatesLoaded([{ id: 1 }], { failed: false })
      expect(p.hasLoadedOptions.value).toBe(true)
      expect(p.hasEnabledTemplates.value).toBe(true)
    })
  })

  // The three print components all gate their empty-state copy and the Print
  // button's disabled state on `hasLoadedOptions && !hasEnabledTemplates`.
  describe('empty-state gate the components bind to', () => {
    const isEmptyStateShown = (p) => p.hasLoadedOptions.value && !p.hasEnabledTemplates.value

    it('is shown when the module genuinely has no templates', () => {
      const p = setup()
      p.handleTemplatesLoaded([])
      expect(isEmptyStateShown(p)).toBe(true)
    })

    it('is hidden when the load failed', () => {
      const p = setup()
      p.handleTemplatesLoaded([], { failed: true })
      expect(isEmptyStateShown(p)).toBe(false)
    })

    it('is hidden when templates loaded fine', () => {
      const p = setup()
      p.handleTemplatesLoaded([{ id: 1 }])
      expect(isEmptyStateShown(p)).toBe(false)
    })

    it('is hidden before anything has loaded', () => {
      expect(isEmptyStateShown(setup())).toBe(false)
    })
  })

  describe('printUrlForRequest', () => {
    it('builds the url from the selected template', () => {
      const p = setup()
      p.data.value = { printTemplateId: 7 }
      expect(p.printUrlForRequest.value).toBe('/print?templateId=7')
      expect(buildUrl).toHaveBeenCalledWith(7)
    })

    it('re-evaluates when the selection changes', () => {
      const p = setup()
      p.data.value = { printTemplateId: 1 }
      expect(p.printUrlForRequest.value).toBe('/print?templateId=1')
      p.data.value = { printTemplateId: 2 }
      expect(p.printUrlForRequest.value).toBe('/print?templateId=2')
    })

    it('is undefined when the caller cannot build a url', () => {
      const p = setup({ buildUrl: () => undefined })
      p.data.value = { printTemplateId: 3 }
      expect(p.printUrlForRequest.value).toBeUndefined()
    })
  })

  describe('hide', () => {
    it('closes the popover through the exposed hide()', () => {
      const p = setup()
      const popoverHide = vi.fn()
      p.popoverRef.value = { hide: popoverHide }
      p.hide()
      expect(popoverHide).toHaveBeenCalledTimes(1)
    })

    it('resets the form state and notifies the parent menu', () => {
      const p = setup()
      p.data.value = { printTemplateId: 4 }
      p.processing.value = true
      p.hide()
      expect(p.data.value).toEqual({})
      expect(p.processing.value).toBe(false)
      expect(emit).toHaveBeenCalledWith('trigger')
    })

    it('survives a popoverRef without MPopover’s exposed api', () => {
      const p = setup()
      p.popoverRef.value = null
      expect(() => p.hide()).not.toThrow()

      p.popoverRef.value = {}
      expect(() => p.hide()).not.toThrow()
      expect(emit).toHaveBeenCalledTimes(2)
    })
  })

  describe('handleSubmit', () => {
    it('submits the resolved url and closes on success', async () => {
      const p = setup()
      const popoverHide = vi.fn()
      p.popoverRef.value = { hide: popoverHide }
      p.data.value = { printTemplateId: 5 }

      await p.handleSubmit()

      expect(submit).toHaveBeenCalledWith('/print?templateId=5')
      expect(popoverHide).toHaveBeenCalledTimes(1)
      expect(p.processing.value).toBe(false)
      expect(emit).toHaveBeenCalledTimes(1)
      expect(emit).toHaveBeenCalledWith('trigger')
    })

    it('returns the submit promise so callers can await it', () => {
      const p = setup()
      p.data.value = { printTemplateId: 5 }
      expect(p.handleSubmit()).toBeInstanceOf(Promise)
    })

    it('flags processing while the download is in flight', async () => {
      let resolveSubmit
      const p = setup({ submit: () => new Promise((r) => (resolveSubmit = r)) })
      p.data.value = { printTemplateId: 5 }

      const pending = p.handleSubmit()
      expect(p.processing.value).toBe(true)

      resolveSubmit()
      await pending
      expect(p.processing.value).toBe(false)
    })

    it('clears processing but keeps the popover open when the download fails', async () => {
      const popoverHide = vi.fn()
      const p = setup({ submit: () => Promise.reject(new Error('boom')) })
      p.popoverRef.value = { hide: popoverHide }
      p.data.value = { printTemplateId: 5 }

      await p.handleSubmit()

      expect(p.processing.value).toBe(false)
      expect(popoverHide).not.toHaveBeenCalled()
      expect(p.data.value).toEqual({ printTemplateId: 5 })
      expect(emit).not.toHaveBeenCalled()
    })

    it('does nothing without a resolvable url', () => {
      const p = setup({ buildUrl: () => undefined })
      p.data.value = { printTemplateId: 5 }

      expect(p.handleSubmit()).toBeUndefined()
      expect(submit).not.toHaveBeenCalled()
      expect(p.processing.value).toBe(false)
      expect(emit).not.toHaveBeenCalled()
    })
  })

  it('keeps state isolated between instances', () => {
    const a = setup()
    const b = setup()
    a.handleTemplatesLoaded([{ id: 1 }])
    expect(a.hasEnabledTemplates.value).toBe(true)
    expect(b.hasEnabledTemplates.value).toBe(false)
  })
})

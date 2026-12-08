import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

// ──────────────────────────────────────
// Mocks — declared BEFORE imports
// ──────────────────────────────────────

const mockMergeLocaleMessage = vi.fn()

// Mutable so each test can claim its own locale — the component keeps
// module-scope, locale-keyed caches that would otherwise leak between tests.
const mockLocale = vi.hoisted(() => ({ value: 'en' }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    locale: mockLocale,
    mergeLocaleMessage: mockMergeLocaleMessage,
  }),
}))

// Reactive ref so tests can change currentModule dynamically
const mockCurrentModule = ref(null)

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    get currentModule() {
      return mockCurrentModule.value
    },
  })),
}))

vi.mock('axios', () => ({
  default: vi.fn().mockResolvedValue({ data: {} }),
}))

vi.mock('@/i18n', () => ({
  loadModuleTranslations: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

// ──────────────────────────────────────
// Imports (after mocks)
// ──────────────────────────────────────

import FlotoModule from '../_base-module.vue'
import axios from 'axios'
import { loadModuleTranslations } from '@/i18n'
import emitter from '@utils/emitter'

// ──────────────────────────────────────
// Helper factories
// ──────────────────────────────────────

/**
 * Mock module object. Omitted options leave the optional-chained getters
 * undefined, matching modules that don't declare dependent translation keys.
 */
const createMockModule = (translationKey, { dependentKeys, merge } = {}) => ({
  getTranslationKey: vi.fn(() => translationKey),
  getDependentTranslationKeys: dependentKeys ? vi.fn(() => dependentKeys) : undefined,
  isMergeDependentTranslationKeys: merge === undefined ? undefined : vi.fn(() => merge),
})

describe('FlotoModule', () => {
  // Track mounted wrappers so we can unmount them to prevent async leakage
  let mountedWrappers = []
  let localeSeq = 0

  beforeEach(() => {
    vi.clearAllMocks()
    // Manually reset emitter mocks (vi.clearAllMocks may not reach nested vi.fn())
    emitter.emit.mockClear()
    emitter.on.mockClear()
    emitter.off.mockClear()
    mockMergeLocaleMessage.mockClear()
    mockCurrentModule.value = null
    delete window.globallyLocaleLoaded
    mockLocale.value = `en-${++localeSeq}`
    // Reset mock implementations to defaults (clearAllMocks only clears call history)
    axios.mockResolvedValue({ data: {} })
    loadModuleTranslations.mockResolvedValue({})
  })

  afterEach(() => {
    // Unmount all wrappers to stop their watchers and async operations from leaking
    mountedWrappers.forEach((w) => {
      try {
        w.unmount()
      } catch (_) {
        /* already unmounted */
      }
    })
    mountedWrappers = []
  })

  const factory = (props = {}, opts = {}) => {
    const wrapper = shallowMount(FlotoModule, {
      props,
      slots: {
        default: '<div class="slot-content">Loaded</div>',
      },
      ...opts,
    })
    mountedWrappers.push(wrapper)
    return wrapper
  }

  // ──────────────────────────────────────
  // Basic rendering
  // ──────────────────────────────────────

  it('renders without errors', async () => {
    const wrapper = factory()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot when localeLoaded is true', async () => {
    const wrapper = factory()
    await flushPromises()
    // currentModule is null so localeLoaded becomes true immediately
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  it('fetches the tenant override file for the current locale on mount', async () => {
    factory()
    await flushPromises()
    expect(axios).toHaveBeenCalledWith(`api/public/override/lang/data/${mockLocale.value}`)
  })

  // ──────────────────────────────────────
  // Slot visibility based on localeLoaded
  // ──────────────────────────────────────

  it('does not render slot before locale is loaded', () => {
    // Set up a module that will cause async loading
    mockCurrentModule.value = createMockModule('test-module')
    // Mock axios to never resolve during this test
    axios.mockReturnValueOnce(new Promise(() => {}))

    const wrapper = factory()
    // Before any promises resolve, slot should not be visible
    expect(wrapper.find('.slot-content').exists()).toBe(false)
  })

  // ──────────────────────────────────────
  // loadLocale when currentModule is null
  // ──────────────────────────────────────

  it('marks localeLoaded=true immediately when currentModule is null', async () => {
    mockCurrentModule.value = null
    const wrapper = factory()
    await flushPromises()

    // Slot should be rendered because localeLoaded is true
    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(loadModuleTranslations).not.toHaveBeenCalled()
  })

  // ──────────────────────────────────────
  // loadLocale with currentModule
  // ──────────────────────────────────────

  it('calls loadModuleTranslations with the module key when currentModule exists', async () => {
    mockCurrentModule.value = createMockModule('ticket')

    factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledWith(['ticket'], mockLocale.value, {
      mainKey: 'ticket',
      merge: undefined,
    })
  })

  it('emits app:globallyLocaleLoaded after successful loadModuleTranslations', async () => {
    mockCurrentModule.value = createMockModule('ticket')

    factory()
    await flushPromises()

    expect(emitter.emit).toHaveBeenCalledWith('app:globallyLocaleLoaded')
    expect(window.globallyLocaleLoaded).toBe(true)
  })

  it('sets localeLoaded=true and renders slot after loadModuleTranslations succeeds', async () => {
    mockCurrentModule.value = createMockModule('asset')

    const wrapper = factory()
    await flushPromises()

    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  // ──────────────────────────────────────
  // Tenant label overrides (customLocale)
  // ──────────────────────────────────────

  it('merges tenant overrides on top of the module translations', async () => {
    mockCurrentModule.value = createMockModule('change')

    const customData = { 'custom-key': 'Custom Value' }
    axios.mockResolvedValue({ data: customData })

    factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalled()
    expect(mockMergeLocaleMessage).toHaveBeenCalledWith(mockLocale.value, customData)
  })

  it('does not merge overrides when the override payload is empty', async () => {
    mockCurrentModule.value = createMockModule('change')

    axios.mockResolvedValue({ data: {} })

    factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalled()
    expect(mockMergeLocaleMessage).not.toHaveBeenCalled()
  })

  it('emits app:globallyLocaleLoaded when overrides exist', async () => {
    mockCurrentModule.value = createMockModule('change')

    axios.mockResolvedValue({ data: { key: 'val' } })

    factory()
    await flushPromises()

    expect(emitter.emit).toHaveBeenCalledWith('app:globallyLocaleLoaded')
  })

  // ──────────────────────────────────────
  // Dependent translation keys
  // ──────────────────────────────────────

  it('sends main and dependent keys in a single loadModuleTranslations call', async () => {
    mockCurrentModule.value = createMockModule('ticket', { dependentKeys: ['common', 'user'] })

    factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledWith(
      ['ticket', 'common', 'user'],
      mockLocale.value,
      { mainKey: 'ticket', merge: undefined }
    )
  })

  it('forwards merge:true when the module opts into merging dependent keys', async () => {
    mockCurrentModule.value = createMockModule('service-catalog', {
      dependentKeys: ['advance-workflow-module'],
      merge: true,
    })

    factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledWith(
      ['service-catalog', 'advance-workflow-module'],
      mockLocale.value,
      { mainKey: 'service-catalog', merge: true }
    )
  })

  // ──────────────────────────────────────
  // Error handling
  // ──────────────────────────────────────

  it('still marks localeLoaded=true when loadModuleTranslations rejects', async () => {
    mockCurrentModule.value = createMockModule('broken')

    loadModuleTranslations.mockRejectedValue(new Error('Network error'))

    const wrapper = factory()
    await flushPromises()

    // Despite error, slot should still render (localeLoaded = true in catch)
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  it('does not merge overrides when loadModuleTranslations rejects', async () => {
    mockCurrentModule.value = createMockModule('broken')

    axios.mockResolvedValue({ data: { key: 'val' } })
    loadModuleTranslations.mockRejectedValue(new Error('Network error'))

    const wrapper = factory()
    await flushPromises()

    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(mockMergeLocaleMessage).not.toHaveBeenCalled()
  })

  it('still loads module translations when the override fetch fails', async () => {
    mockCurrentModule.value = createMockModule('ticket')

    axios.mockRejectedValue(new Error('Custom locale fetch failed'))

    const wrapper = factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledWith(['ticket'], mockLocale.value, {
      mainKey: 'ticket',
      merge: undefined,
    })
    expect(mockMergeLocaleMessage).not.toHaveBeenCalled()
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  // ──────────────────────────────────────
  // Module-scope caching across mounts
  // ──────────────────────────────────────

  it('does not refetch translations or overrides for an already-loaded module+locale', async () => {
    mockCurrentModule.value = createMockModule('dedup')

    factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledTimes(1)
    expect(axios).toHaveBeenCalledTimes(1)

    const wrapper = factory()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledTimes(1)
    expect(axios).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  // ──────────────────────────────────────
  // Watch on currentModule
  // ──────────────────────────────────────

  it('reloads translations when currentModule changes', async () => {
    // Start with no module
    mockCurrentModule.value = null
    const wrapper = factory()
    await flushPromises()

    // Slot should be visible (null module => immediate localeLoaded=true)
    expect(wrapper.find('.slot-content').exists()).toBe(true)

    mockCurrentModule.value = createMockModule('incident')

    await nextTick()
    await flushPromises()

    expect(loadModuleTranslations).toHaveBeenCalledWith(['incident'], mockLocale.value, {
      mainKey: 'incident',
      merge: undefined,
    })
    // Slot should still be rendered after loading completes
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  it('does not reload when watcher fires with same module reference', async () => {
    const mockModule = createMockModule('ticket')
    mockCurrentModule.value = mockModule

    factory()
    await flushPromises()

    // Record call count after initial load
    const initialCallCount = loadModuleTranslations.mock.calls.length

    // Trigger watcher with same value (newModule === oldModule)
    // The watcher condition checks newModule !== oldModule
    mockCurrentModule.value = mockModule
    await nextTick()
    await flushPromises()

    // No additional calls should have been made
    expect(loadModuleTranslations.mock.calls.length).toBe(initialCallCount)
  })

  // ──────────────────────────────────────
  // emitter.emit verification
  // ──────────────────────────────────────

  it('does not emit app:globallyLocaleLoaded when currentModule is null', async () => {
    mockCurrentModule.value = null

    factory()
    await flushPromises()

    // With null module, loadLocale returns immediately without emitting
    expect(emitter.emit).not.toHaveBeenCalledWith('app:globallyLocaleLoaded')
  })
})

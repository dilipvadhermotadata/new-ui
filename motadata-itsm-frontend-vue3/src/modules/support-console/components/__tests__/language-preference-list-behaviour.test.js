import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({
  api: { langs: null, prefs: null, update: null, refresh: null },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../api/language-preference-api', () => ({
  getSupportedLanguagesApi: (...a) => api.langs(...a),
}))
vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => api.prefs(...a),
  updateTenantPrefrencesApi: (...a) => api.update(...a),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthMethods: () => ({ refreshUser: (...a) => api.refresh(...a) }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { emitModel } from '@tests/helpers/emit-model'
import { slotStub } from '@tests/helpers/slot-stub'
import LanguagePreferenceList from '../language-preference-list.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

async function mountIt() {
  const w = mountWithPlugins(LanguagePreferenceList, {
    global: {
      stubs: {
        FlotoForm: slotStub('FlotoForm', { slotProps: { submit: { submit: () => {} } } }),
      },
    },
  })
  wrappers.push(w)
  await flushPromises()
  return w
}
const state = (w) => w.vm.$.setupState

describe('LanguagePreferenceList behaviour', () => {
  beforeEach(() => {
    api.langs = vi.fn().mockResolvedValue({
      items: [
        { key: 'en-US', text: 'English' },
        { key: 'fr-FR', text: 'French' },
      ],
    })
    api.prefs = vi
      .fn()
      .mockResolvedValue({ enabledLanguages: ['en-US'], defaultFontFamily: 'Inter' })
    api.update = vi.fn()
    api.refresh = vi.fn()
  })

  it('loads supported languages and tenant preferences, disabling English in the list', async () => {
    const w = await mountIt()
    expect(state(w).enabledLanguages).toEqual(['en-US'])
    expect(state(w).defaultFontFamily).toBe('Inter')
    expect(state(w).languageOptions).toEqual([
      { key: 'en-US', text: 'English', disabled: true },
      { key: 'fr-FR', text: 'French', disabled: false },
    ])
  })

  it('falls back to English only and the default font when the tenant has no preferences', async () => {
    api.prefs.mockResolvedValue({})
    const w = await mountIt()
    expect(state(w).enabledLanguages).toEqual(['en-US'])
    expect(state(w).defaultFontFamily).toBeTruthy()
  })

  it('always keeps English selected when the user removes it', async () => {
    const w = await mountIt()
    await emitModel(w, 'FlotoDropdownPicker', ['fr-FR'])
    expect(state(w).enabledLanguages).toEqual(['en-US', 'fr-FR'])
  })

  it('saves the picked languages and font, then refreshes the user', async () => {
    api.update.mockResolvedValue({
      enabledLanguages: ['en-US', 'fr-FR'],
      defaultFontFamily: 'Roboto',
    })
    const w = await mountIt()
    await emitModel(w, 'FlotoDropdownPicker', ['en-US', 'fr-FR'])
    await emitModel(w, 'FlotoFontFamilySelector', 'Roboto')
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(state(w).loading).toBe(true)
    await flushPromises()
    expect(api.update).toHaveBeenCalledWith(
      { enabledLanguages: ['en-US', 'fr-FR'], defaultFontFamily: 'Roboto' },
      'language_preference'
    )
    expect(state(w).enabledLanguages).toEqual(['en-US', 'fr-FR'])
    expect(state(w).defaultFontFamily).toBe('Roboto')
    expect(api.refresh).toHaveBeenCalledTimes(1)
    expect(state(w).loading).toBe(false)
  })

  it('keeps what was saved when the response omits the fields', async () => {
    api.update.mockResolvedValue({})
    const w = await mountIt()
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(state(w).enabledLanguages).toEqual(['en-US'])
    expect(state(w).defaultFontFamily).toBe('Inter')
  })

  it('renders the Update button in the submit slot', async () => {
    const w = await mountIt()
    expect(w.find('#update-btn').text()).toBe('update')
  })
})

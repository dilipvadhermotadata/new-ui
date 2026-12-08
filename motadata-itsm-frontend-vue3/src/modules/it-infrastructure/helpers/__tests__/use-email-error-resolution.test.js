import { describe, it, expect, vi, beforeEach } from 'vitest'

// Controllable i18n + module-store stubs.
const __t = vi.fn((key) => `text:${key}`)
const localeRef = { value: 'en' }
const getLocaleMessage = vi.fn(() => ({}))
const getTranslationKey = vi.fn(() => 'it-infrastructure-module')

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ __t, locale: localeRef, getLocaleMessage }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ currentModule: { getTranslationKey } }),
}))

import {
  useEmailErrorResolution,
  EMAIL_HOW_TO_SOLVE_URL,
} from '../use-email-error-resolution'

// Stub the module's translation JSON for the current locale.
const setModuleMessages = (moduleMessages) => {
  getLocaleMessage.mockReturnValue({ 'it-infrastructure-module': moduleMessages })
}

describe('useEmailErrorResolution', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    __t.mockImplementation((key) => `text:${key}`)
    localeRef.value = 'en'
    getLocaleMessage.mockReturnValue({})
    getTranslationKey.mockReturnValue('it-infrastructure-module')
  })

  it('exposes the static how-to-solve URL', () => {
    const { EMAIL_HOW_TO_SOLVE_URL: url } = useEmailErrorResolution()
    expect(url).toBe(EMAIL_HOW_TO_SOLVE_URL)
    expect(EMAIL_HOW_TO_SOLVE_URL).toContain('docs.motadata.com')
  })

  it('always returns the how-to-solve URL, even for an empty code', () => {
    const { getErrorResolution } = useEmailErrorResolution()
    expect(getErrorResolution('').howToSolveUrl).toBe(EMAIL_HOW_TO_SOLVE_URL)
  })

  it('returns empty bullet lists when no error code is provided', () => {
    const { getErrorResolution } = useEmailErrorResolution()
    const result = getErrorResolution('')
    expect(result.whyBullets).toEqual([])
    expect(result.howToFixBullets).toEqual([])
    // No JSON lookup attempted for an empty code.
    expect(getLocaleMessage).not.toHaveBeenCalled()
  })

  it('maps why and resolution items from the module JSON, ordered by index', () => {
    setModuleMessages({
      // Intentionally out of order to prove sorting by numeric suffix.
      'auth-001_why_item_2': 'why two',
      'auth-001_why_item_1': 'why one',
      'auth-001_why_item_3': 'why three',
      'auth-001_resolution_item_1': 'fix one',
      'auth-001_resolution_item_2': 'fix two',
      unrelated_key: 'ignored',
    })
    const { getErrorResolution } = useEmailErrorResolution()
    const result = getErrorResolution('auth-001')
    expect(result.whyBullets).toEqual([
      'text:auth-001_why_item_1',
      'text:auth-001_why_item_2',
      'text:auth-001_why_item_3',
    ])
    expect(result.howToFixBullets).toEqual([
      'text:auth-001_resolution_item_1',
      'text:auth-001_resolution_item_2',
    ])
  })

  it('lower-cases the error code before matching keys', () => {
    setModuleMessages({ 'auth-001_why_item_1': 'why one' })
    const { getErrorResolution } = useEmailErrorResolution()
    expect(getErrorResolution('AUTH-001').whyBullets).toEqual(['text:auth-001_why_item_1'])
  })

  it('accepts a numeric error code', () => {
    setModuleMessages({ '535_resolution_item_1': 'fix' })
    const { getErrorResolution } = useEmailErrorResolution()
    expect(getErrorResolution(535).howToFixBullets).toEqual(['text:535_resolution_item_1'])
  })

  it('returns empty lists when the code has no matching keys', () => {
    setModuleMessages({ 'other-code_why_item_1': 'nope' })
    const { getErrorResolution } = useEmailErrorResolution()
    const result = getErrorResolution('auth-001')
    expect(result.whyBullets).toEqual([])
    expect(result.howToFixBullets).toEqual([])
  })

  it('ignores keys with a non-numeric suffix', () => {
    setModuleMessages({
      'auth-001_why_item_1': 'real',
      'auth-001_why_item_x': 'bogus',
      'auth-001_why_item_': 'bogus',
    })
    const { getErrorResolution } = useEmailErrorResolution()
    expect(getErrorResolution('auth-001').whyBullets).toEqual(['text:auth-001_why_item_1'])
  })

  it('returns empty lists when no current module is set', () => {
    getTranslationKey.mockReturnValue('')
    setModuleMessages({ 'auth-001_why_item_1': 'why one' })
    const { getErrorResolution } = useEmailErrorResolution()
    const result = getErrorResolution('auth-001')
    expect(result.whyBullets).toEqual([])
    expect(result.howToFixBullets).toEqual([])
  })
})

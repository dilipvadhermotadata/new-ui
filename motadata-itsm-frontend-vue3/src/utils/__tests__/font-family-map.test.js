import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  DEFAULT_FONT_FAMILY,
  FONT_FAMILY_MAP,
  getFontFamilyOptions,
  getFontFamilyStack,
  applyFontFamily,
} from '../font-family-map'

const INTER_STACK = "'Inter', sans-serif"

describe('font-family-map', () => {
  describe('getFontFamilyStack fallback', () => {
    it.each([undefined, null, '', 'unknown-font'])('falls back to Inter for %j', (key) => {
      expect(getFontFamilyStack(key)).toBe(INTER_STACK)
    })

    it('never throws for a missing key', () => {
      expect(() => getFontFamilyStack('nope')).not.toThrow()
    })
  })

  describe('known keys', () => {
    it('resolves inter to its own stack', () => {
      expect(getFontFamilyStack('inter')).toBe("'Inter', sans-serif")
    })

    it('arial stack names the bundled metric clone Arimo', () => {
      expect(getFontFamilyStack('arial')).toContain('Arimo')
    })

    it('droid-sans resolves to its successor Noto Sans', () => {
      expect(getFontFamilyStack('droid-sans')).toContain('Noto Sans')
    })

    it('source-sans-pro keeps the customer-requested CSS name', () => {
      expect(getFontFamilyStack('source-sans-pro')).toBe("'Source Sans Pro', sans-serif")
    })
  })

  describe('registry', () => {
    it('has the zero-config default key', () => {
      expect(DEFAULT_FONT_FAMILY).toBe('inter')
    })

    it('has 19 entries', () => {
      expect(Object.keys(FONT_FAMILY_MAP)).toHaveLength(19)
    })

    it('every entry has non-empty text and stack', () => {
      Object.values(FONT_FAMILY_MAP).forEach((entry) => {
        expect(entry.text).toBeTruthy()
        expect(entry.stack).toBeTruthy()
      })
    })
  })

  describe('getFontFamilyOptions', () => {
    it('mirrors the registry', () => {
      const options = getFontFamilyOptions()
      expect(options).toHaveLength(19)
      expect(options.map((o) => o.key)).toEqual(Object.keys(FONT_FAMILY_MAP))
      options.forEach((o) => {
        expect(o.text).toBe(FONT_FAMILY_MAP[o.key].text)
        expect(o.stack).toBe(FONT_FAMILY_MAP[o.key].stack)
      })
    })
  })

  describe('applyFontFamily', () => {
    let setProperty
    beforeEach(() => {
      setProperty = vi.spyOn(document.documentElement.style, 'setProperty')
    })

    it('writes the resolved stack for a known key', () => {
      applyFontFamily('lato')
      expect(setProperty).toHaveBeenCalledWith('--app-font-family', 'Lato, sans-serif')
    })

    it('writes the Inter stack on the fallback path', () => {
      applyFontFamily(undefined)
      expect(setProperty).toHaveBeenCalledWith('--app-font-family', INTER_STACK)
    })
  })
})

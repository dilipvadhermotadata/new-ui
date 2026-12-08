import { describe, it, expect, afterEach, vi } from 'vitest'
import {
  colors,
  getRandomColor,
  hexToRgbA,
  getTagStyleFromColor,
  getColorFadeValue,
  resolveCssVar,
  getContrastColor,
  getContrastRatio,
  DEFAULT_COLOR,
} from '@utils/color'

describe('color utilities', () => {
  describe('colors', () => {
    it('exports a colors object', () => {
      expect(colors).toBeDefined()
      expect(typeof colors).toBe('object')
    })

    it('has primary color', () => {
      expect(colors.primary).toBe('var(--chart-vivid-teal)')
    })

    it('has success color', () => {
      expect(colors.success).toBe('var(--secondary-green)')
    })

    it('has error color', () => {
      expect(colors.error).toBe('var(--secondary-red)')
    })

    it('has warning color', () => {
      expect(colors.warning).toBe('var(--secondary-orange)')
    })

    it('has all expected color keys', () => {
      const expectedKeys = [
        'primary',
        'success',
        'error',
        'warning',
        'orange',
        'golden',
        'default',
        'purple',
      ]
      expectedKeys.forEach((key) => {
        expect(colors).toHaveProperty(key)
      })
    })
  })

  describe('getRandomColor', () => {
    it('returns an rgba string', () => {
      const color = getRandomColor()
      expect(color).toMatch(/^rgba\(\d+, \d+, \d+, 0\.6\)$/)
    })

    it('has 0.6 alpha value', () => {
      const color = getRandomColor()
      expect(color).toContain('0.6)')
    })

    it('generates different colors on multiple calls', () => {
      const colors = new Set(Array.from({ length: 20 }, () => getRandomColor()))
      // With random generation, very unlikely to get all identical
      expect(colors.size).toBeGreaterThan(1)
    })
  })

  describe('hexToRgbA', () => {
    it('converts 6-digit hex to rgba', () => {
      const result = hexToRgbA('#ff0000', 1)
      expect(result).toBe('rgba(255,0,0, 1)')
    })

    it('converts 3-digit hex to rgba', () => {
      const result = hexToRgbA('#f00', 0.5)
      expect(result).toBe('rgba(255,0,0, 0.5)')
    })

    it('converts black hex', () => {
      const result = hexToRgbA('#000000', 1)
      expect(result).toBe('rgba(0,0,0, 1)')
    })

    it('converts white hex', () => {
      const result = hexToRgbA('#ffffff', 0.8)
      expect(result).toBe('rgba(255,255,255, 0.8)')
    })

    it('converts mixed color hex', () => {
      const result = hexToRgbA('#3d8bd0', 1)
      expect(result).toMatch(/^rgba\(\d+,\d+,\d+, 1\)$/)
    })

    it('throws error for invalid hex', () => {
      expect(() => hexToRgbA('invalid', 1)).toThrow('Bad Hex')
    })

    it('throws error for hex without hash', () => {
      expect(() => hexToRgbA('ff0000', 1)).toThrow('Bad Hex')
    })
  })

  describe('getTagStyleFromColor', () => {
    it('returns fallback style when TinyColor is not loaded', () => {
      // TinyColor is lazy-loaded, won't be available in test
      const result = getTagStyleFromColor(null, 'light_theme')
      expect(result).toEqual({
        backgroundColor: 'var(--dropdown-trigger-icon-bg)',
        color: 'var(--white-regular)',
      })
    })

    it('returns fallback style when no color provided', () => {
      const result = getTagStyleFromColor('', 'light_theme')
      expect(result).toEqual({
        backgroundColor: 'var(--dropdown-trigger-icon-bg)',
        color: 'var(--white-regular)',
      })
    })

    it('returns fallback style when undefined color provided', () => {
      const result = getTagStyleFromColor(undefined, 'dark_theme')
      expect(result).toEqual({
        backgroundColor: 'var(--dropdown-trigger-icon-bg)',
        color: 'var(--white-regular)',
      })
    })
  })

  describe('getColorFadeValue', () => {
    it('returns a result for valid color (TinyColor may or may not be loaded)', () => {
      const result = getColorFadeValue('#ff0000', 0.5)
      // If TinyColor is loaded, it returns a color object; otherwise the string
      expect(result).toBeDefined()
    })

    it('returns null/falsy when color is null', () => {
      const result = getColorFadeValue(null, 0.5)
      expect(result).toBeFalsy()
    })

    it('returns undefined when color is undefined', () => {
      const result = getColorFadeValue(undefined, 0.5)
      expect(result).toBeFalsy()
    })

    it('returns empty string when color is empty string', () => {
      const result = getColorFadeValue('', 0.5)
      expect(result).toBeFalsy()
    })
  })

  describe('colors object', () => {
    it('has all neutral variants', () => {
      expect(colors['neutral-light']).toBe('var(--neutral-light)')
      expect(colors['neutral-lighter']).toBe('var(--neutral-lighter)')
      expect(colors['neutral-lightest']).toBe('var(--neutral-lightest)')
      expect(colors['neutral-regular']).toBe('var(--neutral-regular)')
    })

    it('has success-partial color', () => {
      expect(colors['success-partial']).toBe('var(--chart-lime-green)')
    })

    it('has golden color', () => {
      expect(colors.golden).toBe('var(--secondary-yellow)')
    })

    it('has brown color', () => {
      expect(colors.brown).toBe('var(--brown-bg)')
    })

    it('has red color', () => {
      expect(colors.red).toBe('var(--secondary-red)')
    })

    it('has primary-alt color', () => {
      expect(colors['primary-alt']).toBe('var(--primary-alt)')
    })

    it('has warning-light and yellow as same value', () => {
      expect(colors['warning-light']).toBe(colors.yellow)
    })

    it('has orange same as warning', () => {
      expect(colors.orange).toBe(colors.warning)
    })
  })

  describe('hexToRgbA edge cases', () => {
    it('handles alpha of 0', () => {
      const result = hexToRgbA('#ff0000', 0)
      expect(result).toBe('rgba(255,0,0, 0)')
    })

    it('handles case-insensitive hex', () => {
      const upper = hexToRgbA('#FF0000', 1)
      const lower = hexToRgbA('#ff0000', 1)
      expect(upper).toBe(lower)
    })

    it('handles 3-digit hex for non-red color', () => {
      const result = hexToRgbA('#0f0', 1)
      expect(result).toBe('rgba(0,255,0, 1)')
    })
  })

  describe('getRandomColor additional checks', () => {
    it('rgba values are within 0-255 range', () => {
      for (let i = 0; i < 50; i++) {
        const color = getRandomColor()
        const match = color.match(/rgba\((\d+), (\d+), (\d+), 0\.6\)/)
        expect(match).not.toBeNull()
        const [, r, g, b] = match
        expect(Number(r)).toBeGreaterThanOrEqual(0)
        expect(Number(r)).toBeLessThanOrEqual(255)
        expect(Number(g)).toBeGreaterThanOrEqual(0)
        expect(Number(g)).toBeLessThanOrEqual(255)
        expect(Number(b)).toBeGreaterThanOrEqual(0)
        expect(Number(b)).toBeLessThanOrEqual(255)
      }
    })
  })

  // The theme sits on `body[data-theme]`, so resolving against :root alone
  // hands every chart its light-theme colours while the app is in dark mode.
  describe('resolveCssVar', () => {
    afterEach(() => document.body.removeAttribute('style'))

    it('returns non-var values untouched', () => {
      expect(resolveCssVar('#fff')).toBe('#fff')
      expect(resolveCssVar(undefined)).toBe(undefined)
    })

    it('reads the token from the body scope', () => {
      document.body.style.setProperty('--border-color', '#1d2a3e')
      expect(resolveCssVar('var(--border-color)')).toBe('#1d2a3e')
    })

    it('falls back to the declared fallback when the token is unset', () => {
      expect(resolveCssVar('var(--not-a-token, #abc)')).toBe('#abc')
    })
  })

  describe('with TinyColor loaded', () => {
    const tinycolorReady = () =>
      vi.waitFor(() => {
        expect(getTagStyleFromColor('#ffffff', 'x').borderColor).toBe('transparent')
      })

    it('dims a dark colour onto a light chip in the dark theme', async () => {
      await tinycolorReady()
      expect(getTagStyleFromColor('#000000', 'dark_theme')).toEqual({
        backgroundColor: 'rgba(255, 255, 255, 0.65)',
        color: '#000000',
        borderColor: 'transparent',
      })
    })

    it('darkens the chip for a very light colour in the light theme', async () => {
      await tinycolorReady()
      expect(getTagStyleFromColor('#ffffff', 'light_theme')).toEqual({
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        color: '#ffffff',
        borderColor: 'transparent',
      })
    })

    it('uses a 20% tint of the colour otherwise', async () => {
      await tinycolorReady()
      expect(getTagStyleFromColor('#ff0000', 'light_theme')).toEqual({
        backgroundColor: 'rgba(255, 0, 0, 0.2)',
        color: '#ff0000',
        borderColor: 'transparent',
      })
      expect(getTagStyleFromColor('#ff0000', 'dark_theme').backgroundColor).toBe(
        'rgba(255, 0, 0, 0.2)'
      )
    })

    it('getColorFadeValue applies the requested alpha', async () => {
      await tinycolorReady()
      expect(getColorFadeValue('#ff0000', 0.5).toRgbString()).toBe('rgba(255, 0, 0, 0.5)')
    })
  })

  describe('getContrastColor', () => {
    it('uses light text on dark and saturated backgrounds', () => {
      expect(getContrastColor('#000000')).toBe('#ffffff')
      expect(getContrastColor('#2563eb')).toBe('#ffffff')
    })

    it('uses dark text on light backgrounds, including 3-digit hex', () => {
      expect(getContrastColor('#ffffff')).toBe('#1d2a3e')
      expect(getContrastColor('#fff')).toBe('#1d2a3e')
      expect(getContrastColor('ffff99')).toBe('#1d2a3e')
    })

    it('parses rgb strings', () => {
      expect(getContrastColor('rgb(255, 255, 255)')).toBe('#1d2a3e')
      expect(getContrastColor('rgba(0, 0, 0, 0.5)')).toBe('#ffffff')
    })

    it('honours custom text colours and falls back to light text when unparseable', () => {
      expect(getContrastColor('#ffffff', 'L', 'D')).toBe('D')
      expect(getContrastColor('#000000', 'L', 'D')).toBe('L')
      expect(getContrastColor('not-a-color', 'L', 'D')).toBe('L')
      expect(getContrastColor(undefined, 'L', 'D')).toBe('L')
    })
  })

  describe('getContrastRatio', () => {
    it('is 21 for black on white in either order', () => {
      expect(getContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
      expect(getContrastRatio('#ffffff', '#000')).toBeCloseTo(21, 5)
    })

    it('is 1 for identical colours', () => {
      expect(getContrastRatio('#336699', '#336699')).toBeCloseTo(1, 5)
    })

    it('returns 1 when either colour is unparseable', () => {
      expect(getContrastRatio('nope', '#ffffff')).toBe(1)
      expect(getContrastRatio('#ffffff', 'nope')).toBe(1)
    })
  })

  describe('DEFAULT_COLOR', () => {
    it('describes the unset colour tokens', () => {
      expect(DEFAULT_COLOR).toEqual({
        token: '--neutral-lightest',
        bg: 'var(--neutral-lightest)',
        ink: 'var(--page-text-color)',
      })
    })
  })
})

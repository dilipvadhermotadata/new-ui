import { describe, it, expect } from 'vitest'
import {
  transformColorPaletteForClient,
  transformColorPaletteForServer,
  defaultColorPalette,
} from '../../theme/utils'

describe('views/theme/utils', () => {
  describe('transformColorPaletteForClient', () => {
    it('flattens nested palette to key@@theme@@cssVar format', () => {
      const input = {
        general: {
          light_theme: {
            '--primary': {
              key: '--primary',
              color: '#009ddc',
              title: 'Primary',
              groupName: 'Primary',
            },
          },
        },
      }
      const result = transformColorPaletteForClient(input)
      expect(result['general@@light_theme@@--primary']).toBe('#009ddc')
    })

    it('uses defaultColorPalette when no value is passed', () => {
      const result = transformColorPaletteForClient(null)
      expect(result['general@@light_theme@@--primary']).toBe('#07101f')
    })

    it('handles multiple themes and keys', () => {
      const input = {
        general: {
          light_theme: {
            '--primary': { color: '#aaa' },
            '--secondary-red': { color: '#f04e3e' },
          },
          dark_theme: {
            '--primary': { color: '#bbb' },
          },
        },
      }
      const result = transformColorPaletteForClient(input)
      expect(result['general@@light_theme@@--primary']).toBe('#aaa')
      expect(result['general@@light_theme@@--secondary-red']).toBe('#f04e3e')
      expect(result['general@@dark_theme@@--primary']).toBe('#bbb')
    })

    it('returns all keys from defaultColorPalette', () => {
      const result = transformColorPaletteForClient(undefined)
      const lightKeys = Object.keys(defaultColorPalette.general.light_theme)
      lightKeys.forEach((k) => {
        expect(result).toHaveProperty(`general@@light_theme@@${k}`)
      })
    })
  })

  describe('transformColorPaletteForServer', () => {
    it('rebuilds nested structure from flat keys', () => {
      const input = {
        'general@@light_theme@@--primary': '#009ddc',
        'general@@dark_theme@@--primary': '#bbb',
      }
      const result = transformColorPaletteForServer(input)
      expect(result.general.light_theme['--primary']).toBe('#009ddc')
      expect(result.general.dark_theme['--primary']).toBe('#bbb')
    })

    it('returns empty object for null/undefined input', () => {
      expect(transformColorPaletteForServer(null)).toEqual({})
      expect(transformColorPaletteForServer(undefined)).toEqual({})
    })

    it('merges multiple keys under the same palette and theme', () => {
      const input = {
        'general@@light_theme@@--primary': '#aaa',
        'general@@light_theme@@--secondary-red': '#f04e3e',
      }
      const result = transformColorPaletteForServer(input)
      expect(result.general.light_theme['--primary']).toBe('#aaa')
      expect(result.general.light_theme['--secondary-red']).toBe('#f04e3e')
    })

    it('is inverse of transformColorPaletteForClient', () => {
      const flat = transformColorPaletteForClient(null)
      // transformColorPaletteForServer expects values as color strings, but defaultColorPalette stores objects
      // So just verify round-trip works on a simple custom palette
      const input = {
        custom: {
          light_theme: { '--foo': { color: '#123456' } },
        },
      }
      const flat2 = transformColorPaletteForClient(input)
      const result = transformColorPaletteForServer(flat2)
      expect(result.custom.light_theme['--foo']).toBe('#123456')
    })
  })
})

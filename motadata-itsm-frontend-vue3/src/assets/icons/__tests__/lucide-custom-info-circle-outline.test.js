import { describe, it, expect } from 'vitest'
import { icons } from '../lucide-custom'

const infoCircleOutline = icons['info-circle-outline']

describe('info-circle-outline custom icon', () => {
  it('is registered under a name distinct from the FontAwesome info-circle', () => {
    expect(infoCircleOutline).toBeDefined()
    expect(icons['info-circle']).not.toBe(infoCircleOutline)
  })

  it('is a filled spec, since the glyph is a solid shape not a Lucide stroke', () => {
    expect(infoCircleOutline.filled).toBe(true)
  })

  describe('icon payload', () => {
    const { viewBox, d: path } = infoCircleOutline

    it('declares a square 24x24 viewBox matching the source SVG', () => {
      expect(viewBox).toBe('0 0 24 24')
    })

    it('is a fill path, since the spec renders fill not stroke', () => {
      expect(typeof path).toBe('string')
      expect(path).not.toContain('stroke')
    })

    it('draws four subpaths — ring outer, ring inner, stem, dot', () => {
      expect(path.match(/Z/g)).toHaveLength(4)
    })

    it('punches the ring hole with opposite arc sweeps', () => {
      // outer r=11 clockwise, inner r=9 counter-clockwise
      expect(path).toContain('A11 11 0 1 1')
      expect(path).toContain('A9 9 0 1 0')
    })

    it('keeps every coordinate inside the 24x24 box', () => {
      const nums = path.match(/-?\d+(\.\d+)?/g).map(Number)
      expect(Math.min(...nums)).toBeGreaterThanOrEqual(0)
      expect(Math.max(...nums)).toBeLessThanOrEqual(24)
    })
  })
})

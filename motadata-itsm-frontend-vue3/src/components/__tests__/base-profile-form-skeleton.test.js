import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import ProfileFormSkeleton from '../_base-profile-form-skeleton.vue'

const factory = (props = {}) => mount(ProfileFormSkeleton, { props })

// Only the field-row label bones carry an inline width -- that is what the width
// helpers drive. The static textarea label shares the same classes but has no
// inline style, so it is filtered out here.
const labelWidths = (w) =>
  w
    .findAll('.skeleton-bone.h-3.rounded.mb-2')
    .map((el) => (el.attributes('style') || '').replace(/\s/g, ''))
    .filter((s) => s.includes('width:'))

describe('FlotoProfileFormSkeleton', () => {
  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named FlotoProfileFormSkeleton', () => {
      expect(ProfileFormSkeleton.name).toBe('FlotoProfileFormSkeleton')
    })

    it('renders skeleton bones', () => {
      expect(factory().findAll('.skeleton-bone').length).toBeGreaterThan(0)
    })

    it('renders the header, divider and body scaffolding', () => {
      const html = factory().html()
      expect(html).toContain('border-b')
      expect(factory().findAll('.flex-1.min-h-0').length).toBe(1)
    })

    it('renders the eight editor toolbar bones', () => {
      expect(factory().findAll('.skeleton-bone.w-5.h-5.rounded').length).toBe(8)
    })
  })

  describe('row counts', () => {
    it('renders two full-width fields, four two-column rows and two bottom rows by default', () => {
      // 2 full-width + (4 + 2) rows x 2 columns = 14 labelled fields
      expect(labelWidths(factory())).toHaveLength(14)
    })

    it('honours an explicit fullWidthCount', () => {
      expect(labelWidths(factory({ fullWidthCount: 5 }))).toHaveLength(5 + 8 + 4)
    })

    it('honours an explicit twoColRows', () => {
      expect(labelWidths(factory({ twoColRows: 1 }))).toHaveLength(2 + 2 + 4)
    })

    it('honours an explicit bottomRows', () => {
      expect(labelWidths(factory({ bottomRows: 0 }))).toHaveLength(2 + 8 + 0)
    })

    it('renders no field rows at all when every count is zero', () => {
      const wrapper = factory({ fullWidthCount: 0, twoColRows: 0, bottomRows: 0 })
      expect(labelWidths(wrapper)).toHaveLength(0)
      // the avatar, header and editor bones survive
      expect(wrapper.findAll('.skeleton-bone').length).toBeGreaterThan(0)
    })
  })

  describe('label widths', () => {
    it('cycles the full-width label widths through their three values', () => {
      const widths = labelWidths(factory({ fullWidthCount: 4, twoColRows: 0, bottomRows: 0 }))
      expect(widths).toEqual(['width:44px;', 'width:28px;', 'width:60px;', 'width:44px;'])
    })

    it('lays out the four two-column rows with their paired widths', () => {
      const widths = labelWidths(factory({ fullWidthCount: 0, bottomRows: 0 }))
      expect(widths).toEqual([
        'width:44px;',
        'width:80px;',
        'width:80px;',
        'width:40px;',
        'width:60px;',
        'width:64px;',
        'width:120px;',
        'width:56px;',
      ])
    })

    it('wraps the two-column widths when more rows are asked for than defined', () => {
      const widths = labelWidths(factory({ fullWidthCount: 0, twoColRows: 5, bottomRows: 0 }))
      expect(widths).toHaveLength(10)
      expect(widths.slice(8)).toEqual(['width:44px;', 'width:80px;'])
    })

    it('lays out the two bottom rows with their paired widths', () => {
      const widths = labelWidths(factory({ fullWidthCount: 0, twoColRows: 0 }))
      expect(widths).toEqual(['width:72px;', 'width:52px;', 'width:160px;', 'width:92px;'])
    })

    it('wraps the bottom-row widths when more rows are asked for than defined', () => {
      const widths = labelWidths(factory({ fullWidthCount: 0, twoColRows: 0, bottomRows: 3 }))
      expect(widths).toHaveLength(6)
      expect(widths.slice(4)).toEqual(['width:72px;', 'width:52px;'])
    })

    it('gives every label bone a width so none collapses', () => {
      labelWidths(factory()).forEach((style) => expect(style).toMatch(/^width:\d+px;$/))
    })
  })

  describe('avatar block', () => {
    it('renders a fixed-size avatar bone', () => {
      const avatar = factory()
        .findAll('.skeleton-bone')
        .find((el) => (el.attributes('style') || '').includes('120px'))
      expect(avatar).toBeDefined()
    })

    it('renders the tall editor bone', () => {
      const editor = factory()
        .findAll('.skeleton-bone')
        .find((el) => (el.attributes('style') || '').includes('140px'))
      expect(editor).toBeDefined()
    })
  })
})

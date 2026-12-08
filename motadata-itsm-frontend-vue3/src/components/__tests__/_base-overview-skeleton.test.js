import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import OverviewSkeleton from '@/components/_base-overview-skeleton.vue'

const sectionEls = (w) => w.findAll('.grid').filter((e) => e.element.parentElement === w.element)

describe('FlotoOverviewSkeleton', () => {
  it('renders the default card + fields sections', () => {
    const w = mount(OverviewSkeleton)
    const grids = sectionEls(w)
    expect(grids).toHaveLength(2)
    expect(grids[0].element.children).toHaveLength(3)
    expect(grids[1].element.children).toHaveLength(1)
  })

  it('fields sections render the given field count, defaulting to 8', () => {
    const w = mount(OverviewSkeleton, {
      props: {
        sections: [
          { kind: 'fields', count: 1, fields: 3 },
          { kind: 'fields', count: 1 },
        ],
      },
    })
    const grids = sectionEls(w)
    expect(grids[0].findAll('.mb-2[class*="w-[45%]"]')).toHaveLength(3)
    expect(grids[1].findAll('.mb-2[class*="w-[45%]"]')).toHaveLength(8)
  })

  it('stat tiles render one tile per count', () => {
    const w = mount(OverviewSkeleton, { props: { sections: [{ kind: 'stat', count: 4 }] } })
    expect(sectionEls(w)[0].element.children).toHaveLength(4)
    expect(w.findAll('.h-6.w-\\[30\\%\\]')).toHaveLength(4)
  })

  it('uses a single column for count 1 and wraps otherwise by kind', () => {
    const w = mount(OverviewSkeleton, {
      props: {
        sections: [
          { kind: 'card', count: 1 },
          { kind: 'stat', count: 5 },
          { kind: 'card', count: 5, columns: 2 },
        ],
      },
    })
    const [a, b, c] = sectionEls(w).map((e) => e.attributes('style'))
    expect(a).toContain('minmax(0, 1fr)')
    expect(b).toContain('minmax(max(220px, calc((100% - 2rem) / 3)), 1fr)')
    expect(c).toContain('minmax(max(300px, calc((100% - 1rem) / 2)), 1fr)')
  })

  it('renders every section kind with its own markup', () => {
    const kinds = ['text', 'fields', 'preview', 'deployment', 'card']
    kinds.forEach((kind) => {
      const w = mount(OverviewSkeleton, { props: { sections: [{ kind, count: 2, rows: 3 }] } })
      expect(sectionEls(w)[0].element.children).toHaveLength(2)
      expect(w.findAll('.skeleton-bone').length).toBeGreaterThan(0)
    })
  })

  it('deployment sections switch layout when split', () => {
    const plain = mount(OverviewSkeleton, {
      props: { sections: [{ kind: 'deployment', count: 1 }] },
    })
    const split = mount(OverviewSkeleton, {
      props: { sections: [{ kind: 'deployment', count: 1, split: true }] },
    })
    expect(plain.findAll('.grid-cols-4')).toHaveLength(1)
    expect(plain.findAll('.rounded-\\[10px\\].border.p-4')).toHaveLength(2)
    expect(split.findAll('.grid-cols-2')).toHaveLength(1)
    expect(split.findAll('.min-h-\\[160px\\]')).toHaveLength(4)
    expect(split.findAll('.rounded-\\[10px\\].border.p-4')).toHaveLength(1)
  })

  it('cycles bone widths for long lists', () => {
    const w = mount(OverviewSkeleton, {
      props: { sections: [{ kind: 'card', count: 7, rows: 7 }] },
    })
    const styles = w.findAll('.skeleton-bone').map((b) => b.attributes('style') || '')
    expect(styles.some((s) => s.includes('width: 45%'))).toBe(true)
  })
})

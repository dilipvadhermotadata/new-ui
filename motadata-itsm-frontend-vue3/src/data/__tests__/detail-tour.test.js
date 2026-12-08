import { describe, it, expect } from 'vitest'
import { detailTourPoints, detailTourPanels, detailTourPointIcons } from '@/data/detail-tour'

// The composable trusts these maps blindly, so a tour added to one and not the
// other would render raw keys or a bullet without an icon.
describe('detail-tour data', () => {
  it('lists the same tours in the points and panels maps', () => {
    expect(Object.keys(detailTourPanels).sort()).toEqual(Object.keys(detailTourPoints).sort())
  })

  it('maps every properties bullet to an icon', () => {
    const ids = new Set(Object.values(detailTourPoints).flat())
    ids.forEach((id) => expect(detailTourPointIcons[id], id).toBeTruthy())
  })

  it('opens every sidebar step on the properties panel', () => {
    Object.values(detailTourPanels).forEach((panels) => expect(panels[0]).toBe('properties'))
  })
})

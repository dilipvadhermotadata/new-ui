import { describe, it, expect } from 'vitest'
import {
  COLUMN_STEP,
  DOWN,
  NODE_HEIGHT,
  NODE_WIDTH,
  UP,
  elbowPath,
  layoutBranch,
  rowY,
} from '../superseded-layout.js'

const noChildren = () => []
const centreOf = (placed) => placed.x + NODE_WIDTH / 2

describe('rowY', () => {
  it('puts the first superseded row below the centre node', () => {
    expect(rowY(1, DOWN)).toBe(NODE_HEIGHT / 2 + 118)
  })

  it('puts the first superseded-by row above the centre node', () => {
    expect(rowY(1, UP)).toBe(-(NODE_HEIGHT / 2) - (NODE_HEIGHT + 118))
  })

  it('steps a full node plus gap per depth', () => {
    expect(rowY(2, DOWN) - rowY(1, DOWN)).toBe(NODE_HEIGHT + 118)
    expect(rowY(1, UP) - rowY(2, UP)).toBe(NODE_HEIGHT + 118)
  })
})

describe('layoutBranch', () => {
  it('returns nothing for an empty branch', () => {
    expect(layoutBranch([], DOWN, noChildren)).toEqual([])
  })

  it('centres a single node on the origin', () => {
    const [node] = layoutBranch([{ uuid: 'a' }], DOWN, noChildren)
    expect(centreOf(node)).toBe(0)
  })

  it('spaces siblings a column apart and centres the row on the origin', () => {
    const placed = layoutBranch([{ uuid: 'a' }, { uuid: 'b' }, { uuid: 'c' }], DOWN, noChildren)
    const centres = placed.map(centreOf)
    expect(centres[1] - centres[0]).toBe(COLUMN_STEP)
    expect(centres[2] - centres[1]).toBe(COLUMN_STEP)
    // Symmetric about the centre node.
    expect(centres[0] + centres[2]).toBe(0)
  })

  it('centres a parent over its children', () => {
    const kids = { a: [{ uuid: 'a1' }, { uuid: 'a2' }] }
    const placed = layoutBranch([{ uuid: 'a' }], DOWN, (n) => kids[n.uuid] || [])
    const parent = placed.find((p) => p.item.uuid === 'a')
    const children = placed.filter((p) => p.depth === 2).map(centreOf)
    expect(centreOf(parent)).toBe((children[0] + children[1]) / 2)
  })

  it('widens a subtree so an expanded branch cannot overlap its sibling', () => {
    const kids = { a: [{ uuid: 'a1' }, { uuid: 'a2' }] }
    const placed = layoutBranch([{ uuid: 'a' }, { uuid: 'b' }], DOWN, (n) => kids[n.uuid] || [])
    const a = placed.find((p) => p.item.uuid === 'a')
    const b = placed.find((p) => p.item.uuid === 'b')
    // 'a' now occupies two columns, so 'b' sits two columns from its left edge.
    expect(centreOf(b) - centreOf(a)).toBe(COLUMN_STEP * 1.5)
  })

  it('assigns depth and row position together', () => {
    const kids = { a: [{ uuid: 'a1' }] }
    const placed = layoutBranch([{ uuid: 'a' }], DOWN, (n) => kids[n.uuid] || [])
    placed.forEach((p) => expect(p.y).toBe(rowY(p.depth, DOWN)))
  })
})

describe('elbowPath', () => {
  it('routes down, across the midpoint, then down again', () => {
    // Mirrors the prototype's own geometry: source y 29, target y 149, bus 89.
    expect(elbowPath(0, 29, -590, 149)).toBe(
      'M0,29 L0,73 Q0,89 -16,89 L-574,89 Q-590,89 -590,105 L-590,149'
    )
  })

  it('draws a straight line when source and target share a column', () => {
    expect(elbowPath(0, 29, 0, 149)).toBe('M0,29 L0,149')
  })

  it('mirrors the corners when routing upwards', () => {
    expect(elbowPath(0, -29, 236, -149)).toBe(
      'M0,-29 L0,-73 Q0,-89 16,-89 L220,-89 Q236,-89 236,-105 L236,-149'
    )
  })

  it('shrinks the corner radius rather than overshooting on a short hop', () => {
    // 10px of horizontal travel cannot take a 16px radius.
    expect(elbowPath(0, 0, 10, 100)).toBe('M0,0 L0,45 Q0,50 5,50 L5,50 Q10,50 10,55 L10,100')
  })
})

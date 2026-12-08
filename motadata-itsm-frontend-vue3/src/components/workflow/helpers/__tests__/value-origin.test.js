/**
 * Test type: Unit (pure helper)
 * Covers: origin inference for values saved without a persisted
 * valueOriginType — including the array-wrapped reference that used to reopen
 * on the Direct tab.
 */
import { describe, it, expect } from 'vitest'
import { inferValueOriginType, inferReferenceOrigin } from '../value-origin'

const REF = '$.ReferenceValueRest.{{node-1.requester.email}}'
const EXPR = '$.ExpressionValueRest.abc-123'

describe('inferValueOriginType', () => {
  it('recognises a bare reference token', () => {
    expect(inferValueOriginType(REF)).toBe('reference')
  })

  it('recognises an ARRAY-WRAPPED reference — the wrong-tab bug', () => {
    // a single reference under a multi-value operator is stored as [ref]
    expect(inferValueOriginType([REF])).toBe('reference')
  })

  it('recognises expression tokens, bare and wrapped', () => {
    expect(inferValueOriginType(EXPR)).toBe('expression')
    expect(inferValueOriginType([EXPR])).toBe('expression')
    expect(inferValueOriginType({ expression: 'a + b' })).toBe('expression')
  })

  it('treats ordinary values as the fallback', () => {
    expect(inferValueOriginType('High')).toBe('direct')
    expect(inferValueOriginType(42)).toBe('direct')
    expect(inferValueOriginType(['a', 'b'])).toBe('direct')
    expect(inferValueOriginType(undefined)).toBe('direct')
  })

  it('honours the persisted flag as the fallback for ambiguous values', () => {
    expect(inferValueOriginType('High', 'reference')).toBe('reference')
  })
})

describe('inferReferenceOrigin (Direct/Reference-only inputs)', () => {
  const REF2 = '$.ReferenceValueRest.{{node-1.requester.email}}'
  const EXPR2 = '$.ExpressionValueRest.abc-123'

  it('lets a persisted origin win over the value, as these fields did before', () => {
    // a value that sniffs as reference, but the node stored 'direct'
    expect(inferReferenceOrigin([REF2], 'direct')).toBe('direct')
    expect(inferReferenceOrigin('High', 'reference')).toBe('reference')
  })

  it('still resolves an array-wrapped reference when nothing was persisted', () => {
    expect(inferReferenceOrigin([REF2])).toBe('reference')
    expect(inferReferenceOrigin(REF2)).toBe('reference')
  })

  it('never returns expression — those combos hide the tab and render no slot', () => {
    expect(inferReferenceOrigin(EXPR2)).toBe('direct')
    expect(inferReferenceOrigin([EXPR2])).toBe('direct')
    expect(inferReferenceOrigin({ expression: 'a + b' })).toBe('direct')
  })

  it('treats ordinary values as direct', () => {
    expect(inferReferenceOrigin(['t@x.com'])).toBe('direct')
    expect(inferReferenceOrigin(7)).toBe('direct')
    expect(inferReferenceOrigin(undefined)).toBe('direct')
  })
})

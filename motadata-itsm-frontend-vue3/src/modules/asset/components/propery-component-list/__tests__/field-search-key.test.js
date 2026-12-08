/**
 * Test type: Unit
 * Covers: modules/asset/components/propery-component-list/field-search-key.js
 * — the provide/inject symbols used by the Properties and Hardware tabs.
 */
import { describe, it, expect } from 'vitest'

import { FIELD_SEARCH_KEY, FIELD_HIGHLIGHT_KEY } from '../field-search-key.js'

describe('field-search-key', () => {
  it('exports a Symbol for the field search key', () => {
    expect(typeof FIELD_SEARCH_KEY).toBe('symbol')
    expect(FIELD_SEARCH_KEY.description).toBe('assetPropertyFieldSearch')
  })

  it('exports a Symbol for the field highlight key', () => {
    expect(typeof FIELD_HIGHLIGHT_KEY).toBe('symbol')
    expect(FIELD_HIGHLIGHT_KEY.description).toBe('assetPropertyFieldHighlight')
  })

  it('the two keys are distinct symbols', () => {
    expect(FIELD_SEARCH_KEY).not.toBe(FIELD_HIGHLIGHT_KEY)
  })

  it('re-importing the module yields the same symbol identity', async () => {
    const again = await import('../field-search-key.js')
    expect(again.FIELD_SEARCH_KEY).toBe(FIELD_SEARCH_KEY)
    expect(again.FIELD_HIGHLIGHT_KEY).toBe(FIELD_HIGHLIGHT_KEY)
  })
})

import { describe, it, expect, vi } from 'vitest'

vi.mock('../keywordStore', () => ({ mock_keywordStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('keyword/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_keywordStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})

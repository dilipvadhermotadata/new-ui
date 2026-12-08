import { describe, it, expect, vi } from 'vitest'

vi.mock('../companyStore', () => ({ mock_companyStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('company/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_companyStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})

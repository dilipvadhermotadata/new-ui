import { describe, it, expect, vi } from 'vitest'

vi.mock('../userSecurityConfigStore', () => ({ mock_userSecurityConfigStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('user-security-config/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_userSecurityConfigStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})

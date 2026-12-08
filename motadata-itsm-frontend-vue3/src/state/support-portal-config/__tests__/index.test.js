import { describe, it, expect, vi } from 'vitest'

vi.mock('../supportPortalConfigStore', () => ({ mock_supportPortalConfigStore: true }))
vi.mock('../helpers', () => ({ mock_helpers: true }))
vi.mock('../api', () => ({ mock_api: true }))
import * as exports from '../index'

describe('support-portal-config/index.js', () => {
  it('re-exports all modules', () => {
    expect(exports.mock_supportPortalConfigStore).toBe(true)
    expect(exports.mock_helpers).toBe(true)
    expect(exports.mock_api).toBe(true)  })
})

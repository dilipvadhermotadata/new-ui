/**
 * Test type: Unit (module wrapper)
 * Covers: computer.js module entry — exports/registration sanity
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import ComputerModule from '@modules/computer/computer'

describe('ComputerModule', () => {
  it('can be instantiated', () => {
    const mod = new ComputerModule()
    expect(mod).toBeDefined()
  })

  it('has correct module name', () => {
    const mod = new ComputerModule()
    expect(mod.name).toBe('computer')
  })

  it('has routes defined', () => {
    const mod = new ComputerModule()
    expect(mod.routes).toBeDefined()
    expect(Array.isArray(mod.routes)).toBe(true)
  })
})

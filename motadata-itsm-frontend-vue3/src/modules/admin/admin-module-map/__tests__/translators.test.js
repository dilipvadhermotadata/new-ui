import { describe, it, expect, vi } from 'vitest'

const { rootTc, rootT, moduleT } = vi.hoisted(() => ({
  rootTc: vi.fn((k) => k),
  rootT: vi.fn((k) => k),
  moduleT: vi.fn((k) => k),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => rootTc),
  getRootTranslator: vi.fn(() => rootT),
  getModuleTranslator: vi.fn(() => moduleT),
}))

import { __rootTc, __rootT, __mt } from '../translators'
import {
  getRootPluaralTranslator,
  getRootTranslator,
  getModuleTranslator,
} from '@utils/get-module-translator'
import config from '../../config'

describe('admin module-map translators', () => {
  it('exports the three translators', () => {
    expect(typeof __rootTc).toBe('function')
    expect(typeof __rootT).toBe('function')
    expect(typeof __mt).toBe('function')
  })

  it('builds the root plural translator from its factory', () => {
    expect(getRootPluaralTranslator).toHaveBeenCalled()
    expect(__rootTc).toBe(rootTc)
  })

  it('builds the root translator from its factory', () => {
    expect(getRootTranslator).toHaveBeenCalled()
    expect(__rootT).toBe(rootT)
  })

  it('scopes the module translator to the admin translation key', () => {
    expect(getModuleTranslator).toHaveBeenCalledWith(config.translationKey)
    expect(__mt).toBe(moduleT)
  })

  it('creates each translator exactly once at import time', () => {
    expect(getRootPluaralTranslator).toHaveBeenCalledTimes(1)
    expect(getRootTranslator).toHaveBeenCalledTimes(1)
    expect(getModuleTranslator).toHaveBeenCalledTimes(1)
  })

  it('keeps the three translators distinct', () => {
    expect(__rootTc).not.toBe(__rootT)
    expect(__rootT).not.toBe(__mt)
  })
})

/**
 * Test type: Unit (mandatory) — DigitalSignatureModule class wrapper.
 * Verifies BaseModule extension, name/config wiring, and getter pattern.
 */
import { describe, it, expect } from 'vitest'

import DigitalSignatureModule from '../digital-signature.js'
import BaseModule from '../../baseModules.js'
import config from '../config.js'

describe('DigitalSignatureModule', () => {
  it('can be instantiated', () => {
    expect(() => new DigitalSignatureModule()).not.toThrow()
  })

  it('is an instance of BaseModule', () => {
    const mod = new DigitalSignatureModule()
    expect(mod).toBeInstanceOf(BaseModule)
  })

  it('getName() returns "digital-signature"', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getName()).toBe('digital-signature')
  })

  it('getConfig() returns the imported config object', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getConfig()).toBe(config)
  })

  it('getTranslationKey() returns "digital-signature"', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getTranslationKey()).toBe('digital-signature')
  })

  it('getRoutePrefix() returns "admin"', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getRoutePrefix()).toBe('admin')
  })

  it('getRouteNamePrefix() returns "digital-signature"', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getRouteNamePrefix()).toBe('digital-signature')
  })

  it('routes is an empty array by default (admin child registration)', () => {
    const mod = new DigitalSignatureModule()
    expect(Array.isArray(mod.routes)).toBe(true)
    expect(mod.routes).toEqual([])
  })

  it('getRoutes() returns the empty routes array (directRoutesAvailable not false → returns this.routes)', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getRoutes()).toBe(mod.routes)
    expect(mod.getRoutes()).toEqual([])
  })

  it('getRoute() returns a name-prefixed route object', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getRoute('provider')).toEqual({ name: 'digital-signature.provider' })
  })

  it('getRoute() with no name returns the bare prefix', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getRoute('')).toEqual({ name: 'digital-signature' })
  })

  it('getRoute() forwards extra route args', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getRoute('template', { params: { id: 1 } })).toEqual({
      name: 'digital-signature.template',
      params: { id: 1 },
    })
  })

  it('getDependentTranslationKeys() returns undefined (not configured)', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys() returns undefined (not configured)', () => {
    const mod = new DigitalSignatureModule()
    expect(mod.isMergeDependentTranslationKeys()).toBeUndefined()
  })
})

import { describe, it, expect } from 'vitest'

import availableModules from '../available-modules.js'
import BaseModule from '../baseModules.js'

const names = () => availableModules.map((m) => m.getName())
const byName = (name) => availableModules.find((m) => m.getName() === name)

describe('available-modules registry', () => {
  describe('shape', () => {
    it('exports a non-empty array', () => {
      expect(Array.isArray(availableModules)).toBe(true)
      expect(availableModules.length).toBeGreaterThan(0)
    })

    it('holds BaseModule instances only', () => {
      availableModules.forEach((m) => expect(m).toBeInstanceOf(BaseModule))
    })

    it('gives every module a non-empty name', () => {
      availableModules.forEach((m) => {
        expect(typeof m.getName()).toBe('string')
        expect(m.getName().length).toBeGreaterThan(0)
      })
    })

    it('gives every module a config object', () => {
      availableModules.forEach((m) => expect(m.getConfig()).toBeInstanceOf(Object))
    })

    it('gives every module a translation key', () => {
      availableModules.forEach((m) => {
        expect(typeof m.getTranslationKey()).toBe('string')
        expect(m.getTranslationKey().length).toBeGreaterThan(0)
      })
    })
  })

  describe('uniqueness', () => {
    // getModuleRoute() looks modules up by name, so a duplicate would silently
    // shadow one of the two registrations.
    it('registers each module name only once', () => {
      const seen = names()
      const duplicates = seen.filter((n, i) => seen.indexOf(n) !== i)
      expect(duplicates).toEqual([])
    })

    it('registers each module instance only once', () => {
      expect(new Set(availableModules).size).toBe(availableModules.length)
    })

    it('does not register two modules under one route name prefix', () => {
      const prefixes = availableModules.map((m) => m.getRouteNamePrefix()).filter(Boolean)
      const duplicates = prefixes.filter((p, i) => prefixes.indexOf(p) !== i)
      expect(duplicates).toEqual([])
    })
  })

  describe('route exposure', () => {
    it('returns an array of routes for every module', () => {
      availableModules.forEach((m) => expect(Array.isArray(m.getRoutes())).toBe(true))
    })

    it('returns no top-level routes for admin child modules', () => {
      const children = availableModules.filter((m) => m.getConfig().directRoutesAvailable === false)
      expect(children.length).toBeGreaterThan(0)
      children.forEach((m) => expect(m.getRoutes()).toEqual([]))
    })

    it('keeps the raw routes on admin child modules even though getRoutes hides them', () => {
      const withRawRoutes = availableModules.filter(
        (m) => m.getConfig().directRoutesAvailable === false && m.routes.length > 0
      )
      expect(withRawRoutes.length).toBeGreaterThan(0)
    })

    it('exposes routes for at least some top-level modules', () => {
      const topLevel = availableModules.filter((m) => m.getConfig().directRoutesAvailable !== false)
      expect(topLevel.length).toBeGreaterThan(0)
      expect(topLevel.some((m) => m.getRoutes().length > 0)).toBe(true)
    })
  })

  describe('registered modules', () => {
    it.each([
      'auth',
      'dashboard',
      'ticket',
      'admin',
      'asset',
      'cmdb',
      'knowledge',
      'support-portal',
      'reports',
      'contract',
      'patch',
    ])('registers the %s module', (name) => {
      expect(byName(name)).toBeDefined()
    })

    it.each([
      'asset-management',
      'release-management',
      'templates',
      'contract-management',
      'business-service',
      'event-notifications',
      'roles',
      'sla',
    ])('registers the %s admin child module', (name) => {
      const module = byName(name)
      expect(module).toBeDefined()
      expect(module.getConfig().directRoutesAvailable).toBe(false)
    })
  })

  describe('getRoute lookups', () => {
    it('builds a prefixed route name for every module that declares a prefix', () => {
      availableModules
        .filter((m) => m.getRouteNamePrefix())
        .forEach((m) => {
          expect(m.getRoute('list').name).toBe(`${m.getRouteNamePrefix()}.list`)
        })
    })

    it('gives every registered module a route name prefix', () => {
      availableModules.forEach((m) => {
        expect(typeof m.getRouteNamePrefix()).toBe('string')
        expect(m.getRouteNamePrefix().length).toBeGreaterThan(0)
      })
    })

    // Most admin child modules are namespaced under `admin.`, but a handful
    // keep a bare prefix. Pinned explicitly so a newly added child module that
    // skips the convention shows up here rather than passing unnoticed.
    it('namespaces admin child modules under admin, apart from the known exceptions', () => {
      const unscoped = availableModules
        .filter((m) => m.getConfig().directRoutesAvailable === false)
        .filter((m) => !/^admin\./.test(m.getRouteNamePrefix()))
        .map((m) => m.getName())
        .sort()

      expect(unscoped).toEqual([
        'business-service',
        'change-model',
        'custom-rules',
        'form',
        'os-deployment',
        'user-survey',
      ])
    })
  })
})

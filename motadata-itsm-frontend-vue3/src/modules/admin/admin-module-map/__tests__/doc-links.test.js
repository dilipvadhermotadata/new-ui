import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

import { ITEM_DOC_LINKS, SUBMODULE_DOC_LINKS } from '../doc-links'

const DOC_BASE = 'https://docs.motadata.com/serviceops-docs/admin-section/'

const SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), '../doc-links.js'),
  'utf8'
)

const maps = [
  ['ITEM_DOC_LINKS', ITEM_DOC_LINKS],
  ['SUBMODULE_DOC_LINKS', SUBMODULE_DOC_LINKS],
]

describe('admin doc links', () => {
  describe.each(maps)('%s', (label, map) => {
    it('is a non-empty lookup object', () => {
      expect(map).toBeInstanceOf(Object)
      expect(Object.keys(map).length).toBeGreaterThan(0)
    })

    it('points every entry at the admin section of the docs site', () => {
      Object.entries(map).forEach(([key, url]) => {
        expect(url, `${key}`).toContain(DOC_BASE)
      })
    })

    it('uses https for every link', () => {
      Object.values(map).forEach((url) => expect(url.startsWith('https://')).toBe(true))
    })

    it('gives every key a non-empty url', () => {
      Object.entries(map).forEach(([key, url]) => {
        expect(typeof url, `${key}`).toBe('string')
        expect(url.length, `${key}`).toBeGreaterThan(DOC_BASE.length)
      })
    })

    it('leaves no whitespace in a url', () => {
      Object.entries(map).forEach(([key, url]) => {
        expect(url, `${key}`).not.toMatch(/\s/)
      })
    })

    it('keys every entry in lower case, hyphen or underscore separated', () => {
      Object.keys(map).forEach((key) => expect(key).toMatch(/^[a-z0-9]+([-_][a-z0-9]+)*$/))
    })

    it('never leaves a double slash in the path', () => {
      Object.entries(map).forEach(([key, url]) => {
        expect(url.slice('https://'.length), `${key}`).not.toContain('//')
      })
    })
  })

  describe('source integrity', () => {
    // A repeated key in an object literal is legal JS -- the later one silently
    // wins -- so it cannot be caught by inspecting the imported object. Reading
    // the source is the only way to see it.
    it('declares no key twice in the file', () => {
      const declared = [...SOURCE.matchAll(/^\s{2}'?([a-z0-9_-]+)'?:\s/gm)].map((m) => m[1])
      const duplicates = [...new Set(declared.filter((k, i) => declared.indexOf(k) !== i))]
      expect(duplicates).toEqual([])
    })

    it('finds as many declared keys in the source as the two maps expose', () => {
      const declared = [...SOURCE.matchAll(/^\s{2}'?([a-z0-9_-]+)'?:\s/gm)].length
      expect(declared).toBe(
        Object.keys(ITEM_DOC_LINKS).length + Object.keys(SUBMODULE_DOC_LINKS).length
      )
    })
  })

  describe('coverage of key admin areas', () => {
    it.each(['sla', 'roles', 'integration', 'scenario', 'auto-assignment'])(
      'links the %s admin item',
      (key) => {
        expect(ITEM_DOC_LINKS[key]).toBeTruthy()
      }
    )

    it('returns undefined for an unknown key rather than a broken url', () => {
      expect(ITEM_DOC_LINKS['no-such-item']).toBeUndefined()
      expect(SUBMODULE_DOC_LINKS['no-such-item']).toBeUndefined()
    })
  })

  describe('discovery submodules', () => {
    // `cloud-network` is the public cloud tab, so its doc slug differs from the key.
    it.each([
      ['discovery-service', 'discovery-service'],
      ['network-scan', 'network-scan'],
      ['cloud-network', 'public-cloud-network'],
      ['private-cloud-network', 'private-cloud-network'],
      ['domain-scan', 'domain-scan'],
      ['sccm-scan', 'sccm-scan'],
      ['chromeos-scan', 'chromeos-scan'],
      ['dns-configuration', 'dns-configuration'],
      ['discovery-preference-rule', 'discovery-preference-rule'],
    ])('links the %s tab to its own page', (key, slug) => {
      expect(SUBMODULE_DOC_LINKS[key]).toBe(`${DOC_BASE}discovery-and-agents/discovery/${slug}`)
    })

    it('keeps the discovery module itself on the overview page', () => {
      expect(ITEM_DOC_LINKS.discovery).toBe(`${DOC_BASE}discovery-and-agents/discovery`)
    })
  })

  describe('key naming', () => {
    // Keys are kebab-case apart from these two, which slipped in with an
    // underscore. Pinned so the list cannot quietly grow.
    it('uses kebab-case everywhere except two known snake_case keys', () => {
      const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/
      const outliers = [...Object.keys(ITEM_DOC_LINKS), ...Object.keys(SUBMODULE_DOC_LINKS)]
        .filter((k) => !kebab.test(k))
        .sort()

      expect(outliers).toEqual(['discovery_pattern', 'print-template-asset_movement'])
    })
  })

  describe('the two maps together', () => {
    it('lets a submodule link differ from an item link of the same key', () => {
      const shared = Object.keys(ITEM_DOC_LINKS).filter((k) => k in SUBMODULE_DOC_LINKS)
      shared.forEach((key) => {
        expect(typeof SUBMODULE_DOC_LINKS[key]).toBe('string')
        expect(typeof ITEM_DOC_LINKS[key]).toBe('string')
      })
    })
  })
})

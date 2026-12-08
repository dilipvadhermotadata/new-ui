/**
 * Test type: Component
 * Covers: reference-field-selector.vue — field-reference compatibility for the URL and
 * Currency custom field types. Both collapse onto their base inputType ('text' / 'number')
 * and stay interchangeable with it, the way radio normalizes onto 'dropdown'.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../helpers/description-format', () => ({
  removeArrayIndexingForDisplay: vi.fn((v) => (v || '').replace(/\[\d+\]/g, '')),
}))
vi.mock('../node-filter-utils', () => ({
  getFilteredReferenceNodes: vi.fn(() => []),
}))
vi.mock('../../helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: {},
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ReferenceFieldSelector from '../reference-field-selector.vue'

// The source side always arrives with the server's own type name.
const urlSource = { inputType: 'url', primitiveType: 'string' }
const textSource = { inputType: 'text', primitiveType: 'string' }
const currencySource = { inputType: 'currency', primitiveType: 'double' }
const numberSource = { inputType: 'number', primitiveType: 'double' }

function matcherFor(props) {
  const wrapper = shallowMountWithPlugins(ReferenceFieldSelector, {
    props,
    global: {
      provide: {
        canvasContext: {
          allNodes: [],
          selectedNode: {},
          allConnections: [],
          customFieldsFetchedFor: {},
          referenceDataCache: {},
          supportValueReferenceData: { models: {} },
          fetchReferenceData: vi.fn(() => Promise.resolve({})),
        },
        workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
      },
    },
  })
  return wrapper.vm.$.setupState.matchesInputType
}

describe('reference-field-selector — URL / Currency reference compatibility', () => {
  describe('a URL target', () => {
    const matches = () => matcherFor({ inputType: 'text', valueType: 'string' })

    it('accepts another URL field', () => {
      expect(matches()(urlSource)).toBe(true)
    })

    it('also accepts a plain text field', () => {
      expect(matches()(textSource)).toBe(true)
    })
  })

  describe('a plain text target', () => {
    const matches = () => matcherFor({ inputType: 'text', valueType: 'string' })

    it('accepts another text field', () => {
      expect(matches()(textSource)).toBe(true)
    })

    it('also accepts a URL field', () => {
      expect(matches()(urlSource)).toBe(true)
    })
  })

  describe('a Currency target', () => {
    const matches = () => matcherFor({ inputType: 'number', valueType: 'double' })

    it('accepts another Currency field', () => {
      expect(matches()(currencySource)).toBe(true)
    })

    it('also accepts a plain number field', () => {
      expect(matches()(numberSource)).toBe(true)
    })
  })

  describe('a plain number target', () => {
    const matches = () => matcherFor({ inputType: 'number', valueType: 'double' })

    it('accepts another number field', () => {
      expect(matches()(numberSource)).toBe(true)
    })

    it('also accepts a Currency field', () => {
      expect(matches()(currencySource)).toBe(true)
    })
  })

  // The families stay apart: currency normalizes onto 'number', never onto 'text'.
  it('keeps the text and number families separate', () => {
    const textTarget = matcherFor({ inputType: 'text', valueType: 'string' })
    expect(textTarget(currencySource)).toBe(false)
    const numberTarget = matcherFor({ inputType: 'number', valueType: 'double' })
    expect(numberTarget({ inputType: 'url', primitiveType: 'double' })).toBe(false)
  })

  it('leaves other custom types on their collapsed inputType', () => {
    const matches = matcherFor({ inputType: 'dropdown' })
    expect(matches({ inputType: 'dropdown', primitiveType: 'string' })).toBe(true)
    expect(matches({ inputType: 'radio', primitiveType: 'string' })).toBe(true)
  })

  it('keeps the wildcard target showing everything', () => {
    const matches = matcherFor({ inputType: 'reference' })
    expect(matches(urlSource)).toBe(true)
    expect(matches(currencySource)).toBe(true)
  })
})

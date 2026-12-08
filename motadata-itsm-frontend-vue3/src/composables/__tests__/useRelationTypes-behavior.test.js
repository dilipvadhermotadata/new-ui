import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import constants from '@/constants'

const { mockModules } = vi.hoisted(() => ({ mockModules: { value: [] } }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: mockModules }),
}))

import { useRelationTypes } from '../useRelationTypes'

const ALL = [
  constants.REQUEST,
  constants.SERVICE_CATALOG,
  constants.PROBLEM,
  constants.CHANGE,
  constants.RELEASE,
  constants.ASSET,
  constants.CMDB,
  constants.CONTRACT,
  constants.PURCHASE,
  constants.PROJECT,
]

const names = (list) => list.value.map((t) => t.moduleName)

describe('useRelationTypes', () => {
  it('offers every licensed module for a plain source module', () => {
    mockModules.value = ALL
    const { allTypes } = useRelationTypes({ moduleName: constants.PROBLEM })
    expect(names(allTypes)).toEqual(
      expect.arrayContaining([
        constants.REQUEST,
        constants.RELEASE,
        constants.ASSET,
        constants.CMDB,
        constants.KNOWLEDGE,
        constants.PROJECT,
      ])
    )
    expect(names(allTypes)).not.toContain('merged')
    expect(names(allTypes)).not.toContain(constants.PURCHASE)
  })

  it('hides unlicensed modules but keeps knowledge, which has no licence gate', () => {
    mockModules.value = [constants.REQUEST]
    const { allTypes } = useRelationTypes({ moduleName: constants.PROBLEM })
    expect(names(allTypes)).toEqual([constants.REQUEST, constants.KNOWLEDGE])
  })

  it('treats a missing licence list as nothing licensed', () => {
    mockModules.value = undefined
    const { allTypes } = useRelationTypes({ moduleName: constants.PROBLEM })
    expect(names(allTypes)).toEqual([constants.KNOWLEDGE])
  })

  it.each([
    [
      'request adds merged and purchase',
      { moduleName: constants.REQUEST },
      { has: ['merged', constants.PURCHASE, constants.CONTRACT], not: [] },
    ],
    [
      'project drops release, project and keeps purchase',
      { moduleName: constants.PROJECT },
      { has: [constants.PURCHASE], not: [constants.RELEASE, constants.PROJECT] },
    ],
    [
      'release cannot relate to project',
      { moduleName: constants.RELEASE },
      { has: [], not: [constants.PROJECT] },
    ],
    [
      'cmdb drops cmdb',
      { moduleName: constants.CMDB },
      { has: [constants.ASSET], not: [constants.CMDB] },
    ],
    [
      'asset swaps asset for contract',
      { moduleName: constants.ASSET },
      { has: [constants.CONTRACT], not: [constants.ASSET] },
    ],
    [
      'hardware sub-module enables purchase',
      { moduleName: constants.CHANGE, subModuleName: constants.ASSET_HARDWARE },
      { has: [constants.PURCHASE], not: [] },
    ],
    [
      'software sub-module enables purchase',
      { moduleName: constants.CHANGE, subModuleName: constants.ASSET_SOFTWARE },
      { has: [constants.PURCHASE], not: [] },
    ],
    [
      'non-it sub-module enables purchase',
      { moduleName: constants.CHANGE, subModuleName: constants.ASSET_NON_IT },
      { has: [constants.PURCHASE], not: [] },
    ],
  ])('%s', (_, args, { has, not }) => {
    mockModules.value = ALL
    const { allTypes } = useRelationTypes(args)
    has.forEach((n) => expect(names(allTypes)).toContain(n))
    not.forEach((n) => expect(names(allTypes)).not.toContain(n))
  })

  it.each([
    [constants.CONTRACT, [constants.REQUEST, constants.ASSET, constants.PURCHASE]],
    [
      constants.PURCHASE,
      [constants.REQUEST, constants.ASSET, constants.CONTRACT, constants.PROJECT],
    ],
  ])('restricts %s to its allowed targets', (module, expected) => {
    mockModules.value = ALL
    const { allTypes } = useRelationTypes({ moduleName: module })
    expect(names(allTypes).sort()).toEqual([...expected].sort())
  })

  it('consumable assets can only relate to contracts', () => {
    mockModules.value = ALL
    const { allTypes } = useRelationTypes({
      moduleName: constants.ASSET,
      subModuleName: constants.ASSET_CONSUMABLE,
    })
    expect(names(allTypes)).toEqual([constants.CONTRACT])
  })

  it('applies allow and exclude lists, accepting refs', () => {
    mockModules.value = ALL
    const allowed = ref([constants.REQUEST, constants.PROBLEM, constants.CHANGE])
    const excluded = ref([constants.CHANGE])
    const { types } = useRelationTypes({
      moduleName: ref(constants.RELEASE),
      allowedModules: allowed,
      excludedModules: excluded,
    })
    expect(names(types)).toEqual([constants.REQUEST, constants.PROBLEM])
    excluded.value = []
    expect(names(types)).toContain(constants.CHANGE)
  })

  describe('dropdown options', () => {
    it('add options omit service catalog and merged, and label requests generically', () => {
      mockModules.value = ALL
      const { addRelationOptions } = useRelationTypes({ moduleName: constants.REQUEST })
      const values = addRelationOptions.value.map((o) => o.value)
      expect(values).not.toContain(constants.SERVICE_CATALOG)
      expect(values).not.toContain('merged')
      expect(addRelationOptions.value.find((o) => o.value === constants.REQUEST)).toEqual({
        text: 'request',
        value: constants.REQUEST,
        key: constants.REQUEST,
      })
    })

    it('create options omit linked-only modules', () => {
      mockModules.value = ALL
      const { createRelationOptions } = useRelationTypes({ moduleName: constants.REQUEST })
      const values = createRelationOptions.value.map((o) => o.value)
      ;[constants.KNOWLEDGE, constants.CONTRACT, constants.PROJECT, 'merged'].forEach((n) =>
        expect(values).not.toContain(n)
      )
      expect(values).toContain(constants.PROBLEM)
    })

    it('a purchase cannot create related records', () => {
      mockModules.value = ALL
      const { createRelationOptions, addRelationOptions } = useRelationTypes({
        moduleName: constants.PURCHASE,
      })
      expect(createRelationOptions.value).toEqual([])
      expect(addRelationOptions.value.length).toBeGreaterThan(0)
    })
  })

  it('works with no arguments', () => {
    mockModules.value = ALL
    expect(names(useRelationTypes().types).length).toBeGreaterThan(0)
  })
})

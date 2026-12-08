import { describe, it, expect } from 'vitest'
import {
  CHECKLIST_SUPPORTED_MODULES,
  isChecklistSupportedModule,
} from '../checklist-supported-modules'

describe('checklist-supported-modules', () => {
  it('includes project (original) plus request/change/problem/release/service_catalog/task and asset/cmdb', () => {
    expect(CHECKLIST_SUPPORTED_MODULES).toEqual(
      expect.arrayContaining([
        'project',
        'request',
        'change',
        'problem',
        'release',
        'service_catalog',
        'task',
        'asset_hardware',
        'asset_non_it',
        'asset_consumable',
        'cmdb',
      ])
    )
  })

  it.each([
    'project',
    'request',
    'change',
    'problem',
    'release',
    'service_catalog',
    'task',
    'asset_hardware',
    'asset_non_it',
    'asset_consumable',
    'cmdb',
  ])('returns true for supported module "%s"', (moduleName) => {
    expect(isChecklistSupportedModule(moduleName)).toBe(true)
  })

  it.each([undefined, null])(
    'returns true for standalone tasks (parent-less moduleName %s)',
    (moduleName) => {
      expect(isChecklistSupportedModule(moduleName)).toBe(true)
    }
  )

  it.each(['', 'asset', 'asset_software', 'contract', 'unknown'])(
    'returns false for unsupported module %s (asset_software is out of Task scope)',
    (moduleName) => {
      expect(isChecklistSupportedModule(moduleName)).toBe(false)
    }
  )
})

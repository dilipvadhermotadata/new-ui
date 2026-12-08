import { describe, it, expect, beforeAll } from 'vitest'
import i18n from '@/i18n'
import {
  PICKER_SECTIONS,
  canonicalCategoryKey,
  getCategoryShort,
  getSectionForCategory,
} from '../picker-sections'

// Category short text is locale-driven (wf_category_short.<key>) and resolved via the
// module translator, which prefixes with the module key ('advance-workflow-module'). Seed
// under that namespace so the lookups actually resolve.
beforeAll(() => {
  i18n.global.mergeLocaleMessage('en', {
    'advance-workflow-module': {
      wf_category_short: {
        if_else: 'Branch the flow based on a condition.',
        request: 'Create, update, or fetch service requests and incidents.',
        asset_hardware: 'Manage hardware asset records.',
      },
    },
  })
})

describe('picker-sections', () => {
  it('defines the design sections', () => {
    expect(PICKER_SECTIONS.map((s) => s.key)).toEqual([
      'conditional_flows',
      'itsm_modules',
      'asset_cmdb',
      'communication_and_integration',
      'deployment',
    ])
  })

  it('canonicalCategoryKey maps backend spellings', () => {
    expect(canonicalCategoryKey('hardware_asset')).toBe('asset_hardware')
    expect(canonicalCategoryKey('non_it')).toBe('asset_non_it')
    expect(canonicalCategoryKey('request')).toBe('request')
  })

  it('getCategoryShort returns sheet-sourced copy for known categories', () => {
    expect(getCategoryShort('if_else').length).toBeGreaterThan(0)
    expect(getCategoryShort('request').length).toBeGreaterThan(0)
    // alias resolves to the same description
    expect(getCategoryShort('hardware_asset')).toBe(getCategoryShort('asset_hardware'))
    expect(getCategoryShort('mystery')).toBe('')
  })

  it('getSectionForCategory locates the owning section', () => {
    expect(getSectionForCategory('if_else')).toBe('conditional_flows')
    expect(getSectionForCategory('request')).toBe('itsm_modules')
    expect(getSectionForCategory('cmdb')).toBe('asset_cmdb')
    expect(getSectionForCategory('plugin')).toBe('communication_and_integration')
    expect(getSectionForCategory('mystery')).toBeNull()
  })

  // ── Renamed section labels: "ITSM Modules" → Service Desk, "Asset & CMDB" → IT
  //    Operations. The section KEYS are unchanged (identity/logic), only the i18n
  //    labelKey the picker renders is repointed.
  it('renames the ITSM and Asset sections via labelKey (service_desk / it_operations)', () => {
    const byKey = Object.fromEntries(PICKER_SECTIONS.map((s) => [s.key, s]))
    expect(byKey.itsm_modules.labelKey).toBe('service_desk')
    expect(byKey.asset_cmdb.labelKey).toBe('it_operations')
  })

  // ── Deployment now has its OWN section (moved out of Communication & Integration).
  it('gives Deployment its own section with only the deployment node', () => {
    const deployment = PICKER_SECTIONS.find((s) => s.key === 'deployment')
    expect(deployment).toBeTruthy()
    expect(deployment.labelKey).toBe('deployment')
    // The one category it holds is the (alias-resolved) deployment node.
    expect(deployment.categories).toEqual([canonicalCategoryKey('deployment')])
  })

  it('removes the deployment node from Communication & Integration', () => {
    const comm = PICKER_SECTIONS.find((s) => s.key === 'communication_and_integration')
    expect(comm.categories).not.toContain(canonicalCategoryKey('deployment'))
  })

  it('getSectionForCategory routes the deployment node to the deployment section', () => {
    // Both the canonical node key and the backend "deployment" alias resolve there.
    expect(getSectionForCategory(canonicalCategoryKey('deployment'))).toBe('deployment')
    expect(getSectionForCategory('deployment')).toBe('deployment')
  })
})

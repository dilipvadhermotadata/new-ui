import { describe, it, expect, vi, beforeEach } from 'vitest'

let mockAvailableModules = ['ai_studio']

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useLicense', () => ({
  useLicense: () => ({ hasLicense: true, license: {} }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ hasTaskPermission: () => true }),
}))
vi.mock('../../../ai-management-api', () => ({
  getSimilarityConfigApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@constants', () => ({
  default: {
    AI_STUDIO: 'ai_studio',
    AI_GOVERNANCE: 'ai_governance_config',
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
  },
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    license: { value: null },
    availableModules: { value: mockAvailableModules },
  }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Governance from '../governance.vue'

// AdminPage is stubbed without a slot in setup.js (prevents null scoped-slot errors).
// Override it here so governance's tab content is actually rendered.
const mountGov = () =>
  shallowMountWithPlugins(Governance, {
    global: { stubs: { AdminPage: { template: '<div><slot /></div>' } } },
  })

describe('views/governance/governance.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules = ['ai_studio']
  })

  it('mounts without errors', () => {
    const w = mountGov()
    expect(w.exists()).toBe(true)
  })

  describe('analytics tab visibility', () => {
    it('renders all three tabs when AI Studio license is present', () => {
      const w = mountGov()
      expect(w.findAll('.stub-MTabPane')).toHaveLength(3)
    })

    it('hides analytics and general tabs when AI Studio license is absent', () => {
      mockAvailableModules = []
      const w = mountGov()
      expect(w.findAll('.stub-MTabPane')).toHaveLength(1)
    })

    it('defaults current tab to analytics when AI Studio license is present', () => {
      const w = mountGov()
      expect(w.vm.$.setupState.currentTab).toBe('analytics')
    })

    it('defaults current tab to vector_store when AI Studio license is absent', () => {
      mockAvailableModules = []
      const w = mountGov()
      expect(w.vm.$.setupState.currentTab).toBe('vector_store')
    })

    it('renders AnalyticsTab when license present and current tab is analytics', () => {
      const w = mountGov()
      expect(w.find('analytics-tab-stub').exists()).toBe(true)
    })

    it('does not render AnalyticsTab when AI Studio license is absent', () => {
      mockAvailableModules = []
      const w = mountGov()
      expect(w.find('analytics-tab-stub').exists()).toBe(false)
    })
  })

  it('always renders the vector_store tab regardless of license', () => {
    mockAvailableModules = []
    const w = mountGov()
    const tabs = w.findAll('.stub-MTabPane')
    expect(tabs).toHaveLength(1)
    expect(tabs[0].attributes('tab')).toBe('vector_store')
  })
})

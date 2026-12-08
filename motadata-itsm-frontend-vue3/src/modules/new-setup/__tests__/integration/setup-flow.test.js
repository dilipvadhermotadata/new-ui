/**
 * Integration test for new-setup views/setup.vue
 *
 * Real units exercised:
 *   - views/setup.vue
 *   - All 19 helper/*-guide.js data factories (real, not mocked)
 *
 * Boundary mocked:
 *   - @state/* stores (guided-tour, preference, license, modulesStore)
 *   - vue-router
 *   - @utils/get-module-translator, @utils/id, @utils/documentation-links-map
 *
 * Contracts verified:
 *   1. Visible cards reflect license × moduleAccessRules × isModuleAvailable
 *   2. Persisted setupCompletedSections hydrate row state on mount
 *   3. handleSkip routes to dashboard; updates preference only when checkbox set
 *   4. markSectionCompleted persists via updateGuidedTour
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ── Hoisted mock state (mutable per test) ───────────────────
const {
  guidedTourRef,
  setupCompletedSectionsRef,
  updateGuidedTourSpy,
  myAllowedModulesRef,
  isSetupCompletedRef,
  updatePreferenceSpy,
  availableModulesRef,
  hasProjectRequesterLicenseRef,
  routerPushSpy,
  getModuleRouteSpy,
} = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ref } = require('vue')
  return {
    guidedTourRef: ref({ id: 'gt-1', newSetupGuideDetails: [] }),
    setupCompletedSectionsRef: ref([]),
    updateGuidedTourSpy: vi.fn().mockResolvedValue(),
    myAllowedModulesRef: ref([]),
    isSetupCompletedRef: ref(false),
    updatePreferenceSpy: vi.fn().mockResolvedValue(),
    availableModulesRef: ref([]),
    hasProjectRequesterLicenseRef: ref(false),
    routerPushSpy: vi.fn(),
    getModuleRouteSpy: vi.fn(() => null),
  }
})

// ── vi.mock declarations (hoisted) ───────────────────────────
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => `t:${k}`,
  getModuleTranslator: () => (k) => `t:${k}`,
  getRootPluaralTranslator: () => (k) => `t:${k}`,
}))
vi.mock('@utils/id', () => {
  let n = 0
  return { generateId: () => `gen-${++n}` }
})
vi.mock('@utils/documentation-links-map', () => ({ BASE_DOC_URL: 'https://docs.test' }))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: getModuleRouteSpy,
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: getModuleRouteSpy,
  }),
}))

vi.mock('@state/guided-tour/helpers', () => ({
  useGuidedTourComputed: () => ({
    guidedTour: guidedTourRef,
    setupCompletedSections: setupCompletedSectionsRef,
  }),
  useGuidedTourMethods: () => ({
    updateGuidedTour: updateGuidedTourSpy,
  }),
}))

vi.mock('@state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: myAllowedModulesRef,
    isSetupCompleted: isSetupCompletedRef,
  }),
  usePreferenceMethods: () => ({
    updatePreference: updatePreferenceSpy,
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: hasProjectRequesterLicenseRef,
    availableModules: availableModulesRef,
  }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPushSpy }),
}))

vi.mock('@/components/numeric-slider/progress-viewer.vue', () => ({
  default: { name: 'ProgressViewer', template: '<div class="stub-ProgressViewer" />' },
}))

import Setup from '../../views/setup.vue'

// Override the global MCollapsePanel stub so the #header named slot is also
// rendered — that's where the card and section titles live in setup.vue.
const MCollapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<div class="stub-MCollapsePanel"><slot name="header" /><slot /></div>',
}

const mountSetup = () =>
  mount(Setup, {
    global: {
      stubs: {
        MCollapsePanel: MCollapsePanelStub,
      },
    },
  })

describe('new-setup integration — setup-flow', () => {
  beforeEach(() => {
    guidedTourRef.value = { id: 'gt-1', newSetupGuideDetails: [] }
    setupCompletedSectionsRef.value = []
    myAllowedModulesRef.value = []
    isSetupCompletedRef.value = false
    availableModulesRef.value = []
    hasProjectRequesterLicenseRef.value = false
    updateGuidedTourSpy.mockClear()
    updatePreferenceSpy.mockClear()
    routerPushSpy.mockClear()
    getModuleRouteSpy.mockReset().mockReturnValue(null)
  })

  describe('license × visibility wiring', () => {
    it('with no licenses, only license-free cards (automation/users/organization/knowledge) render', () => {
      availableModulesRef.value = []
      const wrapper = mountSetup()
      const html = wrapper.html()
      // These cards are not in moduleAccessRules and have rows without
      // isModuleAvailable predicates, so they remain visible:
      expect(html).toContain('t:automation_title')
      expect(html).toContain('t:users_title')
      expect(html).toContain('t:organization_title')
      expect(html).toContain('t:knowledge_management_title')
      // License-gated cards should NOT appear:
      expect(html).not.toContain('t:request_management_title')
      expect(html).not.toContain('t:asset_management_title')
      expect(html).not.toContain('t:cmdb_title')
      expect(html).not.toContain('t:patch_management_title')
      expect(html).not.toContain('t:service_catalog_title')
      expect(html).not.toContain('t:contract_management_title')
    })

    it('shows request_management card only when REQUEST license present', () => {
      availableModulesRef.value = ['request']
      const wrapper = mountSetup()
      expect(wrapper.html()).toContain('t:request_management_title')
    })

    it('shows asset_management card only when ASSET license present', () => {
      availableModulesRef.value = ['asset']
      const wrapper = mountSetup()
      expect(wrapper.html()).toContain('t:asset_management_title')
    })

    it('shows cmdb card only when CMDB license present', () => {
      availableModulesRef.value = ['cmdb']
      const wrapper = mountSetup()
      expect(wrapper.html()).toContain('t:cmdb_title')
    })

    it('shows patch_management card when PATCH or DEPLOYMENT license present', () => {
      availableModulesRef.value = ['patch']
      let wrapper = mountSetup()
      expect(wrapper.html()).toContain('t:patch_management_title')

      availableModulesRef.value = ['deployment']
      wrapper = mountSetup()
      expect(wrapper.html()).toContain('t:patch_management_title')
    })

    it('with all licenses, every guide card renders', () => {
      availableModulesRef.value = [
        'request', 'asset', 'cmdb', 'patch', 'deployment',
        'service_catalog', 'problem', 'change', 'release',
        'contract', 'purchase', 'project', 'task', 'chat', 'chatbot',
      ]
      const wrapper = mountSetup()
      const html = wrapper.html()
      const expectedTitles = [
        'request_management_title',
        'automation_title',
        'users_title',
        'support_channels_title',
        'organization_title',
        'service_catalog_title',
        'problem_management_title',
        'change_management_title',
        'release_management_title',
        'asset_management_title',
        'supplier_management_title',
        'cmdb_title',
        'discovery_agents_title',
        'contract_management_title',
        'knowledge_management_title',
        'purchase_management_title',
        'patch_management_title',
        'project_management_title',
        'task_management_title',
      ]
      for (const title of expectedTitles) {
        expect(html).toContain(`t:${title}`)
      }
    })
  })

  describe('overall progress text', () => {
    it('renders 0/N completed when nothing is done', () => {
      availableModulesRef.value = ['request']
      const wrapper = mountSetup()
      expect(wrapper.html()).toContain('0/')
      // setup.vue's t() comes from the global useI18n mock which returns bare keys
      expect(wrapper.html()).toContain('overall_completed')
    })
  })

  describe('hydration from saved guidedTour state', () => {
    it('marks a section as completed when its id is in setupCompletedSections', () => {
      availableModulesRef.value = ['request']

      // Baseline mount: nothing completed → every visible section shows "mark_as_completed"
      const baseline = mountSetup()
      const baselineMarkCount = (baseline.html().match(/mark_as_completed/g) || []).length
      expect(baselineMarkCount).toBeGreaterThan(0)

      // Hydrate one section as already completed
      setupCompletedSectionsRef.value = ['ticket_taxonomy']
      const hydrated = mountSetup()
      const hydratedMarkCount = (hydrated.html().match(/mark_as_completed/g) || []).length

      // One fewer "mark_as_completed" because ticket_taxonomy now reads "completed"
      expect(hydratedMarkCount).toBe(baselineMarkCount - 1)
    })
  })

  describe('skip flow', () => {
    it('skip without checkbox routes to dashboard but does not flip preference', async () => {
      availableModulesRef.value = ['request']
      getModuleRouteSpy.mockReturnValue(null)
      const wrapper = mountSetup()

      // FlotoAnchorLink stub renders as <div class="stub-FlotoAnchorLink">
      await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
      await flushPromises()

      expect(updatePreferenceSpy).not.toHaveBeenCalled()
      expect(routerPushSpy).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('skip with checkbox flips isSetupCompleted via updatePreference', async () => {
      availableModulesRef.value = ['request']
      getModuleRouteSpy.mockReturnValue('/dashboard')
      const wrapper = mountSetup()

      // Toggle the "do not show this again" checkbox via the stubbed MCheckbox.
      // The setup() ref `skipPermanently` is set inside @update:model-value handler.
      // The MCheckbox stub is a div, so we drive the ref by emitting the event
      // through findComponent — but stubs accept emits via $emit on the wrapper.
      const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
      checkbox.vm.$emit('update:model-value', true)
      await flushPromises()

      await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
      await flushPromises()

      expect(updatePreferenceSpy).toHaveBeenCalledWith({ isSetupCompleted: true })
      expect(routerPushSpy).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('marking a section completed persists via updateGuidedTour', () => {
    it('persists when "mark as completed" is clicked on an incomplete section', async () => {
      availableModulesRef.value = ['request']
      const wrapper = mountSetup()

      // The "mark as completed" span renders inside section header. Find by text.
      const spans = wrapper.findAll('span')
      const markEl = spans.find((s) => s.text().includes('mark_as_completed'))
      expect(markEl).toBeTruthy()
      await markEl.trigger('click')
      await flushPromises()

      expect(updateGuidedTourSpy).toHaveBeenCalled()
      const payload = updateGuidedTourSpy.mock.calls[0][0]
      expect(payload).toEqual(
        expect.objectContaining({
          id: 'gt-1',
          setupCompletedSections: expect.any(Array),
          newSetupGuideDetails: expect.any(Array),
        })
      )
      expect(payload.setupCompletedSections.length).toBeGreaterThan(0)
    })
  })
})

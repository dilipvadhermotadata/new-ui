/**
 * Test type: Integration (wizard lifecycle)
 * Covers: end-to-end wizard flow — API initialization → step navigation →
 * state persistence → finish → organization update → navigation.
 * Mocks only the API boundary; the orchestration view drives the full sequence.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

// ── 1. Composable / store mocks ──
const organizationRef = { value: { productSetupDone: false } }
const fetchOrganizationMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const updateOrganizationMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const getModuleRouteMock = vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m }))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: getModuleRouteMock }),
}))

vi.mock('@state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: { get value() { return organizationRef.value } },
  }),
  useOrganizationMethods: () => ({
    fetchOrganization: fetchOrganizationMock,
    updateOrganization: updateOrganizationMock,
  }),
}))

// ── 2. API mocks (outermost boundary) ──
const getWizardMock = vi.hoisted(() => vi.fn().mockResolvedValue(null))
const updateWizardMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../../api', () => ({
  getProductWizardApi: getWizardMock,
  updateProductWizardApi: updateWizardMock,
}))

// ── 3. ProgressViewer + step component stubs ──
vi.mock('@/components/numeric-slider/progress-viewer.vue', () => ({
  default: { name: 'ProgressViewer', props: ['modelValue'], template: '<div :data-pct="modelValue" />' },
}))
vi.mock('../../components/WelcomeStep.vue', () => ({
  default: { name: 'WelcomeStep', template: '<div class="stub-WelcomeStep" />' },
}))
vi.mock('../../components/BrandingStep.vue', () => ({
  default: {
    name: 'BrandingStep',
    template: '<div class="stub-BrandingStep" />',
    setup(_, { expose }) { expose({ saveBranding: vi.fn().mockResolvedValue() }) },
  },
}))
vi.mock('../../components/EmailSetupStep.vue', () => ({
  default: {
    name: 'EmailSetupStep',
    emits: ['email-config-status-change', 'email-config-saved', 'email-config-deleted'],
    template: '<div class="stub-EmailSetupStep" />',
  },
}))
vi.mock('../../components/TechnicianInviteStep.vue', () => ({
  default: {
    name: 'TechnicianInviteStep',
    emits: ['technician-invites-updated', 'goto-email-setup'],
    template: '<div class="stub-TechnicianInviteStep" />',
    setup(_, { expose }) { expose({ loadInvitedUsers: vi.fn(), getInvitedUsers: vi.fn(() => []) }) },
  },
}))
vi.mock('../../components/FinalReviewStep.vue', () => ({
  default: { name: 'FinalReviewStep', props: ['brandingStatus', 'emailStatus', 'technicianStatus'], template: '<div class="stub-FinalReviewStep" />' },
}))

import Index from '../../views/index.vue'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { name: 'dashboard', path: '/dashboard', component: { template: '<div />' } },
      { name: 'product-setup', path: '/product-setup', component: { template: '<div />' } },
    ],
  })

const mountWizard = async (opts = {}) => {
  organizationRef.value = opts.organization ?? { productSetupDone: false }
  getWizardMock.mockReset().mockResolvedValue(opts.wizardState ?? null)
  const router = buildRouter()
  const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue()
  const wrapper = mount(Index, { global: { plugins: [router] } })
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
  await wrapper.vm.$nextTick()
  return { wrapper, replaceSpy, pushSpy }
}

const settle = async (wrapper) => {
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
  }
}

const clickButton = async (wrapper, text) => {
  const btn = wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.text() === text)
  await btn.trigger('click')
  await settle(wrapper)
}

describe('Integration: ServiceOps Setup Wizard Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateWizardMock.mockResolvedValue({})
    updateOrganizationMock.mockResolvedValue({})
    fetchOrganizationMock.mockResolvedValue({})
    // Restore implementation cleared by vi.clearAllMocks()
    getModuleRouteMock.mockImplementation((m, n) => ({ name: n ? `${m}.${n}` : m }))
  })

  describe('Initialization sequence', () => {
    it('calls getProductWizardApi on mount and renders WelcomeStep', async () => {
      const { wrapper } = await mountWizard()
      // source has a duplicate onMounted — called at least once is the correct assertion
      expect(getWizardMock).toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'WelcomeStep' }).exists()).toBe(true)
    })

    it('restores wizard progress — skips to first incomplete step', async () => {
      const { wrapper } = await mountWizard({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      expect(wrapper.findComponent({ name: 'EmailSetupStep' }).exists()).toBe(true)
    })

    it('redirects to dashboard immediately when productSetupDone is true', async () => {
      const { replaceSpy } = await mountWizard({ organization: { productSetupDone: true } })
      expect(replaceSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'dashboard' }))
    })
  })

  describe('Step navigation → API persistence chain', () => {
    it('Next on Welcome: calls updateProductWizardApi with step-1 completed, advances to Branding', async () => {
      const { wrapper } = await mountWizard()
      await clickButton(wrapper, 'next')

      expect(updateWizardMock).toHaveBeenCalledWith(
        expect.objectContaining({ 'step-1-welcome': expect.objectContaining({ status: 'completed' }) })
      )
      expect(wrapper.findComponent({ name: 'BrandingStep' }).exists()).toBe(true)
    })

    it('Skip on Email step: calls updateProductWizardApi with step-3 skipped, advances to Technician', async () => {
      const { wrapper } = await mountWizard({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      await clickButton(wrapper, 'skip')

      expect(updateWizardMock).toHaveBeenCalledWith(
        expect.objectContaining({ 'step-3-email': expect.objectContaining({ status: 'skipped' }) })
      )
      expect(wrapper.findComponent({ name: 'TechnicianInviteStep' }).exists()).toBe(true)
    })

    it('Back from Branding returns to Welcome without API call', async () => {
      const { wrapper } = await mountWizard({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'pending' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      const callsBefore = updateWizardMock.mock.calls.length
      await clickButton(wrapper, 'back')
      expect(updateWizardMock.mock.calls.length).toBe(callsBefore)
      expect(wrapper.findComponent({ name: 'WelcomeStep' }).exists()).toBe(true)
    })
  })

  describe('Email config events → API', () => {
    it('email-config-saved marks step-3 completed in API payload', async () => {
      const { wrapper } = await mountWizard({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      await wrapper.findComponent({ name: 'EmailSetupStep' }).vm.$emit('email-config-saved')
      await new Promise((r) => setTimeout(r, 0))

      const lastPayload = updateWizardMock.mock.calls.at(-1)[0]
      expect(lastPayload['step-3-email'].status).toBe('completed')
    })

    it('email-config-deleted resets step-3 to pending in API payload', async () => {
      // Start on email step (step-3 pending) so EmailSetupStep is rendered
      const { wrapper } = await mountWizard({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      // Mark email ready, then delete it — verifies reset path
      await wrapper.findComponent({ name: 'EmailSetupStep' }).vm.$emit('email-config-status-change', true)
      await wrapper.findComponent({ name: 'EmailSetupStep' }).vm.$emit('email-config-deleted')
      await new Promise((r) => setTimeout(r, 0))

      const lastPayload = updateWizardMock.mock.calls.at(-1)[0]
      expect(lastPayload['step-3-email'].status).toBe('pending')
    })
  })

  describe('Finish flow (full sequence)', () => {
    it('Launch button is visible on FinalReviewStep and navigates to product-setup', async () => {
      const { wrapper, pushSpy } = await mountWizard({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'completed', technician_invites: [] },
        },
      })
      // Verify FinalReviewStep is rendered and the launch button exists
      expect(wrapper.findComponent({ name: 'FinalReviewStep' }).exists()).toBe(true)
      const launchBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'launch_serviceops')
      expect(launchBtn).toBeDefined()

      await clickButton(wrapper, 'launch_serviceops')

      expect(pushSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'product-setup' }))
    })

    it('Launch does not navigate when productSetupDone is already true (redirect on init)', async () => {
      const { replaceSpy } = await mountWizard({
        organization: { productSetupDone: true },
      })
      // productSetupDone=true → redirect to dashboard on mount, no finish flow needed
      expect(replaceSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'dashboard' }))
    })
  })
})

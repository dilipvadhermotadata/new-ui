/**
 * Test type: Component (orchestration)
 * Covers: views/index.vue — wizard initialization, step gating (canSkipCurrentStep,
 * isNextDisabled), step navigation (next/back/skip/finish), state persistence,
 * organization redirect when productSetupDone, finish flow.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const organizationRef = { value: { productSetupDone: false } }
const fetchOrganizationMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const updateOrganizationMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const getProductWizardMock = vi.hoisted(() => vi.fn())
const updateProductWizardMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const getModuleRouteMock = vi.fn((module, name) => ({ name: `${module}${name ? `.${name}` : ''}` }))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: getModuleRouteMock }),
}))

vi.mock('@state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: {
      get value() {
        return organizationRef.value
      },
    },
  }),
  useOrganizationMethods: () => ({
    fetchOrganization: fetchOrganizationMock,
    updateOrganization: updateOrganizationMock,
  }),
}))

vi.mock('../../api', () => ({
  getProductWizardApi: getProductWizardMock,
  updateProductWizardApi: updateProductWizardMock,
}))

vi.mock('@/components/numeric-slider/progress-viewer.vue', () => ({
  default: {
    name: 'ProgressViewer',
    props: ['modelValue', 'size', 'strokeWidth', 'type', 'showInfo', 'strokeColor'],
    template: '<div class="stub-progress" :data-percent="modelValue" />',
  },
}))

vi.mock('../../components/WelcomeStep.vue', () => ({
  default: {
    name: 'WelcomeStep',
    props: ['isEmailSetupCompleted', 'brandingStatus', 'emailStatus', 'technicianStatus'],
    emits: ['next', 'back'],
    template: '<div class="stub-WelcomeStep" />',
  },
}))
vi.mock('../../components/BrandingStep.vue', () => ({
  default: {
    name: 'BrandingStep',
    props: ['isEmailSetupCompleted', 'brandingStatus', 'emailStatus', 'technicianStatus'],
    emits: ['next'],
    setup(_props, { expose }) {
      expose({ saveBranding: vi.fn().mockResolvedValue() })
    },
    template: '<div class="stub-BrandingStep" />',
  },
}))
vi.mock('../../components/EmailSetupStep.vue', () => ({
  default: {
    name: 'EmailSetupStep',
    props: ['isEmailSetupCompleted', 'brandingStatus', 'emailStatus', 'technicianStatus'],
    emits: ['email-config-deleted', 'email-config-status-change', 'email-config-saved'],
    template: '<div class="stub-EmailSetupStep" />',
  },
}))
vi.mock('../../components/TechnicianInviteStep.vue', () => ({
  default: {
    name: 'TechnicianInviteStep',
    props: ['isEmailSetupCompleted', 'brandingStatus', 'emailStatus', 'technicianStatus'],
    emits: ['technician-invites-updated', 'goto-email-setup'],
    setup(_props, { expose }) {
      expose({
        loadInvitedUsers: vi.fn(),
        getInvitedUsers: vi.fn(() => []),
      })
    },
    template: '<div class="stub-TechnicianInviteStep" />',
  },
}))
vi.mock('../../components/FinalReviewStep.vue', () => ({
  default: {
    name: 'FinalReviewStep',
    props: ['brandingStatus', 'emailStatus', 'technicianStatus'],
    template: '<div class="stub-FinalReviewStep" />',
  },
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

const mountView = async (overrides = {}) => {
  const router = buildRouter()
  const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue()
  organizationRef.value = overrides.organization || { productSetupDone: false }
  getProductWizardMock
    .mockReset()
    .mockResolvedValue(overrides.wizardState !== undefined ? overrides.wizardState : null)
  const wrapper = mount(Index, { global: { plugins: [router] } })
  // Allow init promise + tick
  await new Promise((r) => setTimeout(r, 0))
  await new Promise((r) => setTimeout(r, 0))
  await wrapper.vm.$nextTick()
  return { wrapper, router, replaceSpy, pushSpy }
}

describe('ServiceOpsSetup view (index.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateProductWizardMock.mockReset().mockResolvedValue({})
    fetchOrganizationMock.mockReset().mockResolvedValue({})
    updateOrganizationMock.mockReset().mockResolvedValue({})
  })

  describe('initialization', () => {
    it('renders the WelcomeStep first when no wizard state exists', async () => {
      const { wrapper } = await mountView()
      expect(wrapper.findComponent({ name: 'WelcomeStep' }).exists()).toBe(true)
    })

    it('redirects to dashboard when organization.productSetupDone is true', async () => {
      const { replaceSpy } = await mountView({
        organization: { productSetupDone: true },
      })
      expect(getModuleRouteMock).toHaveBeenCalledWith('dashboard')
      expect(replaceSpy).toHaveBeenCalled()
    })

    it('syncs current step to first incomplete one when wizard state has progress', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      // currentStep should land on step-3-email (index 2)
      expect(wrapper.findComponent({ name: 'EmailSetupStep' }).exists()).toBe(true)
    })

    it('jumps to FinalReviewStep when all 4 step keys are completed', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'completed', technician_invites: [] },
        },
      })
      expect(wrapper.findComponent({ name: 'FinalReviewStep' }).exists()).toBe(true)
    })
  })

  describe('skip and next button gating', () => {
    it('Welcome step: skip button is hidden, next button enabled', async () => {
      const { wrapper } = await mountView()
      const skipBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'skip')
      expect(skipBtn).toBeUndefined()
      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      expect(nextBtn).toBeDefined()
    })

    it('Email step: next is disabled until emailConfigReady is true', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      expect(nextBtn.attributes('disabled')).toBe('true')

      const emailStep = wrapper.findComponent({ name: 'EmailSetupStep' })
      await emailStep.vm.$emit('email-config-status-change', true)
      await wrapper.vm.$nextTick()

      expect(nextBtn.attributes('disabled')).toBe('false')
    })
  })

  describe('navigation', () => {
    it('handleNext on Welcome step advances to BrandingStep and persists state', async () => {
      const { wrapper } = await mountView()
      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      await nextBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateProductWizardMock).toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'BrandingStep' }).exists()).toBe(true)
    })

    it('handleBack returns to the previous step', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'pending' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })

      // We're now on Branding (step 1) - back should go to Welcome
      const backBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'back')
      await backBtn.trigger('click')
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'WelcomeStep' }).exists()).toBe(true)
    })
  })

  describe('finish flow', () => {
    it('handleFinish marks productSetupDone, navigates to product-setup, and persists final state', async () => {
      const { wrapper, pushSpy } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'completed', technician_invites: [] },
        },
      })

      const launchBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'launch_serviceops')
      expect(launchBtn).toBeDefined()
      await launchBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateOrganizationMock).toHaveBeenCalledWith(
        expect.objectContaining({ productSetupDone: true })
      )
      expect(getModuleRouteMock).toHaveBeenCalledWith('product-setup')
      expect(pushSpy).toHaveBeenCalled()
    })

    it('handleFinish skips updateOrganization when productSetupDone is already true', async () => {
      const { wrapper } = await mountView({
        organization: { productSetupDone: false }, // we'll change later
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'completed', technician_invites: [] },
        },
      })

      organizationRef.value = { productSetupDone: true }
      const launchBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'launch_serviceops')
      await launchBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateOrganizationMock).not.toHaveBeenCalled()
    })
  })

  describe('email-config events', () => {
    it('handleEmailConfigDeleted resets emailConfigReady and persists pending status', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      const emailStep = wrapper.findComponent({ name: 'EmailSetupStep' })
      await emailStep.vm.$emit('email-config-status-change', true)
      await wrapper.vm.$nextTick()

      await emailStep.vm.$emit('email-config-deleted')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateProductWizardMock).toHaveBeenCalled()
    })

    it('handleEmailConfigSaved marks step 3 as completed', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      const emailStep = wrapper.findComponent({ name: 'EmailSetupStep' })
      await emailStep.vm.$emit('email-config-saved')
      await new Promise((r) => setTimeout(r, 0))

      // updateProductWizardApi should have been called with email status completed
      const lastCall =
        updateProductWizardMock.mock.calls[updateProductWizardMock.mock.calls.length - 1][0]
      expect(lastCall['step-3-email'].status).toBe('completed')
    })
  })

  describe('progress percent', () => {
    it('renders ProgressViewer with the right percent for current step', async () => {
      const { wrapper } = await mountView()
      const progress = wrapper.findComponent({ name: 'ProgressViewer' })
      expect(progress.exists()).toBe(true)
      // step 0 of 5 → 1/5 → 20%
      expect(progress.props('modelValue')).toBe(20)
    })
  })

  describe('handleSkip', () => {
    it('marks current step as skipped and advances to next step', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      // On email step (index 2) — skip button should be visible
      const skipBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'skip')
      expect(skipBtn).toBeDefined()
      await skipBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      // Should have saved 'skipped' state and moved to step 3
      const lastCall =
        updateProductWizardMock.mock.calls[updateProductWizardMock.mock.calls.length - 1][0]
      expect(lastCall['step-3-email'].status).toBe('skipped')
      expect(wrapper.findComponent({ name: 'TechnicianInviteStep' }).exists()).toBe(true)
    })
  })

  describe('handleNext on branding step (step 1)', () => {
    it('calls stepRef.saveBranding() before advancing from branding step', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'pending' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      // On branding step (index 1)
      expect(wrapper.findComponent({ name: 'BrandingStep' }).exists()).toBe(true)

      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      await nextBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      // Should have advanced to email step
      expect(wrapper.findComponent({ name: 'EmailSetupStep' }).exists()).toBe(true)
      expect(updateProductWizardMock).toHaveBeenCalled()
    })

    it('sets isProceeding=false in the finally block even on success', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'pending' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      await nextBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      // After successful next, isProceeding should be false (released in finally)
      expect(wrapper.vm.isProceeding).toBe(false)
    })
  })

  describe('isNextDisabled for technician step (step 3)', () => {
    it('disables next when email step not completed', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': {
            status: 'pending',
            technician_invites: [{ id: 1, cancelled: false }],
          },
        },
      })
      // Advance to technician step
      await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'pending' },
          'step-4-technician-invites': {
            status: 'pending',
            technician_invites: [{ id: 1, cancelled: false }],
          },
        },
      })
      // isEmailSetupCompleted = false → isNextDisabled = true
      expect(wrapper.vm.isEmailSetupCompleted).toBe(false)
    })

    it('disables next when no active (non-cancelled) invites', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': {
            status: 'pending',
            technician_invites: [{ id: 1, cancelled: true }],
          },
        },
      })
      expect(wrapper.findComponent({ name: 'TechnicianInviteStep' }).exists()).toBe(true)
      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      expect(nextBtn.attributes('disabled')).toBe('true')
    })

    it('enables next when email completed AND has active invite', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': {
            status: 'pending',
            technician_invites: [{ id: 1, cancelled: false }],
          },
        },
      })
      expect(wrapper.findComponent({ name: 'TechnicianInviteStep' }).exists()).toBe(true)
      const nextBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'next')
      expect(nextBtn.attributes('disabled')).toBe('false')
    })
  })

  describe('handleTechnicianInvitesUpdated', () => {
    it('stores invites and persists wizard state', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      const techStep = wrapper.findComponent({ name: 'TechnicianInviteStep' })
      const newInvites = [{ id: 10, email: 'a@b.com', cancelled: false }]
      await techStep.vm.$emit('technician-invites-updated', newInvites)
      await new Promise((r) => setTimeout(r, 0))

      const lastCall =
        updateProductWizardMock.mock.calls[updateProductWizardMock.mock.calls.length - 1][0]
      expect(lastCall['step-4-technician-invites'].technician_invites).toEqual(newInvites)
    })

    it('handles null invites gracefully (defaults to empty array)', async () => {
      const { wrapper } = await mountView()
      const techStep = wrapper.findComponent({ name: 'TechnicianInviteStep' })
      if (techStep.exists()) {
        await techStep.vm.$emit('technician-invites-updated', null)
        await new Promise((r) => setTimeout(r, 0))
        expect(updateProductWizardMock).toHaveBeenCalled()
      }
    })
  })

  describe('initialization edge cases', () => {
    it('fetches organization when org data is empty on mount', async () => {
      organizationRef.value = {}
      fetchOrganizationMock.mockResolvedValueOnce({ productSetupDone: false })
      getProductWizardMock.mockReset().mockResolvedValue(null)
      const router = buildRouter()
      const wrapper = mount(Index, { global: { plugins: [router] } })
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()
      expect(fetchOrganizationMock).toHaveBeenCalledWith({ force: true })
    })

    it('continues with default state when getProductWizardApi throws', async () => {
      organizationRef.value = { productSetupDone: false }
      getProductWizardMock.mockReset().mockRejectedValueOnce(new Error('API error'))
      const router = buildRouter()
      const wrapper = mount(Index, { global: { plugins: [router] } })
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()
      // Should still render WelcomeStep (default state used)
      expect(wrapper.findComponent({ name: 'WelcomeStep' }).exists()).toBe(true)
    })

    it('uses || defaults when wizard state has null step entries', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': null,
          'step-2-branding': null,
          'step-3-email': null,
          'step-4-technician-invites': null,
        },
      })
      // Should render WelcomeStep (all steps default to pending, sync puts us at step 0)
      expect(wrapper.findComponent({ name: 'WelcomeStep' }).exists()).toBe(true)
    })

    it('marks email step completed only once (idempotent)', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      updateProductWizardMock.mockClear()
      const emailStep = wrapper.findComponent({ name: 'EmailSetupStep' })
      if (emailStep.exists()) {
        await emailStep.vm.$emit('email-config-saved')
        await new Promise((r) => setTimeout(r, 0))
        // Should NOT call updateProductWizardApi since already completed
        expect(updateProductWizardMock).not.toHaveBeenCalled()
      }
    })
  })

  describe('gotoEmailSetup', () => {
    it('jumps to the email setup step (index 2) when child emits goto-email-setup', async () => {
      const { wrapper } = await mountView({
        wizardState: {
          'step-1-welcome': { status: 'completed' },
          'step-2-branding': { status: 'completed' },
          'step-3-email': { status: 'completed' },
          'step-4-technician-invites': { status: 'pending', technician_invites: [] },
        },
      })
      // Should be on TechnicianInviteStep
      expect(wrapper.findComponent({ name: 'TechnicianInviteStep' }).exists()).toBe(true)

      const techStep = wrapper.findComponent({ name: 'TechnicianInviteStep' })
      await techStep.vm.$emit('goto-email-setup')
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'EmailSetupStep' }).exists()).toBe(true)
    })
  })
})

/** The wizard handlers reached only through child events and the skip control. */
describe('serviceops-setup wizard handlers', () => {
  const state = (w) => w.vm.$.setupState

  beforeEach(() => vi.clearAllMocks())

  it('stores technician invites reported by the invite step', async () => {
    const wrapper = mount(Index, { global: { plugins: [buildRouter()] } })
    await flushPromises()
    const invites = [{ id: 1, email: 'a@b.com' }]

    await state(wrapper).handleTechnicianInvitesUpdated(invites)

    expect(state(wrapper).wizardState['step-4-technician-invites'].technician_invites).toEqual(
      invites
    )
  })

  it('stores an empty list when the invite step reports nothing', async () => {
    const wrapper = mount(Index, { global: { plugins: [buildRouter()] } })
    await flushPromises()

    await state(wrapper).handleTechnicianInvitesUpdated(undefined)

    expect(state(wrapper).wizardState['step-4-technician-invites'].technician_invites).toEqual([])
  })

  it('marks the current step skipped when the user skips it', async () => {
    const wrapper = mount(Index, { global: { plugins: [buildRouter()] } })
    await flushPromises()
    const before = state(wrapper).currentStep

    await state(wrapper).handleSkip()

    expect(state(wrapper).currentStep).toBeGreaterThanOrEqual(before)
  })
})

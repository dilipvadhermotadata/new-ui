/**
 * Test type: Component
 * Covers: FinalReviewStep.vue — normalizeStatus branches, completed vs
 * warning icon rendering for branding/email/technician sections.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: () => ({ name: 'dashboard' }),
  }),
}))

import FinalReviewStep from '../../components/FinalReviewStep.vue'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })

const mountStep = (props = {}) =>
  mount(FinalReviewStep, {
    props: {
      brandingStatus: 'pending',
      emailStatus: 'pending',
      technicianStatus: 'pending',
      ...props,
    },
    global: { plugins: [buildRouter()] },
  })

describe('FinalReviewStep', () => {
  it('renders three status sections (branding, email, technician)', () => {
    const wrapper = mountStep()
    expect(wrapper.findAll('.flex.items-start').length).toBeGreaterThanOrEqual(3)
  })

  it('shows warning title and warning subtitle when branding is pending', () => {
    const wrapper = mountStep({ brandingStatus: 'pending' })
    expect(wrapper.text()).toContain('branding_warning_title')
    expect(wrapper.text()).toContain('branding_warning_subtitle')
  })

  it('shows success title (no subtitle) when branding is completed', () => {
    const wrapper = mountStep({ brandingStatus: 'completed' })
    expect(wrapper.text()).toContain('branding_success_title')
    expect(wrapper.text()).not.toContain('branding_warning_subtitle')
  })

  it('treats "skipped" status as not completed (warning shown)', () => {
    const wrapper = mountStep({ emailStatus: 'skipped' })
    expect(wrapper.text()).toContain('email_warning_title')
  })

  it('normalizes case-mismatch like "Completed" to completed', () => {
    const wrapper = mountStep({ technicianStatus: 'Completed' })
    expect(wrapper.text()).toContain('technician_success_title')
  })

  it('normalizes whitespace ("  completed  ") to completed', () => {
    const wrapper = mountStep({ technicianStatus: '  completed  ' })
    expect(wrapper.text()).toContain('technician_success_title')
  })

  it('treats non-string status as pending (warning shown)', () => {
    const wrapper = mountStep({ brandingStatus: null })
    expect(wrapper.text()).toContain('branding_warning_title')
  })

  it('launchServiceOps pushes to the dashboard route via modulesStore', async () => {
    const router = buildRouter()
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue()
    const wrapper = mount(FinalReviewStep, {
      props: {
        brandingStatus: 'completed',
        emailStatus: 'completed',
        technicianStatus: 'completed',
      },
      global: { plugins: [router] },
    })
    await wrapper.vm.launchServiceOps()
    expect(pushSpy).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('renders check-circle icon for completed sections, exclamation-triangle for pending', () => {
    const wrapper = mountStep({
      brandingStatus: 'completed',
      emailStatus: 'pending',
      technicianStatus: 'completed',
    })
    const icons = wrapper.findAllComponents({ name: 'MIcon' })
    const iconNames = icons.map((i) => i.attributes('name'))
    expect(iconNames).toContain('check-circle')
    expect(iconNames).toContain('exclamation-triangle')
  })
})

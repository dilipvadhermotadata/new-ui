/**
 * @testType Component
 * @covers src/modules/patch-management/views/suse-enterprise-linux.vue
 * @description Tests the SuseEnterpriseLinux view including default tab selection and tab switching
 * between SUSE configuration and available repositories.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../../components/patch-settings/suse-enterprise-linux/suse-configuration.vue', () => ({
  default: { name: 'SuseConfiguration', template: '<div />' },
}))
vi.mock('../../components/patch-settings/suse-enterprise-linux/available-repositories.vue', () => ({
  default: { name: 'AvailableRepositories', template: '<div />' },
}))

import SuseEnterpriseLinux from '../suse-enterprise-linux.vue'

describe('SuseEnterpriseLinux View', () => {
  const createWrapper = () => shallowMount(SuseEnterpriseLinux)

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to suse_configuration tab', () => {
    expect(createWrapper().vm.currentTab).toBe('suse_configuration')
  })

  it('shows SuseConfiguration when on suse_configuration tab', () => {
    expect(createWrapper().findComponent({ name: 'SuseConfiguration' }).exists()).toBe(true)
  })

  it('shows AvailableRepositories when on available_repositories tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'available_repositories'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AvailableRepositories' }).exists()).toBe(true)
  })

  it('displays instruction text', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('configure_suse_subscription')
  })
})

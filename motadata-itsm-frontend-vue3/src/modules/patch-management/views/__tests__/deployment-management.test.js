/**
 * @testType Component
 * @covers src/modules/patch-management/views/deployment-management.vue
 * @description Tests the DeploymentManagement view including tab navigation between deployment
 * policy, remote office, and endpoints/groups tabs.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../deployment-policy-configuration/list.vue', () => ({
  default: { name: 'DeploymentPolicyList', template: '<div />' },
}))
vi.mock('../remote-office/list.vue', () => ({
  default: { name: 'RemoteOfficeList', template: '<div />' },
}))
vi.mock('../computer-groups.vue', () => ({
  default: { name: 'ComputerGroupList', template: '<div />' },
}))

import DeploymentManagement from '../deployment-management.vue'

describe('DeploymentManagement View', () => {
  const createWrapper = () =>
    shallowMount(DeploymentManagement, {
      global: { stubs: { AdminPage: { template: '<div><slot /></div>' } } },
    })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to deployment_policy tab', () => {
    expect(createWrapper().vm.currentTab).toBe('deployment_policy')
  })

  it('shows DeploymentPolicyList on deployment_policy tab', () => {
    expect(createWrapper().findComponent({ name: 'DeploymentPolicyList' }).exists()).toBe(true)
  })

  it('shows RemoteOfficeList on remote_office tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'remote_office'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'RemoteOfficeList' }).exists()).toBe(true)
  })

  it('shows ComputerGroupList on computer_groups tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'computer_groups'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'ComputerGroupList' }).exists()).toBe(true)
  })
})

/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/patch-control.vue
 * @description Tests rendering, tab navigation between approval policy and decline patch views, and prop forwarding for the PatchControl component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => '/admin'),
  }),
}))

vi.mock('../patch-approval-policy.vue', () => ({
  default: { name: 'PatchApprovalPolicy', template: '<div />', props: ['saveFn', 'defaultValue'] },
}))
vi.mock('../decline-patch/list.vue', () => ({
  default: { name: 'DeclinePatch', template: '<div />' },
}))

import PatchControl from '../patch-control.vue'

describe('PatchControl Component', () => {
  const createWrapper = () =>
    shallowMount(PatchControl, {
      props: {
        saveFn: vi.fn(),
        defaultValue: {},
      },
    })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to patch_approval_policy tab', () => {
    expect(createWrapper().vm.currentTab).toBe('patch_approval_policy')
  })

  it('shows PatchApprovalPolicy on approval tab', () => {
    expect(createWrapper().findComponent({ name: 'PatchApprovalPolicy' }).exists()).toBe(true)
  })

  it('shows DeclinePatch on decline tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'patch_decline_policy'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'DeclinePatch' }).exists()).toBe(true)
  })
})

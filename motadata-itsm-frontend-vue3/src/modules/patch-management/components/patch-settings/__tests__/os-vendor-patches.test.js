/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/os-vendor-patches.vue
 * @description Tests tab switching between Red Hat and SUSE Enterprise Linux patch settings views in the OsVendorPatches component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../../../views/red-hat-patch-settings.vue', () => ({
  default: { name: 'RedHatPatchSettings', template: '<div />' },
}))
vi.mock('../../../views/suse-enterprise-linux.vue', () => ({
  default: { name: 'SuseEnterpriseLinux', template: '<div />' },
}))

import OsVendorPatches from '../os-vendor-patches.vue'

describe('OsVendorPatches Component', () => {
  const createWrapper = () => shallowMount(OsVendorPatches)

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to red_hat_patch_setting tab', () => {
    expect(createWrapper().vm.currentTab).toBe('red_hat_patch_setting')
  })

  it('shows RedHatPatchSettings on red hat tab', () => {
    expect(createWrapper().findComponent({ name: 'RedHatPatchSettings' }).exists()).toBe(true)
  })

  it('shows SuseEnterpriseLinux on suse tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'suse_enterprise_linux'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'SuseEnterpriseLinux' }).exists()).toBe(true)
  })
})

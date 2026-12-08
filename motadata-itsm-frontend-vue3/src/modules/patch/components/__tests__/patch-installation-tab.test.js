import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({ default: { PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment' } }))
vi.mock('@/components/item-selection-list/command-list.vue', () => ({
  default: { name: 'InstallationCommandList', template: '<div />', props: ['type', 'resourceId', 'configType'] },
}))

import PatchInstallationTab from '../patch-installation-tab.vue'

describe('PatchInstallationTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(PatchInstallationTab, { props: { resourceId: 1 } })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes correct props to child', () => {
    const wrapper = shallowMount(PatchInstallationTab, { props: { resourceId: 42 } })
    expect(wrapper.vm.resourceId).toBe(42)
  })
})

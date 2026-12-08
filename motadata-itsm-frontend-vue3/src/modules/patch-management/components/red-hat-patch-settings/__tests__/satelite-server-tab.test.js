/**
 * @testType Component
 * @covers src/modules/patch-management/components/red-hat-patch-settings/satelite-server-tab.vue
 * @description Tests default tab state, conditional rendering of ServerSettings and PatchRepositories child components based on active tab selection.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  }),
}))

vi.mock('../server-settings.vue', () => ({
  default: { name: 'ServerSettings', template: '<div />' },
}))
vi.mock('../patch-repositories.vue', () => ({
  default: { name: 'PatchRepositoriesList', template: '<div />' },
}))

import SateliteServerTab from '../satelite-server-tab.vue'

describe('SateliteServerTab Component', () => {
  const createWrapper = () => shallowMount(SateliteServerTab)

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to server_settings tab', () => {
    expect(createWrapper().vm.currentTab).toBe('server_settings')
  })

  it('shows ServerSettings on server_settings tab', () => {
    expect(createWrapper().findComponent({ name: 'ServerSettings' }).exists()).toBe(true)
  })

  it('shows PatchRepositoriesList on patch_repositories tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'patch_repositories'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'PatchRepositoriesList' }).exists()).toBe(true)
  })
})

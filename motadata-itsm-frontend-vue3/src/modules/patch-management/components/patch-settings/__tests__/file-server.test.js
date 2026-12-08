/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server.vue
 * @description Tests tab navigation between configuration, file server list, credential profile, and build tabs for the FileServer component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../file-server-list.vue', () => ({
  default: { name: 'FileServerList', template: '<div />', props: ['searchable', 'allowBulkAction'] },
}))
vi.mock('@modules/asset-management/components/discovery-component/credential-profile-list.vue', () => ({
  default: { name: 'credentialProfileList', template: '<div />', props: ['selectable', 'searchable', 'allowBulkAction', 'credentialType'] },
}))
vi.mock('../file-server-build.vue', () => ({
  default: { name: 'FileServerBuildTab', template: '<div />' },
}))
vi.mock('../file-server-config.vue', () => ({
  default: { name: 'FileServerConfiguration', template: '<div />' },
}))

import FileServer from '../file-server.vue'

describe('FileServer Component', () => {
  const createWrapper = () => shallowMount(FileServer)

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defaults to configuration tab', () => {
    expect(createWrapper().vm.currentTab).toBe('configuration')
  })

  it('shows FileServerConfiguration on configuration tab', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'FileServerConfiguration' }).exists()).toBe(true)
  })

  it('shows FileServerList on server_list tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'server_list'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FileServerList' }).exists()).toBe(true)
  })

  it('shows FileServerBuildTab on file_server_build tab', async () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'file_server_build'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FileServerBuildTab' }).exists()).toBe(true)
  })

  it('emits navigate with patch_control on configure click', () => {
    const wrapper = createWrapper()
    wrapper.vm.navigateToPatchControl()
    expect(wrapper.emitted('navigate')).toBeTruthy()
    expect(wrapper.emitted('navigate')[0][0]).toBe('patch_control')
  })
})

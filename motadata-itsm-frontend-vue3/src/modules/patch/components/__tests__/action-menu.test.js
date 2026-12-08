import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../action-menu-items/download.vue', () => ({ default: { name: 'Download', template: '<div />' } }))
vi.mock('../action-menu-items/deploy-action.vue', () => ({ default: { name: 'DeployAction', template: '<div />' } }))

import ActionMenu from '../action-menu.vue'

describe('ActionMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}, mountOptions = {}) => {
    return shallowMount(ActionMenu, {
      props: {
        moduleName: 'patch',
        patch: { id: 1, approvalStatus: 'approved', source: 'patch_scanning', missingSystems: 5, downloadStatus: 'pending', status: 'published' },
        ...props,
      },
      ...mountOptions,
    })
  }

  const mountWithSlots = (props = {}) => {
    return shallowMount(ActionMenu, {
      props: {
        moduleName: 'patch',
        patch: { id: 1, approvalStatus: 'approved', source: 'patch_scanning', missingSystems: 5, downloadStatus: 'pending', status: 'published' },
        ...props,
      },
      global: {
        stubs: {
          MDropdown: { template: '<div><slot name="trigger" /><slot name="menu" /></div>' },
          MMenu: { template: '<div><slot /></div>' },
          MMenuItem: { template: '<div><slot /></div>' },
          MButton: true,
          MIcon: true,
          FlotoActionMenuWrapper: { template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('does not render dropdown when disabled', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.find('#action-btn').exists()).toBe(false)
  })

  it('handlePatchDownload emits refresh', () => {
    const wrapper = mountComponent()
    wrapper.vm.handlePatchDownload()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleArchive emits archive', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleArchive()
    expect(wrapper.emitted('archive')).toBeTruthy()
  })

  it('hide() calls dropdownMenuRef.value.hide()', async () => {
    const wrapper = mountComponent()
    const mockHide = vi.fn()
    wrapper.vm.dropdownMenuRef = { hide: mockHide }
    wrapper.vm.hide()
    expect(mockHide).toHaveBeenCalled()
  })

  it('hide() does not throw when dropdownMenuRef is null', () => {
    const wrapper = mountComponent()
    wrapper.vm.dropdownMenuRef = null
    expect(() => wrapper.vm.hide()).not.toThrow()
  })

  it('handleShow() calls actionMenuWrapperRef.value.updateMenuItems()', () => {
    const wrapper = mountComponent()
    const mockUpdate = vi.fn()
    wrapper.vm.actionMenuWrapperRef = { updateMenuItems: mockUpdate }
    wrapper.vm.handleShow()
    expect(mockUpdate).toHaveBeenCalled()
  })

  it('handleShow() does not throw when actionMenuWrapperRef is null', () => {
    const wrapper = mountComponent()
    wrapper.vm.actionMenuWrapperRef = null
    expect(() => wrapper.vm.handleShow()).not.toThrow()
  })

  it('shows DeployAction when patch is approved, non-manual, and has missing systems', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'approved', source: 'patch_scanning', missingSystems: 5, downloadStatus: 'pending', status: 'published' },
    })
    expect(wrapper.findComponent({ name: 'DeployAction' }).exists()).toBe(true)
  })

  it('shows DeployAction for manual source when approved and published', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'approved', source: 'manual', missingSystems: 0, downloadStatus: 'pending', status: 'published' },
    })
    expect(wrapper.findComponent({ name: 'DeployAction' }).exists()).toBe(true)
  })

  it('hides DeployAction when approvalStatus is not approved', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'pending', source: 'patch_scanning', missingSystems: 5, downloadStatus: 'pending', status: 'published' },
    })
    expect(wrapper.findComponent({ name: 'DeployAction' }).exists()).toBe(false)
  })

  it('hides DeployAction for manual source when status is not published', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'approved', source: 'manual', missingSystems: 0, downloadStatus: 'pending', status: 'draft' },
    })
    expect(wrapper.findComponent({ name: 'DeployAction' }).exists()).toBe(false)
  })

  it('shows Download when downloadStatus is not success and source is not manual', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'pending', source: 'patch_scanning', missingSystems: 0, downloadStatus: 'pending', status: 'published' },
    })
    expect(wrapper.findComponent({ name: 'Download' }).exists()).toBe(true)
  })

  it('hides Download when downloadStatus is success', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'approved', source: 'patch_scanning', missingSystems: 5, downloadStatus: 'success', status: 'published' },
    })
    expect(wrapper.findComponent({ name: 'Download' }).exists()).toBe(false)
  })

  it('hides Download when source is manual', () => {
    const wrapper = mountWithSlots({
      patch: { id: 1, approvalStatus: 'approved', source: 'manual', missingSystems: 5, downloadStatus: 'pending', status: 'published' },
    })
    expect(wrapper.findComponent({ name: 'Download' }).exists()).toBe(false)
  })
})

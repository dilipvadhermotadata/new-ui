import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ActionMenu from '../action-menu.vue'

const baseProps = () => ({
  moduleName: 'patch_remote_deployment',
  remoteDeployment: { id: 1, remoteDeployStage: 'draft' },
})

const updateMenuItemsSpy = vi.fn()

describe('components/action-menu.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('respects disabled flag', () => {
    const w = shallowMountWithPlugins(ActionMenu, {
      props: { ...baseProps(), disabled: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('hide() closes dropdownOpen', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    w.vm.$.setupState.dropdownOpen = true
    w.vm.$.setupState.hide()
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('handleShow invokes actionMenuWrapper.updateMenuItems when ref is set', () => {
    const updateMenuItems = vi.fn()
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    w.vm.$.setupState.actionMenuWrapper = { updateMenuItems }
    w.vm.$.setupState.handleShow()
    expect(updateMenuItems).toHaveBeenCalled()
  })

  it('handleShow tolerates null actionMenuWrapper', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    w.vm.$.setupState.actionMenuWrapper = null
    expect(() => w.vm.$.setupState.handleShow()).not.toThrow()
  })

  it('handleArchive emits "archive"', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    w.vm.$.setupState.handleArchive()
    expect(w.emitted('archive')).toBeTruthy()
  })

  it('handleDropdownVisibleChange syncs dropdownOpen', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    w.vm.$.setupState.handleDropdownVisibleChange(true)
    expect(w.vm.$.setupState.dropdownOpen).toBe(true)
    w.vm.$.setupState.handleDropdownVisibleChange(false)
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
  })

  it('handleMenuClick hides dropdown and calls passed function', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    w.vm.$.setupState.dropdownOpen = true
    const fn = vi.fn()
    w.vm.$.setupState.handleMenuClick(fn)
    expect(w.vm.$.setupState.dropdownOpen).toBe(false)
    expect(fn).toHaveBeenCalled()
  })

  it('handleMenuClick tolerates undefined function', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    expect(() => w.vm.$.setupState.handleMenuClick()).not.toThrow()
  })

  it('openUpdateConfigurationDrawer flips showUpdateConfigurationDrawer to true', () => {
    const w = shallowMountWithPlugins(ActionMenu, { props: baseProps() })
    expect(w.vm.$.setupState.showUpdateConfigurationDrawer).toBe(false)
    w.vm.$.setupState.openUpdateConfigurationDrawer()
    expect(w.vm.$.setupState.showUpdateConfigurationDrawer).toBe(true)
  })

  describe('rendered menu', () => {
    const stubs = {
      FlotoActionMenuWrapper: {
        name: 'FlotoActionMenuWrapper',
        setup(_, { expose }) {
          expose({ updateMenuItems: updateMenuItemsSpy })
        },
        template: '<div><slot /></div>',
      },
      MDropdown: {
        name: 'MDropdown',
        props: ['open'],
        emits: ['show', 'openChange'],
        template: '<div class="dd"><slot name="trigger" /><slot name="menu" /></div>',
      },
      MMenuItem: {
        name: 'MMenuItem',
        emits: ['click'],
        template: '<div class="mi" @click="$emit(\'click\')"><slot /></div>',
      },
      UpdateConfiguration: {
        name: 'UpdateConfiguration',
        props: ['show', 'moduleName', 'resource', 'updateApi'],
        emits: ['update:show', 'refresh'],
        template: '<div class="uc" />',
      },
      CancelRemoteDeployment: {
        name: 'CancelRemoteDeployment',
        props: ['moduleName', 'updateApi'],
        emits: ['trigger'],
        template: '<div class="cancel" />',
      },
      Archive: {
        name: 'Archive',
        props: ['moduleName'],
        emits: ['trigger', 'done'],
        template: '<div class="archive" />',
      },
    }
    const mountMenu = (stage, extra = {}) =>
      mount(ActionMenu, {
        props: { ...baseProps(), remoteDeployment: { id: 1, remoteDeployStage: stage }, ...extra },
        global: { stubs },
      })
    const itemIds = (w) => w.findAll('.mi').map((i) => i.attributes('id'))

    it.each([
      ['ready_to_deploy', ['update-configuration-item', 'cancel-remote-deployment-item']],
      ['draft', ['cancel-remote-deployment-item']],
      ['in_progress', ['cancel-remote-deployment-item']],
      ['partial_completed', ['cancel-remote-deployment-item']],
      ['cancelled', ['archive-item']],
      ['expired', ['archive-item']],
      ['completed', ['archive-item']],
    ])('stage %s offers %j', (stage, ids) => {
      expect(itemIds(mountMenu(stage))).toEqual(ids)
    })

    it('hides the dropdown when disabled', () => {
      expect(mountMenu('draft', { disabled: true }).find('.dd').exists()).toBe(false)
    })

    it('show on the dropdown refreshes the wrapper menu items', () => {
      updateMenuItemsSpy.mockClear()
      mountMenu('draft').findComponent({ name: 'MDropdown' }).vm.$emit('show')
      expect(updateMenuItemsSpy).toHaveBeenCalledTimes(1)
    })

    it('openChange mirrors the dropdown state', async () => {
      const w = mountMenu('draft')
      w.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'MDropdown' }).props('open')).toBe(true)
    })

    it('clicking update configuration closes the menu and opens the drawer', async () => {
      const w = mountMenu('ready_to_deploy')
      w.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      await w.find('#update-configuration-item').trigger('click')
      expect(w.findComponent({ name: 'MDropdown' }).props('open')).toBe(false)
      expect(w.findComponent({ name: 'UpdateConfiguration' }).props('show')).toBe(true)
    })

    it('forwards drawer visibility and refresh events', async () => {
      const w = mountMenu('ready_to_deploy')
      const drawer = w.findComponent({ name: 'UpdateConfiguration' })
      drawer.vm.$emit('update:show', true)
      await w.vm.$nextTick()
      expect(drawer.props('show')).toBe(true)
      drawer.vm.$emit('update:show', false)
      await w.vm.$nextTick()
      expect(drawer.props('show')).toBe(false)
      drawer.vm.$emit('refresh')
      expect(w.emitted('refresh')).toHaveLength(1)
    })

    it('cancel and archive items close the dropdown and archive re-emits done', async () => {
      const cancel = mountMenu('draft')
      cancel.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      cancel.findComponent({ name: 'CancelRemoteDeployment' }).vm.$emit('trigger')
      await cancel.vm.$nextTick()
      expect(cancel.findComponent({ name: 'MDropdown' }).props('open')).toBe(false)

      const archive = mountMenu('completed')
      archive.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      archive.findComponent({ name: 'Archive' }).vm.$emit('trigger')
      archive.findComponent({ name: 'Archive' }).vm.$emit('done')
      await archive.vm.$nextTick()
      expect(archive.findComponent({ name: 'MDropdown' }).props('open')).toBe(false)
      expect(archive.emitted('archive')).toHaveLength(1)
    })
  })
})

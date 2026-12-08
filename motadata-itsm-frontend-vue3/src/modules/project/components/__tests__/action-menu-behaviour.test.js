import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'

const ctl = vi.hoisted(() => ({ portal: null, hide: null, updateMenuItems: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal }) }
})
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m, r) => ({ name: `${m}-${r}` }) }),
}))

const { Cancel, Archive } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    Cancel: defineComponent({
      name: 'CancelProject',
      props: ['project', 'moduleName', 'updateApi'],
      emits: ['trigger'],
      setup: () => () => h('div', { class: 'cancel' }),
    }),
    Archive: defineComponent({
      name: 'Archive',
      props: ['resourceId', 'moduleName', 'handleArchiveItems'],
      emits: ['trigger'],
      setup: () => () => h('div', { class: 'archive' }),
    }),
  }
})
vi.mock('../action-menu-items/cancel-project.vue', () => ({ __esModule: true, default: Cancel }))
vi.mock('../action-menu-items/archive.vue', () => ({ __esModule: true, default: Archive }))

import ActionMenu from '../action-menu.vue'

const DropdownStub = defineComponent({
  name: 'MDropdown',
  emits: ['show'],
  setup(_, { slots, expose }) {
    expose({ hide: () => ctl.hide() })
    return () => h('div', [slots.trigger?.(), slots.menu?.()])
  },
})
const WrapperStub = (withUpdate) =>
  defineComponent({
    name: 'FlotoActionMenuWrapper',
    setup(_, { slots, expose }) {
      if (withUpdate) expose({ updateMenuItems: (...a) => ctl.updateMenuItems(...a) })
      return () => h('div', slots.default?.())
    },
  })

const wrappers = []
const errors = []
const mountMenu = (project, { withUpdate = true, props = {} } = {}) => {
  const wrapper = mount(ActionMenu, {
    props: { moduleName: 'project', project, ...props },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: { MDropdown: DropdownStub, FlotoActionMenuWrapper: WrapperStub(withUpdate) },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}

describe('ActionMenu behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    ctl.portal.value = false
    ctl.hide = vi.fn()
    ctl.updateMenuItems = vi.fn()
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  it.each([
    ['open', false, true],
    ['planning', false, true],
    ['implementation', false, true],
    ['closed', true, false],
    ['cancelled', true, false],
  ])('status %s: archive=%s, cancel=%s', (status, archive, cancel) => {
    const wrapper = mountMenu({ id: 4, projectStatus: status })
    expect(wrapper.find('#archive-item').exists()).toBe(archive)
    expect(wrapper.find('#cancel-project-item').exists()).toBe(cancel)
    expect(wrapper.find('#clone-project-item').exists()).toBe(true)
  })

  it('passes the project to the cancel action and closes the menu when it triggers', () => {
    const updateApi = vi.fn()
    const project = { id: 4, projectStatus: 'open' }
    const wrapper = mountMenu(project, { props: { updateApi } })
    const cancel = wrapper.findComponent({ name: 'CancelProject' })
    expect(cancel.props()).toMatchObject({ project, moduleName: 'project', updateApi })
    cancel.vm.$emit('trigger')
    expect(ctl.hide).toHaveBeenCalledTimes(1)
  })

  it('archive receives the id, closes the menu and relays the archive choice', () => {
    const wrapper = mountMenu({ id: 4, projectStatus: 'closed' })
    const archive = wrapper.findComponent({ name: 'Archive' })
    expect(archive.props('resourceId')).toBe(4)
    archive.vm.$emit('trigger')
    expect(ctl.hide).toHaveBeenCalledTimes(1)
    archive.props('handleArchiveItems')(true)
    expect(wrapper.emitted('archive')).toEqual([[true]])
  })

  it.each([
    [false, { name: 'project-create' }],
    [true, { name: 'support-portal-create-project' }],
  ])('portal=%s clone link targets %j and carries the source id', (portal, route) => {
    ctl.portal.value = portal
    const link = mountMenu({ id: 4, projectStatus: 'open' }).findComponent({ name: 'FlotoLink' })
    expect(link.vm.$attrs.to).toEqual({ ...route, state: { cloningId: 4 } })
  })

  it('refreshes the keyboard-navigable items each time the menu opens', () => {
    const wrapper = mountMenu({ id: 4, projectStatus: 'open' })
    wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
    expect(ctl.updateMenuItems).toHaveBeenCalledTimes(1)
    expect(ctl.updateMenuItems.mock.calls[0][0]).toBeDefined()
  })

  it('opening is harmless when the wrapper cannot update its items', () => {
    const wrapper = mountMenu({ id: 4, projectStatus: 'open' }, { withUpdate: false })
    wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
    expect(ctl.updateMenuItems).not.toHaveBeenCalled()
  })
})

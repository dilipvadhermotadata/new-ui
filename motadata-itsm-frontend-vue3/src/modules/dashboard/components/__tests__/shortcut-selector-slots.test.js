import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createScope, buildStubs } from './selector-harness'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p?.name ? `${k}:${p.name}` : k) }),
}))

const modules = vi.hoisted(() => ({ value: ['request'] }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: modules }),
}))

const api = vi.hoisted(() => ({
  getShortcutsApi: vi.fn(),
  createShortcutApi: vi.fn(),
  updateShortcutApi: vi.fn(),
  deleteShortcutApi: vi.fn(),
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => api,
}))

import ShortcutSelector from '../shortcut-selector.vue'

const item = { id: 5, name: 'Mine', moduleName: 'request', canEdit: true, canDelete: true }
let scope
let showCreateForm

const mountSelector = (props = {}) => {
  showCreateForm = vi.fn()
  return mount(ShortcutSelector, {
    props,
    global: {
      provide: { dashboardContext: { availableModules: ['request'] } },
      stubs: buildStubs(scope, { showCreateForm }),
    },
  })
}

const attrs = (w) => w.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs

describe('ShortcutSelector slots and handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    modules.value = ['request']
    scope = createScope({ ...item })
    api.getShortcutsApi.mockResolvedValue({ items: [] })
    api.createShortcutApi.mockResolvedValue({ id: 1 })
    api.updateShortcutApi.mockResolvedValue({ id: 5 })
    api.deleteShortcutApi.mockResolvedValue({})
  })

  it('fetches with the typed search and privacy filter', async () => {
    const wrapper = mountSelector()
    await attrs(wrapper)['fetch-fn'](10, 0)
    expect(api.getShortcutsApi).toHaveBeenLastCalledWith({ name: '', privacyFilter: null }, 10, 0)

    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'abc')
    await wrapper.findComponent({ name: 'PrivacyFilter' }).vm.$emit('update:modelValue', 'mine')
    await attrs(wrapper)['fetch-fn'](5, 15)
    expect(api.getShortcutsApi).toHaveBeenLastCalledWith(
      { name: 'abc', privacyFilter: 'mine' },
      5,
      15
    )
  })

  it('refreshes on enter and privacy change and creates through the add button', async () => {
    const wrapper = mountSelector()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
    await wrapper.findComponent({ name: 'PrivacyFilter' }).vm.$emit('change')
    expect(scope.refreshList).toHaveBeenCalledTimes(2)
    await wrapper.find('#create-shortcut-btn').trigger('click')
    expect(scope.create).toHaveBeenCalledTimes(1)
  })

  it('titles the form by whether the shortcut exists', () => {
    expect(mountSelector().find('[data-slot="form-header"]').text()).toBe('update_shortcut')
    scope = createScope({})
    expect(mountSelector().find('[data-slot="form-header"]').text()).toBe('create_shortcut')
  })

  it('disables the form for a shortcut that cannot be edited', () => {
    scope = createScope({ ...item, canEdit: false })
    const form = mountSelector().findComponent({ name: 'ShortcutForm' })
    expect(form.props('disabled')).toBe(true)
    expect(form.props('value')).toEqual(scope.item)
  })

  it('wires submit and cancel and labels the submit by mode', async () => {
    const wrapper = mountSelector()
    expect(wrapper.find('#create-update-btn').text()).toBe('update')
    await wrapper.find('#create-update-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(scope.submit).toHaveBeenCalledTimes(1)
    expect(scope.cancel).toHaveBeenCalledTimes(1)
    scope = createScope({})
    expect(mountSelector().find('#create-update-btn').text()).toBe('create')
  })

  it('renders the module type cell', () => {
    expect(mountSelector().find('[data-slot="type"]').text()).toBe('request')
  })

  it('duplicates, edits and deletes from the action column', async () => {
    const wrapper = mountSelector()
    await wrapper.find('.small-icon-button').trigger('click')
    expect(scope.create).toHaveBeenCalledWith({
      ...item,
      id: undefined,
      canEdit: true,
      canDelete: true,
      name: 'copy_of_name:Mine',
    })
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(scope.edit).toHaveBeenCalledTimes(1)
    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(scope.remove).toHaveBeenCalledTimes(1)
  })

  it('hides edit and delete without the matching flags, keeping duplicate', () => {
    scope = createScope({ ...item, canEdit: false, canDelete: false })
    const wrapper = mountSelector()
    expect(wrapper.find('.small-icon-button').classes()).not.toContain('invisible')
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).classes()).toContain('invisible')
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain('invisible')
  })

  it('create and update announce the saved shortcut; delete forwards the payload', async () => {
    const wrapper = mountSelector()
    expect(await attrs(wrapper)['create-fn']({ name: 'n' })).toEqual({ id: 1 })
    expect(await attrs(wrapper)['update-fn']({ id: 5 })).toEqual({ id: 5 })
    expect(wrapper.emitted('item-updated')).toEqual([[{ id: 1 }], [{ id: 5 }]])
    await attrs(wrapper)['delete-fn']({ id: 9 })
    expect(api.deleteShortcutApi).toHaveBeenCalledWith({ id: 9 })
  })

  it('forwards only newly selected items', async () => {
    const wrapper = mountSelector({ defaultSelected: [1] })
    await wrapper
      .findComponent({ name: 'FlotoCrudContainer' })
      .vm.$emit('selection-change', [{ id: 1 }, { id: 2 }])
    expect(wrapper.emitted('selection-change')).toEqual([[[{ id: 2 }]]])
  })

  it('startCreate opens the create form with license-based defaults', () => {
    modules.value = ['project']
    const wrapper = mountSelector()
    wrapper.vm.startCreate({ name: 'Preset' })
    expect(showCreateForm).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Preset', moduleName: 'project', enableCustomQuery: true })
    )
  })
})

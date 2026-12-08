import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createScope, buildStubs } from './selector-harness'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k, p) => (p?.name ? `${k}:${p.name}` : k),
    __tc: (k) => k,
  }),
}))

const modules = vi.hoisted(() => ({ value: ['request'] }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: modules }),
}))

const api = vi.hoisted(() => ({
  getWidgetsApi: vi.fn(),
  createWidgetApi: vi.fn(),
  updateWidgetApi: vi.fn(),
  deleteWidgetApi: vi.fn(),
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => api,
}))

import WidgetSelector from '../widget-selector.vue'

const item = { id: 5, name: 'Open', moduleName: 'request', canEdit: true, canDelete: true }
let scope
let showCreateForm

const mountSelector = (props = {}) => {
  showCreateForm = vi.fn()
  return mount(WidgetSelector, {
    props,
    global: {
      provide: { dashboardContext: { availableModules: ['request'] } },
      stubs: buildStubs(scope, { showCreateForm }),
    },
  })
}

const attrs = (w) => w.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs

describe('WidgetSelector slots and handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    modules.value = ['request']
    scope = createScope({ ...item })
    api.getWidgetsApi.mockResolvedValue({ items: [] })
    api.createWidgetApi.mockResolvedValue({ id: 1 })
    api.updateWidgetApi.mockResolvedValue({ id: 5 })
    api.deleteWidgetApi.mockResolvedValue({})
  })

  it('fetches with nulls when no module or privacy filter is chosen', async () => {
    const wrapper = mountSelector()
    await attrs(wrapper)['fetch-fn'](10, 0)
    expect(api.getWidgetsApi).toHaveBeenCalledWith(
      { name: '', moduleName: null, privacyFilter: null },
      10,
      0
    )
  })

  it('fetches with the typed search, chosen module and privacy filter', async () => {
    const wrapper = mountSelector()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'abc')
    await wrapper
      .findComponent({ name: 'FlotoModuleSelector' })
      .vm.$emit('update:modelValue', 'asset')
    await wrapper.findComponent({ name: 'PrivacyFilter' }).vm.$emit('update:modelValue', 'mine')
    await attrs(wrapper)['fetch-fn'](5, 15)
    expect(api.getWidgetsApi).toHaveBeenCalledWith(
      { name: 'abc', moduleName: 'asset', privacyFilter: 'mine' },
      5,
      15
    )
  })

  it('treats a privacy filter of all as no filter', async () => {
    const wrapper = mountSelector()
    await wrapper.findComponent({ name: 'PrivacyFilter' }).vm.$emit('update:modelValue', 'all')
    await attrs(wrapper)['fetch-fn'](5, 0)
    expect(api.getWidgetsApi.mock.calls[0][0].privacyFilter).toBeNull()
  })

  it('refreshes on enter and creates through the add button', async () => {
    const wrapper = mountSelector()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
    expect(scope.refreshList).toHaveBeenCalledTimes(1)
    await wrapper.find('#create-widget-btn').trigger('click')
    expect(scope.create).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('All modules')
  })

  it('titles the form by whether the widget exists', () => {
    expect(mountSelector().find('[data-slot="form-header"]').text()).toBe('update_widget')
    scope = createScope({})
    expect(mountSelector().find('[data-slot="form-header"]').text()).toBe('create_widget')
  })

  it('disables the form for a widget that cannot be edited', () => {
    scope = createScope({ ...item, canEdit: false })
    const form = mountSelector().findComponent({ name: 'WidgetForm' })
    expect(form.props()).toMatchObject({ widgetType: 'widget', disabled: true })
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
      name: 'copy_of_name:Open',
    })
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(scope.edit).toHaveBeenCalledTimes(1)
    const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    await del.vm.$emit('confirm')
    expect(scope.remove).toHaveBeenCalledTimes(1)
    expect(del.classes()).not.toContain('invisible')
  })

  it('hides the delete button when the widget cannot be deleted', () => {
    scope = createScope({ ...item, canDelete: false })
    expect(mountSelector().findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain(
      'invisible'
    )
  })

  it('create and update announce the saved widget; delete forwards the payload', async () => {
    const wrapper = mountSelector()
    expect(await attrs(wrapper)['create-fn']({ name: 'n' })).toEqual({ id: 1 })
    expect(await attrs(wrapper)['update-fn']({ id: 5 })).toEqual({ id: 5 })
    expect(wrapper.emitted('item-updated')).toEqual([[{ id: 1 }], [{ id: 5 }]])
    await attrs(wrapper)['delete-fn']({ id: 9 })
    expect(api.deleteWidgetApi).toHaveBeenCalledWith({ id: 9 })
  })

  it('forwards only newly selected items', async () => {
    const wrapper = mountSelector({ defaultSelected: [1] })
    await wrapper
      .findComponent({ name: 'FlotoCrudContainer' })
      .vm.$emit('selection-change', [{ id: 1 }, { id: 2 }])
    expect(wrapper.emitted('selection-change')).toEqual([[[{ id: 2 }]]])
  })

  it('startCreate opens the create form with license-based defaults', () => {
    modules.value = []
    const wrapper = mountSelector()
    wrapper.vm.startCreate({ name: 'Preset' })
    expect(showCreateForm).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Preset', moduleName: 'asset', visulizationType: 'line' })
    )
  })
})

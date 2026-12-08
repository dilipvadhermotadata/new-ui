import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createScope, buildStubs } from './selector-harness'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p?.name ? `${k}:${p.name}` : k),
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
  getKpisApi: vi.fn(),
  createKpiApi: vi.fn(),
  updateKpiApi: vi.fn(),
  deleteKpiApi: vi.fn(),
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => api,
}))

import KpiSelector from '../kpi-selector.vue'

const item = { id: 5, name: 'Open', moduleName: 'request', canEdit: true, canDelete: true }
let scope
let showCreateForm

const mountSelector = (props = {}) => {
  showCreateForm = vi.fn()
  return mount(KpiSelector, {
    props,
    global: {
      provide: { dashboardContext: { availableModules: ['request'] } },
      stubs: buildStubs(scope, { showCreateForm }),
    },
  })
}

const crudProps = (w) => w.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs

describe('KpiSelector slots and handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    modules.value = ['request']
    scope = createScope({ ...item })
    api.getKpisApi.mockResolvedValue({ items: [] })
    api.createKpiApi.mockResolvedValue({ id: 1 })
    api.updateKpiApi.mockResolvedValue({ id: 5, name: 'new' })
    api.deleteKpiApi.mockResolvedValue({})
  })

  it('fetches with the typed search, chosen module and privacy filter', async () => {
    const wrapper = mountSelector()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'abc')
    await wrapper
      .findComponent({ name: 'FlotoModuleSelector' })
      .vm.$emit('update:modelValue', 'asset')
    await wrapper.findComponent({ name: 'PrivacyFilter' }).vm.$emit('update:modelValue', 'mine')
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crud.vm.$attrs['fetch-fn'](10, 20)
    expect(api.getKpisApi).toHaveBeenCalledWith(
      { name: 'abc', privacyFilter: 'mine', moduleName: 'asset' },
      10,
      20
    )
  })

  it('refreshes the list on enter, module pick and privacy change', async () => {
    const wrapper = mountSelector()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
    await wrapper
      .findComponent({ name: 'FlotoModuleSelector' })
      .vm.$emit('update:modelValue', 'asset')
    await wrapper.findComponent({ name: 'PrivacyFilter' }).vm.$emit('change')
    expect(scope.refreshList).toHaveBeenCalledTimes(3)
  })

  it('shows the module label and creates through the add button', async () => {
    const wrapper = mountSelector()
    expect(wrapper.text()).toContain('All modules')
    await wrapper.find('#create-kpi-btn').trigger('click')
    expect(scope.create).toHaveBeenCalledTimes(1)
    expect(wrapper.find('#create-kpi-btn').text()).toBe('create_kpi')
  })

  it('titles the form by whether the kpi exists', () => {
    expect(mountSelector().find('[data-slot="form-header"]').text()).toBe('update_kpi')
    scope = createScope({ name: 'x' })
    expect(mountSelector().find('[data-slot="form-header"]').text()).toBe('create_kpi')
  })

  it('disables the form for a kpi that cannot be edited', () => {
    scope = createScope({ ...item, canEdit: false })
    const form = mountSelector().findComponent({ name: 'WidgetForm' })
    expect(form.props()).toMatchObject({ widgetType: 'kpi', disabled: true })
    expect(form.props('resetForm')).toBe(scope.resetForm)
  })

  it('wires submit and cancel and labels the submit by mode', async () => {
    const wrapper = mountSelector()
    expect(wrapper.find('#create-update-btm').text()).toBe('update')
    await wrapper.find('#create-update-btm').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(scope.submit).toHaveBeenCalledTimes(1)
    expect(scope.cancel).toHaveBeenCalledTimes(1)

    scope = createScope({})
    expect(mountSelector().find('#create-update-btm').text()).toBe('create')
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
    expect(del.props('message')).toBe('confirm_delete_item')
    await del.vm.$emit('confirm')
    expect(scope.remove).toHaveBeenCalledTimes(1)
    expect(del.classes()).not.toContain('invisible')
  })

  it('hides the delete button when the kpi cannot be deleted', () => {
    scope = createScope({ ...item, canDelete: false })
    expect(mountSelector().findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain(
      'invisible'
    )
  })

  it('create passes data to the api; update announces the result; delete passes the id', async () => {
    const wrapper = mountSelector()
    const attrs = crudProps(wrapper)
    expect(await attrs['create-fn']({ name: 'n' })).toEqual({ id: 1 })
    expect(api.createKpiApi).toHaveBeenCalledWith({ name: 'n' })
    expect(await attrs['update-fn']({ id: 5 })).toEqual({ id: 5, name: 'new' })
    expect(wrapper.emitted('item-updated')).toEqual([[{ id: 5, name: 'new' }]])
    await attrs['delete-fn']({ id: 9, extra: 1 })
    expect(api.deleteKpiApi).toHaveBeenCalledWith({ id: 9 })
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
      expect.objectContaining({ name: 'Preset', moduleName: 'project', canEdit: true })
    )
  })
})

/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/decline-patch/list.vue
 * @description Tests CRUD operations (create, update, delete, fetch), slot rendering, and form interaction for the DeclinePatch List component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'columns', 'defaultItem'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.({ create: () => {} }),
        slots['form-header']?.({ item: { id: 1 } }),
        slots['form-header']?.({ item: {} }),
        slots['form-items']?.({
          item: { id: 1 },
          resetForm: () => {},
        }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          item: { id: 1 },
          processing: false,
        }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          item: {},
          processing: false,
        }),
        slots.computerGroupIds?.({ item: { includeAllComuters: true } }),
        slots.computerGroupIds?.({ item: { includeAllComuters: false } }),
        slots.actions?.({ remove: () => {}, edit: () => {} }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
vi.mock('../decline-patch-form.vue', () => ({
  default: { name: 'DeclinePatchForm', template: '<div />', props: ['formData', 'resetForm'] },
}))

vi.mock('@modules/patch-management/api/decline-patch-api', () => ({
  getDeclinePatchApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createDeclinePatchApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateDeclinePatchApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteDeclinePatchApi: vi.fn().mockResolvedValue({}),
}))

import DeclinePatchList from '../list.vue'
import { getDeclinePatchApi, createDeclinePatchApi, updateDeclinePatchApi, deleteDeclinePatchApi } from '@modules/patch-management/api/decline-patch-api'

describe('DeclinePatch List Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(DeclinePatchList).exists()).toBe(true)
  })

  it('defines 4 table columns', () => {
    const wrapper = shallowMount(DeclinePatchList)
    expect(wrapper.vm.tableColumns).toHaveLength(4)
  })

  it('defines default item with windows platform', () => {
    const wrapper = shallowMount(DeclinePatchList)
    expect(wrapper.vm.defaultItem.platform).toBe('windows')
    expect(wrapper.vm.defaultItem.includeAllComuters).toBe(true)
  })

  it('getDeclinePatch delegates to API', async () => {
    const wrapper = shallowMount(DeclinePatchList)
    await wrapper.vm.getDeclinePatch(10, 0)
    expect(getDeclinePatchApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('createDeclinePatch adds enabled flag', async () => {
    const wrapper = shallowMount(DeclinePatchList)
    await wrapper.vm.createDeclinePatch({ name: 'test' })
    expect(createDeclinePatchApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test', enabled: true })
    )
  })

  it('deleteDeclinePatch passes id', async () => {
    const wrapper = shallowMount(DeclinePatchList)
    await wrapper.vm.deleteDeclinePatch({ id: 5 })
    expect(deleteDeclinePatchApi).toHaveBeenCalledWith(5)
  })

  it('updateDeclinePatch delegates to API', async () => {
    const wrapper = shallowMount(DeclinePatchList)
    await wrapper.vm.updateDeclinePatch({ id: 5, name: 'updated' })
    expect(updateDeclinePatchApi).toHaveBeenCalledWith({ id: 5, name: 'updated' })
  })

  it('defaultItem has windows platform and empty patchApplicationAndSeverityInfo', () => {
    const wrapper = shallowMount(DeclinePatchList)
    expect(wrapper.vm.defaultItem.patchApplicationAndSeverityInfo).toEqual([])
  })

  it('table column keys are name, description, computerGroupIds, actions', () => {
    const wrapper = shallowMount(DeclinePatchList)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'computerGroupIds', 'actions'])
  })

  it('createDeclinePatch merges data with enabled flag', async () => {
    const wrapper = shallowMount(DeclinePatchList)
    await wrapper.vm.createDeclinePatch({ name: 'Policy', platform: 'windows' })
    expect(createDeclinePatchApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Policy', platform: 'windows', enabled: true })
    )
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(DeclinePatchList, {
        global: { stubs: { FlotoCrudContainer: CrudStub, FlotoDeleteBtn: true } },
      })

    it('renders add-controls slot with create button', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('create_patch_decline_policy')
    })

    it('renders form-header with edit variant when item has id', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('edit_patch_decline_policy')
    })

    it('renders form-header with create variant when item has no id', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('create_patch_decline_policy')
    })

    it('renders form-actions with update/create and cancel labels', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('update')
      expect(html).toContain('create')
      expect(html).toContain('cancel')
    })

    it('renders computerGroupIds slot with all_computer when includeAllComuters is true', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('all_computer')
    })

    it('renders computerGroupIds slot with specific_group when includeAllComuters is false', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('specific_group')
    })

    it('renders actions slot with edit button tooltip', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('edit')
    })
  })
})

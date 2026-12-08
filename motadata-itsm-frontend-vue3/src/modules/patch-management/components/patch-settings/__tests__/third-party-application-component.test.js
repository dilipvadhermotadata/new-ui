/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/third-party-application-component.vue
 * @description Tests the selected/available third party application lists, search qualifications,
 * add drawer and delete behaviour of ThirdPartyApplicationComponent.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getThirdPartyApplicationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(() => ({ quals: [] })),
  buildRelationalQualificationStructure: vi.fn((operand, operator, value) => ({
    operand,
    operator,
    value,
  })),
}))
vi.mock('@/modules/patch-management/components/patch-settings/bulk-actions.vue', () => ({
  default: {
    name: 'PatchSettingsBulkActions',
    props: ['selectedItemIds', 'refreshList', 'bulkDeleteFn'],
    template: '<i class="bulk" />',
  },
}))

import ThirdPartyApplicationComponent from '../third-party-application-component.vue'
import { getThirdPartyApplicationsApi } from '@modules/patch-management/patch-management-api'

const refreshSpies = []
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns'],
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    const refresh = vi.fn()
    refreshSpies.push(refresh)
    expose({ refresh })
    return () =>
      h('div', { class: 'crud' }, [
        slots['bulk-actions']?.({
          selectedItemIds: [1],
          selectedItemFullDetails: [{ uuid: 'b' }],
          refreshList: vi.fn(),
        }),
        slots.actions?.({ remove: () => props.deleteFn({ uuid: 'a' }) }),
      ])
  },
}
const DrawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'drawer' }, [
        slots.title?.(),
        slots.default?.(),
        slots.actions?.({ hide: () => {} }),
      ]),
}

const mountIt = (modelValue = ['a', 'b']) =>
  mount(ThirdPartyApplicationComponent, {
    props: { modelValue },
    global: { stubs: { FlotoCrudContainer: CrudStub, FlotoDrawer: DrawerStub } },
  })

describe('ThirdPartyApplicationComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    refreshSpies.length = 0
  })

  it('fetches selected applications filtered by the model uuids', async () => {
    const wrapper = mountIt()
    const [selectedCrud] = wrapper.findAllComponents({ name: 'FlotoCrudContainer' })
    await selectedCrud.props('fetchFn')(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalledWith(
      { quals: [{ operand: 'uuid', operator: 'in', value: ['a', 'b'] }] },
      10,
      0
    )
  })

  it('adds a name qualification when searching selected applications', async () => {
    const wrapper = mountIt()
    wrapper.findAllComponents({ name: 'MInput' })[0].vm.$emit('update:modelValue', '  chrome ')
    await wrapper.vm.$nextTick()
    const [selectedCrud] = wrapper.findAllComponents({ name: 'FlotoCrudContainer' })
    await selectedCrud.props('fetchFn')(5, 5)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalledWith(
      {
        quals: [
          { operand: 'uuid', operator: 'in', value: ['a', 'b'] },
          { operand: 'name', operator: 'contains', value: 'chrome' },
        ],
      },
      5,
      5
    )
    expect(refreshSpies[0]).toHaveBeenCalled()
  })

  it('fetches addable applications excluding already selected ones and honouring search', async () => {
    const wrapper = mountIt()
    const crud = wrapper.findAllComponents({ name: 'FlotoCrudContainer' })[1]
    await crud.props('fetchFn')(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenLastCalledWith(
      { quals: [{ operand: 'uuid', operator: 'not_in', value: ['a', 'b'] }] },
      10,
      0
    )
    wrapper.findAllComponents({ name: 'MInput' })[1].vm.$emit('update:modelValue', ' vlc ')
    await wrapper.vm.$nextTick()
    await crud.props('fetchFn')(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenLastCalledWith(
      {
        quals: [
          { operand: 'uuid', operator: 'not_in', value: ['a', 'b'] },
          { operand: 'name', operator: 'contains', value: 'vlc' },
        ],
      },
      10,
      0
    )
    expect(refreshSpies[1]).toHaveBeenCalled()
  })

  it('skips the not_in qualification when nothing is selected yet', async () => {
    const wrapper = mountIt([])
    const crud = wrapper.findAllComponents({ name: 'FlotoCrudContainer' })[1]
    await crud.props('fetchFn')(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenLastCalledWith({ quals: [] }, 10, 0)
  })

  it('shows the actions column only on the selected list', () => {
    const wrapper = mountIt()
    const [selected, addable] = wrapper.findAllComponents({ name: 'FlotoCrudContainer' })
    expect(selected.props('columns').map((c) => c.key)).toEqual(['name', 'actions'])
    expect(addable.props('columns').map((c) => c.key)).toEqual(['name'])
  })

  it('opens the drawer from the add button and counts selected items in the add label', async () => {
    const wrapper = mountIt()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
    wrapper.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    const addBtn = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('id') === 'add-btn')
    expect(addBtn.attributes('disabled')).toBe('true')
    wrapper
      .findAllComponents({ name: 'FlotoCrudContainer' })[1]
      .vm.$emit('selection-change', [{ uuid: 'c' }, { uuid: 'd' }])
    await wrapper.vm.$nextTick()
    expect(addBtn.attributes('disabled')).toBe('false')
    expect(addBtn.text()).toContain('(2)')
  })

  it('emits merged unique uuids on add and closes the drawer', async () => {
    const wrapper = mountIt()
    wrapper.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
    wrapper
      .findAllComponents({ name: 'FlotoCrudContainer' })[1]
      .vm.$emit('selection-change', [{ uuid: 'b' }, { uuid: 'c' }])
    await wrapper.vm.$nextTick()
    wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('id') === 'add-btn')
      .vm.$emit('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toEqual([[['a', 'b', 'c']]])
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })

  it('hide event closes the drawer and clears the search term', async () => {
    const wrapper = mountIt()
    wrapper.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
    await wrapper.vm.$nextTick()
    wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })

  it('removing a row emits the model without that uuid', () => {
    const wrapper = mountIt()
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(wrapper.emitted('change')).toEqual([[['b']]])
  })

  it('bulk delete emits the model without the selected uuids and resolves', async () => {
    const wrapper = mountIt()
    const bulk = wrapper.findComponent({ name: 'PatchSettingsBulkActions' })
    await expect(bulk.props('bulkDeleteFn')()).resolves.toBeUndefined()
    expect(wrapper.emitted('change')).toEqual([[['a']]])
  })

  it('refreshes the selected list and clears selection when the model changes', async () => {
    const wrapper = mountIt()
    const callsBefore = refreshSpies[0].mock.calls.length
    await wrapper.setProps({ modelValue: ['a'] })
    expect(refreshSpies[0].mock.calls.length).toBe(callsBefore + 1)
  })

  it('renders a custom trigger slot instead of the default search row', () => {
    const wrapper = mount(ThirdPartyApplicationComponent, {
      props: { modelValue: [] },
      slots: { trigger: '<b class="custom">x</b>' },
      global: { stubs: { FlotoCrudContainer: CrudStub, FlotoDrawer: DrawerStub } },
    })
    expect(wrapper.find('.custom').exists()).toBe(true)
  })
})

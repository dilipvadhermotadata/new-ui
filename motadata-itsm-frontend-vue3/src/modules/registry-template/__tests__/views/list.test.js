/**
 * Test type: Component
 * Covers: list.vue — tableColumns shape, search wires through the fetch fn,
 * delete callback hits the API.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

const searchByApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ items: [], total: 0 })
)
const deleteApiMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
const getModuleRouteMock = vi.fn(
  (module, name, args = {}) => ({
    name: `${module}${name ? `.${name}` : ''}`,
    params: args.params,
  })
)

vi.mock('../../registry-template-api', () => ({
  registryTemplateSearchByApi: searchByApiMock,
  deleteRegistryTemplateApi: deleteApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: getModuleRouteMock }),
}))

import List from '../../views/list.vue'

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns'],
  template: `
    <div class="stub-crud">
      <slot name="add-controls" :create="() => {}" :refreshList="() => {}" />
    </div>
  `,
}

const adminPageStub = {
  name: 'AdminPage',
  template: '<div class="stub-admin-page"><slot /></div>',
}

const linkStub = {
  name: 'FlotoLink',
  props: ['to'],
  template: '<a class="stub-link" :data-to-name="to && to.name"><slot /></a>',
}

const mountList = () =>
  mount(List, {
    global: {
      stubs: {
        FlotoCrudContainer: crudStub,
        AdminPage: adminPageStub,
        FlotoLink: linkStub,
      },
    },
  })

describe('RegistryTemplateList (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders inside AdminPage with FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('configures three columns: name, description, actions (with width)', () => {
    const wrapper = mountList()
    const cols = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.key)).toEqual(['name', 'description', 'actions'])
    expect(cols.find((c) => c.key === 'actions').width).toBe('120px')
  })

  it('renders an "Add registry template" link pointed at the create route', () => {
    const wrapper = mountList()
    const addLink = wrapper
      .findAllComponents({ name: 'FlotoLink' })
      .find((l) => l.attributes('id') === 'add-registry-template-btn')
    expect(addLink).toBeDefined()
    expect(getModuleRouteMock).toHaveBeenCalledWith('registry-template', 'create')
  })

  it('fetchFn calls registryTemplateSearchByApi with the current search term', async () => {
    const wrapper = mountList()
    const fetch = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')

    await fetch(20, 0)
    expect(searchByApiMock).toHaveBeenCalledWith({ name: '' }, 20, 0)
  })

  it('fetchFn passes the user-typed search term', async () => {
    const wrapper = mountList()
    const input = wrapper.findComponent({ name: 'MInput' })
    await input.vm.$emit('update:modelValue', 'foo')
    await wrapper.vm.$nextTick()

    const fetch = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetch(10, 0)
    expect(searchByApiMock).toHaveBeenCalledWith({ name: 'foo' }, 10, 0)
  })

  it('deleteFn delegates to deleteRegistryTemplateApi using the item id', async () => {
    const wrapper = mountList()
    const del = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
    await del({ id: 9 })
    expect(deleteApiMock).toHaveBeenCalledWith(9)
  })
})

// Slot-rendering crud stub — renders name, form, and actions named slots
const makeCrudSlotStub = (slotItem = {}) => ({
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'columns'],
  setup(_props, { slots }) {
    return () =>
      h('div', { class: 'stub-crud' }, [
        slots['add-controls']?.({ create: vi.fn(), refreshList: vi.fn() }),
        slots['name']?.({ item: slotItem }),
        slots['actions']?.({ item: slotItem, remove: vi.fn() }),
        slots['form']?.(),
      ])
  },
})

const mountListWithSlots = (slotItem = {}) =>
  mount(List, {
    global: {
      stubs: {
        FlotoCrudContainer: makeCrudSlotStub(slotItem),
        AdminPage: adminPageStub,
        FlotoLink: linkStub,
      },
    },
  })

describe('name slot', () => {
  it('renders item name inside a FlotoLink pointing to the edit route', () => {
    const wrapper = mountListWithSlots({ id: 5, name: 'My Template' })
    expect(wrapper.text()).toContain('My Template')
    expect(getModuleRouteMock).toHaveBeenCalledWith('registry-template', 'edit', {
      params: { id: 5 },
    })
  })
})

describe('actions slot', () => {
  it('renders an edit FlotoLink pointing to the edit route', () => {
    const wrapper = mountListWithSlots({ id: 7, name: 'Tpl' })
    expect(getModuleRouteMock).toHaveBeenCalledWith('registry-template', 'edit', {
      params: { id: 7 },
    })
  })

  it('FlotoDeleteBtn is invisible when canDelete is false', () => {
    const wrapper = mountListWithSlots({ id: 3, canDelete: false })
    expect(wrapper.html()).toContain('invisible')
  })

  it('FlotoDeleteBtn is visible when canDelete is true', () => {
    const wrapper = mountListWithSlots({ id: 3, canDelete: true })
    expect(wrapper.html()).not.toContain('invisible')
  })
})

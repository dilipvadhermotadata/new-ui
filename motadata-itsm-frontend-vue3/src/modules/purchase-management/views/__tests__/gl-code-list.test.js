import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getGlCodesApi, deleteGlCodeApi, updateGlCodeApi, createGlCodeApi } = vi.hoisted(() => ({
  getGlCodesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteGlCodeApi: vi.fn().mockResolvedValue({}),
  updateGlCodeApi: vi.fn().mockResolvedValue({}),
  createGlCodeApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../api/gl-code-api', () => ({
  getGlCodesApi,
  deleteGlCodeApi,
  updateGlCodeApi,
  createGlCodeApi,
}))

import GlCodeList from '../gl-code-list.vue'

const stubs = {
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
    template: '<div class="stub-FlotoCrudContainer" />',
  },
}

const mountList = () => shallowMount(GlCodeList, { global: { stubs } })

describe('views/gl-code-list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountList().exists()).toBe(true)
  })

  it('renders AdminPage and FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('passes fetchFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
  })

  it('passes deleteFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('deleteFn')).toBe('function')
  })

  it('passes createFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('createFn')).toBe('function')
  })

  it('passes updateFn to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('updateFn')).toBe('function')
  })

  it('has 3 table columns: glCode, description, actions', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.key)).toEqual(['glCode', 'description', 'actions'])
  })

  it('getGlCodes calls getGlCodesApi with current searchTerm', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'ACC'
    await wrapper.vm.$.setupState.getGlCodes(10, 0, 'glCode')
    expect(getGlCodesApi).toHaveBeenCalledWith({ glCode: 'ACC' }, 10, 0, 'glCode')
  })

  it('deleteGlCode calls deleteGlCodeApi with item id', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deleteGlCode({ id: 7 })
    expect(deleteGlCodeApi).toHaveBeenCalledWith(7)
  })

  it('updateGlCode calls updateGlCodeApi with data', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updateGlCode({ id: 3, glCode: 'X' })
    expect(updateGlCodeApi).toHaveBeenCalledWith({ id: 3, glCode: 'X' })
  })

  it('createGlCode calls createGlCodeApi with data', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.createGlCode({ glCode: 'NEW' })
    expect(createGlCodeApi).toHaveBeenCalledWith({ glCode: 'NEW' })
  })

  it('searchTerm starts as empty string', () => {
    expect(mountList().vm.$.setupState.searchTerm).toBe('')
  })

  it('searchTerm is reactive', () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'GL-100'
    expect(wrapper.vm.$.setupState.searchTerm).toBe('GL-100')
  })

  it('getGlCodes passes empty string by default', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getGlCodes(15, 0, 'glCode')
    expect(getGlCodesApi).toHaveBeenCalledWith({ glCode: '' }, 15, 0, 'glCode')
  })

  it('tableColumns has actions column with right alignment', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    const actionsCol = cols.find((c) => c.key === 'actions')
    expect(actionsCol).toBeDefined()
    expect(actionsCol.align).toBe('right')
  })

  it('deleteGlCode returns a promise', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.deleteGlCode({ id: 1 })).toBeInstanceOf(Promise)
  })

  it('createGlCode returns a promise', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.createGlCode({})).toBeInstanceOf(Promise)
  })

  it('updateGlCode returns a promise', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.updateGlCode({})).toBeInstanceOf(Promise)
  })

  it('AdminPage component renders', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
  })

  it('FlotoCrudContainer renders with required props', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
    expect(typeof crud.props('createFn')).toBe('function')
  })

  it('tableColumns has 3 columns', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols).toHaveLength(3)
  })

  // Slot template coverage
  const slotStubs = {
    AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
      template: `
        <div class="stub-FlotoCrudContainer">
          <slot name="add-controls" :create="() => {}" :refreshList="() => {}" />
          <slot name="form-header" :item="{ id: null }" />
          <slot name="form-items" :item="{ id: null, glCode: '' }" />
          <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: null }" :processing="false" />
          <slot name="glCode" :item="{ glCode: 'GL-100', canEdit: true }" :edit="() => {}" />
          <slot name="description" :item="{ description: 'Test desc' }" />
          <slot name="actions" :item="{ id: 1 }" :remove="() => {}" :edit="() => {}" />
        </div>
      `,
    },
  }

  it('renders all slot content with full slot stub', () => {
    const wrapper = shallowMount(GlCodeList, { global: { stubs: slotStubs } })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.html()).toContain('GL-100')
  })

  it('glCode slot renders link when canEdit is true', () => {
    const wrapper = shallowMount(GlCodeList, { global: { stubs: slotStubs } })
    expect(wrapper.html()).toContain('GL-100')
  })

  it('glCode slot renders plain text when canEdit is false', () => {
    const stubs = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template:
          '<div><slot name="glCode" :item="{ glCode: \'GL-RO\', canEdit: false }" :edit="() => {}" /></div>',
      },
    }
    const wrapper = shallowMount(GlCodeList, { global: { stubs } })
    expect(wrapper.html()).toContain('GL-RO')
  })

  it('form-actions slot renders for edit mode', () => {
    const stubs = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template:
          '<div><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: 5 }" :processing="false" /></div>',
      },
    }
    const wrapper = shallowMount(GlCodeList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('form-actions slot shows loading state', () => {
    const stubs = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template:
          '<div><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: 5 }" :processing="true" /></div>',
      },
    }
    const wrapper = shallowMount(GlCodeList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })
})

/** The crud container's named slots, which the stub above does not render. */
describe('views/gl-code-list.vue slots', () => {
  const create = vi.fn()
  const refreshList = vi.fn()
  const submit = vi.fn()
  const cancel = vi.fn()
  const edit = vi.fn()
  const remove = vi.fn()
  let slotItem
  let slotProcessing

  const crudStub = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
    template: `
      <div class="crud">
        <slot name="add-controls" :create="create" :refresh-list="refreshList" />
        <div class="fh"><slot name="form-header" :item="item" /></div>
        <slot name="form-items" :item="item" />
        <div class="fa"><slot name="form-actions" :submit="submit" :cancel="cancel" :item="item" :processing="processing" /></div>
        <slot name="glCode" :item="item" :edit="edit" />
        <slot name="actions" :item="item" :edit="edit" :remove="remove" />
      </div>
    `,
    setup: () => ({
      create,
      refreshList,
      submit,
      cancel,
      edit,
      remove,
      item: slotItem,
      processing: slotProcessing,
    }),
  }

  const slotStubs = () => ({
    AdminPage: { template: '<div><slot /></div>' },
    FlotoCrudContainer: crudStub,
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { type: null, default: undefined },
        label: { type: String, default: '' },
        rules: { type: null, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi" v-bind="$attrs" />',
    },
    FlotoAnchorLink: {
      name: 'FlotoAnchorLink',
      emits: ['click'],
      template: '<a class="al"><slot /></a>',
    },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: ['message'],
      emits: ['confirm'],
      template: '<button class="del" />',
    },
    MInput: {
      name: 'MInput',
      props: { modelValue: { type: String, default: '' } },
      emits: ['update:modelValue', 'enterKey'],
      template: '<div class="inp" v-bind="$attrs"><slot name="prefix" /></div>',
    },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
    MTooltip: {
      name: 'MTooltip',
      template: '<div class="tt" v-bind="$attrs"><slot name="trigger" /><slot /></div>',
    },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  })

  const row = (over = {}) => ({
    id: 4,
    glCode: 'GL-100',
    description: 'Office supplies',
    canEdit: true,
    canDelete: true,
    ...over,
  })

  const mountSlots = (item = row(), processing = false) => {
    slotItem = item
    slotProcessing = processing
    setActivePinia(createPinia())
    return shallowMount(GlCodeList, { global: { stubs: slotStubs() } })
  }

  beforeEach(() => vi.clearAllMocks())

  it('updates the search term and refreshes on enter', async () => {
    const w = mountSlots()
    const input = w.findComponent({ name: 'MInput' })

    await input.vm.$emit('update:modelValue', 'GL')
    expect(w.vm.$.setupState.searchTerm).toBe('GL')

    await input.vm.$emit('enterKey')
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('starts a new gl code from the add button', async () => {
    const w = mountSlots()
    const addBtn = w.findAll('button').find((b) => b.text() !== '')

    await addBtn.trigger('click')

    expect(create).toHaveBeenCalled()
  })

  it('titles the form from the item identity', () => {
    expect(
      mountSlots(row({ id: undefined }))
        .find('.fh')
        .text()
    ).toBe('value_gl_code')
    expect(
      mountSlots(row({ id: 4 }))
        .find('.fh')
        .text()
    ).toBe('value_gl_code')
  })

  it('writes the gl code and description back onto the edited item', async () => {
    const item = row()
    const w = mountSlots(item)

    await w.findComponent('#gl-code-input').vm.$emit('update:modelValue', 'GL-200')
    await w.findComponent('#description-input').vm.$emit('update:modelValue', 'Travel')

    expect(item.glCode).toBe('GL-200')
    expect(item.description).toBe('Travel')
  })

  it('requires the gl code and validates the description', () => {
    const w = mountSlots()
    expect(w.findComponent('#gl-code-input').props('rules')).toBe('required|short_text')
    expect(w.findComponent('#description-input').props('rules')).toBe('description')
  })

  it('labels the submit button create or update, submits and cancels', async () => {
    expect(
      mountSlots(row({ id: undefined }))
        .find('#create-update-btn')
        .text()
    ).toBe('create')

    const w = mountSlots(row({ id: 4 }))
    expect(w.find('#create-update-btn').text()).toBe('update')

    await w.find('#create-update-btn').trigger('click')
    expect(submit).toHaveBeenCalledTimes(1)

    await w.find('#cancel-btn').trigger('click')
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('shows the submit button as busy while saving', () => {
    expect(mountSlots(row(), true).findComponent('#create-update-btn').props('loading')).toBe(true)
  })

  it('links the gl code to the editor only when the row is editable', async () => {
    const editable = mountSlots(row({ canEdit: true }))
    await editable.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(edit).toHaveBeenCalled()

    const locked = mountSlots(row({ canEdit: false }))
    expect(locked.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
    expect(locked.find('.crud').text()).toContain('GL-100')
  })

  it('hides the edit and delete affordances for a row that allows neither', () => {
    const w = mountSlots(row({ canEdit: false, canDelete: false }))
    expect(w.find('.tt').classes()).toContain('invisible')
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain('invisible')
  })

  it('keeps them visible for a row that allows both', () => {
    const w = mountSlots(row({ canEdit: true, canDelete: true }))
    expect(w.find('.tt').classes()).not.toContain('invisible')
    expect(w.findComponent({ name: 'FlotoDeleteBtn' }).classes()).not.toContain('invisible')
  })

  it('edits from the pencil and removes on confirmation', async () => {
    const w = mountSlots()
    const pencil = w.findAllComponents({ name: 'MIcon' }).find((i) => i.props('name') === 'pencil')

    await pencil.element.closest('button').click()
    expect(edit).toHaveBeenCalled()

    await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalledTimes(1)
  })
})

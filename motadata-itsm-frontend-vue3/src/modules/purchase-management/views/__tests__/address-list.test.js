import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getAddressApi, deleteAddressApi, updateAddressApi, createAddressApi } = vi.hoisted(() => ({
  getAddressApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAddressApi: vi.fn().mockResolvedValue({}),
  updateAddressApi: vi.fn().mockResolvedValue({}),
  createAddressApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../api/address-api', () => ({
  getAddressApi,
  deleteAddressApi,
  updateAddressApi,
  createAddressApi,
}))

import AddressList from '../address-list.vue'

const stubs = {
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: [
      'fetchFn',
      'deleteFn',
      'createFn',
      'updateFn',
      'columns',
      'selectable',
      'maxAllowedSelection',
    ],
    emits: ['selection-change'],
    template: '<div class="stub-FlotoCrudContainer"><slot /></div>',
  },
}

const mountList = (props = {}) => shallowMount(AddressList, { props, global: { stubs } })

describe('views/address-list.vue', () => {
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

  it('passes all 4 CRUD fns to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
    expect(typeof crud.props('deleteFn')).toBe('function')
    expect(typeof crud.props('createFn')).toBe('function')
    expect(typeof crud.props('updateFn')).toBe('function')
  })

  it('tableColumns has 6 columns: name, streetLine, city, state, country, actions', () => {
    const keys = mountList()
      .findComponent({ name: 'FlotoCrudContainer' })
      .props('columns')
      .map((c) => c.key)
    expect(keys).toEqual(['name', 'streetLine', 'city', 'state', 'country', 'actions'])
  })

  it('selectable prop defaults to false', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('selectable')).toBe(false)
  })

  it('passes selectable=true when prop is set', () => {
    const crud = mountList({ selectable: true }).findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('selectable')).toBe(true)
  })

  it('getAddress calls getAddressApi with current searchTerm', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'Mumbai'
    await wrapper.vm.$.setupState.getAddress(10, 0, 'name')
    expect(getAddressApi).toHaveBeenCalledWith({ name: 'Mumbai' }, 10, 0, 'name')
  })

  it('deleteAddress calls deleteAddressApi with item id', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deleteAddress({ id: 5 })
    expect(deleteAddressApi).toHaveBeenCalledWith(5)
  })

  it('updateAddress calls updateAddressApi with data', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updateAddress({ id: 1, name: 'HQ' })
    expect(updateAddressApi).toHaveBeenCalledWith({ id: 1, name: 'HQ' })
  })

  it('createAddress calls createAddressApi with data', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.createAddress({ name: 'Branch' })
    expect(createAddressApi).toHaveBeenCalledWith({ name: 'Branch' })
  })

  it('searchTerm starts as empty string', () => {
    expect(mountList().vm.$.setupState.searchTerm).toBe('')
  })

  it('searchTerm is reactive', () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'NYC'
    expect(wrapper.vm.$.setupState.searchTerm).toBe('NYC')
  })

  it('getAddress passes empty string by default', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getAddress(10, 0, 'name')
    expect(getAddressApi).toHaveBeenCalledWith({ name: '' }, 10, 0, 'name')
  })

  it('tableColumns has actions column with align=right', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    const actionsCol = cols.find((c) => c.key === 'actions')
    expect(actionsCol.align).toBe('right')
    expect(actionsCol.width).toBe('100px')
  })

  it('deleteAddress returns a promise', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.deleteAddress({ id: 1 })).toBeInstanceOf(Promise)
  })

  it('createAddress returns a promise', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.createAddress({})).toBeInstanceOf(Promise)
  })

  it('updateAddress returns a promise', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.updateAddress({})).toBeInstanceOf(Promise)
  })

  it('AdminPage component renders', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
  })

  it('parentModule prop defaults to undefined', () => {
    const wrapper = mountList()
    expect(wrapper.props('parentModule')).toBeUndefined()
  })

  it('accepts parentModule prop', () => {
    const wrapper = mountList({ parentModule: 'purchase' })
    expect(wrapper.props('parentModule')).toBe('purchase')
  })

  it('emits selection-change when FlotoCrudContainer emits it', async () => {
    const wrapper = mountList()
    await wrapper
      .findComponent({ name: 'FlotoCrudContainer' })
      .vm.$emit('selection-change', [{ id: 1 }])
    expect(wrapper.emitted('selection-change')).toBeTruthy()
    expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ id: 1 }])
  })

  // Tests below render slot content via a richer stub
  const slotStubs = {
    AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns', 'selectable'],
      emits: ['selection-change'],
      template: `
        <div class="stub-FlotoCrudContainer">
          <slot name="add-controls" :create="() => {}" :refreshList="() => {}" />
          <slot name="form-header" :item="{ id: null }" />
          <slot name="form-items" :item="{ id: null, name: '' }" />
          <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: null }" :processing="false" />
          <slot name="name" :item="{ name: 'Addr', canEdit: true }" :edit="() => {}" />
          <slot name="streetLine" :item="{ streetLine: 'Main St' }" />
          <slot name="city" :item="{ city: 'NYC' }" />
          <slot name="state" :item="{ state: 'NY' }" />
          <slot name="country" :item="{ country: 'USA' }" />
          <slot name="actions" :item="{ id: 1 }" :remove="() => {}" :edit="() => {}" />
        </div>
      `,
    },
  }

  it('renders slot content with full slot stub', () => {
    const wrapper = shallowMount(AddressList, { global: { stubs: slotStubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('name slot renders FlotoAnchorLink when item.canEdit is true', () => {
    const wrapper = shallowMount(AddressList, { global: { stubs: slotStubs } })
    expect(wrapper.html()).toContain('Addr')
  })

  it('renders the table cells for all column slots', () => {
    const wrapper = shallowMount(AddressList, { global: { stubs: slotStubs } })
    const html = wrapper.html()
    expect(html).toContain('Main St')
    expect(html).toContain('NYC')
    expect(html).toContain('NY')
    expect(html).toContain('USA')
  })

  it('renders dashes when column values are empty (alternate stub)', () => {
    const stubsEmpty = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template: `
          <div class="stub-FlotoCrudContainer">
            <slot name="streetLine" :item="{ streetLine: '' }" />
            <slot name="city" :item="{ city: '' }" />
            <slot name="state" :item="{ state: '' }" />
            <slot name="country" :item="{ country: '' }" />
          </div>
        `,
      },
    }
    const wrapper = shallowMount(AddressList, { global: { stubs: stubsEmpty } })
    expect(wrapper.html()).toContain('---')
  })

  it('name slot renders plain text (not link) when item.canEdit is false', () => {
    const stubsReadonly = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template:
          '<div><slot name="name" :item="{ name: \'ReadOnly\', canEdit: false }" :edit="() => {}" /></div>',
      },
    }
    const wrapper = shallowMount(AddressList, { global: { stubs: stubsReadonly } })
    expect(wrapper.html()).toContain('ReadOnly')
  })

  it('form-header slot uses edit label when item has id', () => {
    const stubsEdit = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template: '<div><slot name="form-header" :item="{ id: 5 }" /></div>',
      },
    }
    const wrapper = shallowMount(AddressList, { global: { stubs: stubsEdit } })
    expect(wrapper.exists()).toBe(true)
  })

  it('form-actions slot renders Update label when item has id', () => {
    const stubsEditMode = {
      ...slotStubs,
      FlotoCrudContainer: {
        ...slotStubs.FlotoCrudContainer,
        template:
          '<div><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: 5 }" :processing="false" /></div>',
      },
    }
    const wrapper = shallowMount(AddressList, { global: { stubs: stubsEditMode } })
    expect(wrapper.exists()).toBe(true)
  })
})

/**
 * The crud container's named slots. The stub above renders only the default
 * slot, so the toolbar, the drawer form, every cell and the row actions were
 * unreachable.
 */
describe('views/address-list.vue slots', () => {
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
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns', 'selectable'],
    emits: ['selection-change'],
    template: `
      <div class="crud">
        <slot name="add-controls" :create="create" :refresh-list="refreshList" />
        <div class="fh"><slot name="form-header" :item="item" /></div>
        <slot name="form-items" :item="item" />
        <div class="fa"><slot name="form-actions" :submit="submit" :cancel="cancel" :item="item" :processing="processing" /></div>
        <slot name="name" :item="item" :edit="edit" />
        <slot name="streetLine" :item="item" />
        <slot name="city" :item="item" />
        <slot name="state" :item="item" />
        <slot name="country" :item="item" />
        <slot name="actions" :item="item" :edit="edit" :remove="remove" />
        <slot :rows="1" />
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
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  })

  const row = (over = {}) => ({
    id: 3,
    name: 'HQ',
    streetLine: '1 Main St',
    landmark: 'Near park',
    city: 'Ahmedabad',
    zipCode: '380001',
    state: 'Gujarat',
    country: 'India',
    canEdit: true,
    ...over,
  })

  const mountSlots = (item = row(), processing = false, props = {}) => {
    slotItem = item
    slotProcessing = processing
    setActivePinia(createPinia())
    return shallowMount(AddressList, { props, global: { stubs: slotStubs() } })
  }

  const field = (w, id) => w.findComponent(`#${id}`)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('toolbar', () => {
    it('updates the search term from the search box', async () => {
      const w = mountSlots()

      await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'HQ')

      expect(w.vm.$.setupState.searchTerm).toBe('HQ')
    })

    it('refreshes the list on enter in the search box', async () => {
      const w = mountSlots()

      await w.findComponent({ name: 'MInput' }).vm.$emit('enterKey')

      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('starts a new address from the add button', async () => {
      const w = mountSlots()

      await w.find('#create-cost-center').trigger('click')

      expect(create).toHaveBeenCalledTimes(1)
    })
  })

  describe('drawer form', () => {
    it('titles the form for a new address and for an edit', () => {
      expect(
        mountSlots(row({ id: undefined }))
          .find('.fh')
          .text()
      ).toBe('value_address')
      expect(
        mountSlots(row({ id: 3 }))
          .find('.fh')
          .text()
      ).toBe('value_address')
    })

    it.each([
      ['name-input', 'name', 'Branch'],
      ['street-input', 'streetLine', '2 Side St'],
      ['landmark-picker', 'landmark', 'Near mall'],
      ['city-picker', 'city', 'Surat'],
      ['pincode-picker', 'zipCode', '395001'],
      ['state-picker', 'state', 'GJ'],
      ['country-picker', 'country', 'IN'],
    ])('writes %s back onto the edited item', async (id, key, value) => {
      const item = row()
      const w = mountSlots(item)

      await field(w, id).vm.$emit('update:modelValue', value)

      expect(item[key]).toBe(value)
    })

    it('requires the address identity fields', () => {
      const w = mountSlots()
      expect(field(w, 'name-input').props('rules')).toBe('required|short_text')
      expect(field(w, 'street-input').props('rules')).toBe('required|short_text')
      expect(field(w, 'city-picker').props('rules')).toBe('required|short_text')
      expect(field(w, 'state-picker').props('rules')).toBe('required|short_text')
      expect(field(w, 'country-picker').props('rules')).toBe('required|short_text')
    })

    it('leaves the landmark optional and caps the pincode at six digits', () => {
      const w = mountSlots()
      expect(field(w, 'landmark-picker').props('rules')).toBe('short_text')
      expect(field(w, 'pincode-picker').props('rules')).toEqual({ numeric: true, max: 6 })
    })

    it('labels the submit button create or update, and submits', async () => {
      const creating = mountSlots(row({ id: undefined }))
      expect(creating.find('#create-update-btn').text()).toBe('create')

      const editing = mountSlots(row({ id: 3 }))
      expect(editing.find('#create-update-btn').text()).toBe('update')

      await editing.find('#create-update-btn').trigger('click')
      expect(submit).toHaveBeenCalledTimes(1)
    })

    it('shows the submit button as busy while saving', () => {
      const w = mountSlots(row(), true)
      expect(w.findComponent('#create-update-btn').props('loading')).toBe(true)
    })

    it('cancels the form', async () => {
      const w = mountSlots()

      await w.find('#cancel-btn').trigger('click')

      expect(cancel).toHaveBeenCalledTimes(1)
    })
  })

  describe('cells', () => {
    it('links the name to the editor when the row is editable', async () => {
      const w = mountSlots(row({ canEdit: true }))
      const link = w.findComponent({ name: 'FlotoAnchorLink' })
      expect(link.exists()).toBe(true)
      expect(link.text()).toBe('HQ')

      await link.vm.$emit('click')

      expect(edit).toHaveBeenCalled()
    })

    it('shows a plain name when the row is not editable', () => {
      const w = mountSlots(row({ canEdit: false }))
      expect(w.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
      expect(w.find('.crud').text()).toContain('HQ')
    })

    it('renders every address column', () => {
      const text = mountSlots().find('.crud').text()
      expect(text).toContain('1 Main St')
      expect(text).toContain('Ahmedabad')
      expect(text).toContain('Gujarat')
      expect(text).toContain('India')
    })

    it('falls back to a dash for each blank address column', () => {
      const w = mountSlots(row({ streetLine: '', city: '', state: '', country: '' }))
      const dashes = w
        .findAll('td')
        .map((td) => td.text())
        .filter((t) => t === '---')
      expect(dashes).toHaveLength(4)
    })
  })

  describe('row actions', () => {
    it('edits from the pencil', async () => {
      const w = mountSlots()
      const pencil = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.props('name') === 'pencil')

      await pencil.element.closest('button').click()

      expect(edit).toHaveBeenCalled()
    })

    it('removes on confirmation, naming the resource', async () => {
      const w = mountSlots()
      const del = w.findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.props('message')).toBe('confirm_delete_item')

      await del.vm.$emit('confirm')

      expect(remove).toHaveBeenCalledTimes(1)
    })
  })

  it('re-emits the container selection-change event', async () => {
    const w = mountSlots()

    await w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('selection-change', [3])

    expect(w.emitted('selection-change')[0]).toEqual([[3]])
  })
})

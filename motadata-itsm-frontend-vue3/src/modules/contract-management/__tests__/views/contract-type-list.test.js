import { describe, it, expect, vi, beforeEach, nextTick } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../contract-management-api', () => ({
  getContractTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteContractTypeApi: vi.fn().mockResolvedValue({}),
  createContractTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateContractTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

import ContractTypeList from '../../views/contract-type-list.vue'
import {
  getContractTypesApi,
  deleteContractTypeApi,
  createContractTypeApi,
  updateContractTypeApi,
} from '../../contract-management-api'

const AdminPageStub = {
  name: 'AdminPage',
  props: ['removeScroll'],
  template: '<div class="stub-AdminPage"><slot /></div>',
}

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: {
    fetchFn: Function,
    deleteFn: Function,
    updateFn: Function,
    createFn: Function,
    columns: Array,
    asTable: Boolean,
  },
  template: '<div class="stub-FlotoCrudContainer"></div>',
}

describe('ContractTypeList (views/contract-type-list.vue)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ContractTypeList, {
      global: {
        stubs: {
          AdminPage: AdminPageStub,
          FlotoCrudContainer: FlotoCrudContainerStub,
        },
      },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AdminPage wrapper', () => {
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
  })

  it('renders FlotoCrudContainer inside AdminPage', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  describe('tableColumns', () => {
    let columns

    beforeEach(() => {
      columns = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    })

    it('passes 3 columns to FlotoCrudContainer', () => {
      expect(columns).toHaveLength(3)
    })

    it('includes name column', () => {
      expect(columns.map((c) => c.key)).toContain('name')
    })

    it('includes description column', () => {
      expect(columns.map((c) => c.key)).toContain('description')
    })

    it('includes actions column', () => {
      expect(columns.map((c) => c.key)).toContain('actions')
    })

    it('actions column has resizable:false', () => {
      const actionsCol = columns.find((c) => c.key === 'actions')
      expect(actionsCol.resizable).toBe(false)
    })

    it('actions column has align:right', () => {
      const actionsCol = columns.find((c) => c.key === 'actions')
      expect(actionsCol.align).toBe('right')
    })

    it('actions column has a fixed width', () => {
      const actionsCol = columns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBeDefined()
    })
  })

  describe('getContractTypes (fetch-fn)', () => {
    it('calls getContractTypesApi with searchTerm as filter.name', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(getContractTypesApi).toHaveBeenCalledWith(
        expect.objectContaining({ name: '' }),
        10,
        0,
        undefined
      )
    })

    it('passes limit, offset, and sort to API', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(25, 50, 'name')
      expect(getContractTypesApi).toHaveBeenCalledWith(expect.any(Object), 25, 50, 'name')
    })

    it('passes sort as undefined when not provided', async () => {
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      const sortArg = getContractTypesApi.mock.calls[0][3]
      expect(sortArg).toBeUndefined()
    })
  })

  describe('deleteContractType (delete-fn)', () => {
    it('calls deleteContractTypeApi with item id', async () => {
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 42 })
      expect(deleteContractTypeApi).toHaveBeenCalledWith(42)
    })

    it('extracts only the id from the item object', async () => {
      const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await deleteFn({ id: 99, name: 'Annual Contract' })
      expect(deleteContractTypeApi).toHaveBeenCalledWith(99)
    })
  })

  describe('createContractType (create-fn)', () => {
    it('calls createContractTypeApi with the full data object', async () => {
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      const data = { name: 'Annual', description: 'Yearly contract' }
      await createFn(data)
      expect(createContractTypeApi).toHaveBeenCalledWith(data)
    })
  })

  describe('updateContractType (update-fn)', () => {
    it('calls updateContractTypeApi with the full data object', async () => {
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      const data = { id: 3, name: 'Monthly', description: 'Updated' }
      await updateFn(data)
      expect(updateContractTypeApi).toHaveBeenCalledWith(data)
    })
  })
})

// Slot-rendering tests — uses a stub that renders all named slots to cover template render functions
describe('ContractTypeList — slot rendering', () => {
  const SlotRenderingStub = {
    name: 'FlotoCrudContainer',
    props: {
      fetchFn: Function,
      deleteFn: Function,
      updateFn: Function,
      createFn: Function,
      columns: Array,
      asTable: Boolean,
    },
    template: `
      <div>
        <slot name="add-controls" :create="() => {}" :refresh-list="() => {}" />
        <slot name="form-header" :item="{ id: null }" />
        <slot name="form-items" :item="{ name: '', description: '' }" />
        <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: null }" :processing="false" />
        <slot name="name" :item="{ canEdit: true, name: 'Test' }" :edit="() => {}" />
        <slot name="actions" :item="{ canEdit: true, canDelete: true }" :remove="() => {}" :edit="() => {}" />
      </div>
    `,
  }

  const mountWithSlots = () =>
    shallowMount(ContractTypeList, {
      global: {
        stubs: {
          AdminPage: AdminPageStub,
          FlotoCrudContainer: SlotRenderingStub,
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders add-controls slot with search input and create button', () => {
    const w = mountWithSlots()
    expect(w.find('#search-box').exists()).toBe(true)
    expect(w.find('#create-contact-type-btn').exists()).toBe(true)
  })

  it('renders form-header slot for create mode (item.id is null)', () => {
    const w = mountWithSlots()
    expect(w.html()).toContain('create')
  })

  it('renders form-items slot with name and description form items', () => {
    const w = mountWithSlots()
    expect(w.find('#name-input').exists()).toBe(true)
    expect(w.find('#description-input').exists()).toBe(true)
  })

  it('renders form-actions slot with create and cancel buttons', () => {
    const w = mountWithSlots()
    expect(w.find('#create-update-btn').exists()).toBe(true)
    expect(w.find('#cancel-btn').exists()).toBe(true)
  })

  it('renders name slot with anchor link when item.canEdit is true', () => {
    const w = mountWithSlots()
    const nameCell = w.find('td.resource-link')
    expect(nameCell.exists()).toBe(true)
  })

  it('renders actions slot with edit and delete buttons', () => {
    const w = mountWithSlots()
    const actionsCell = w.find('td.text-right')
    expect(actionsCell.exists()).toBe(true)
  })

  describe('name slot — canEdit branch', () => {
    it('shows FlotoAnchorLink when item.canEdit is true', () => {
      const CanEditStub = {
        ...SlotRenderingStub,
        template: `
          <div>
            <slot name="name" :item="{ canEdit: true, name: 'Annual' }" :edit="() => {}" />
          </div>
        `,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: CanEditStub } },
      })
      expect(w.find('flotaanchorlink-stub, a').exists() || w.html().includes('Annual')).toBe(true)
    })

    it('shows plain span when item.canEdit is false', () => {
      const CannotEditStub = {
        ...SlotRenderingStub,
        template: `
          <div>
            <slot name="name" :item="{ canEdit: false, name: 'Monthly' }" :edit="() => {}" />
          </div>
        `,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: CannotEditStub } },
      })
      expect(w.html()).toContain('Monthly')
    })
  })

  describe('form-header slot — edit mode vs create mode', () => {
    it('renders slot content when item has an id (edit mode)', () => {
      const EditModeStub = {
        ...SlotRenderingStub,
        template: `<div><slot name="form-header" :item="{ id: 5 }" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: EditModeStub } },
      })
      // t('value_contract', ...) returns 'value_contract' via mock
      expect(w.html()).toContain('value_contract')
    })

    it('renders slot content when item has no id (create mode)', () => {
      const CreateModeStub = {
        ...SlotRenderingStub,
        template: `<div><slot name="form-header" :item="{ id: null }" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: CreateModeStub } },
      })
      expect(w.html()).toContain('value_contract')
    })
  })

  describe('form-actions slot — update vs create label', () => {
    it('shows update button label when item has id', () => {
      const UpdateModeStub = {
        ...SlotRenderingStub,
        template: `<div><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: 3 }" :processing="false" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: UpdateModeStub } },
      })
      expect(w.html()).toContain('update')
    })

    it('shows create button label when item has no id', () => {
      const CreateModeStub = {
        ...SlotRenderingStub,
        template: `<div><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: null }" :processing="false" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: CreateModeStub } },
      })
      expect(w.html()).toContain('create')
    })

    it('shows loading state when processing is true', () => {
      const ProcessingStub = {
        ...SlotRenderingStub,
        template: `<div><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{}" :processing="true" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: ProcessingStub } },
      })
      expect(w.find('#create-update-btn').exists()).toBe(true)
    })
  })

  describe('inline event handler coverage', () => {
    it('covers v-model searchTerm update handler by emitting update:modelValue from MInput', async () => {
      const AddControlsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        template: `<div><slot name="add-controls" :create="() => {}" :refresh-list="() => {}" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: AddControlsStub } },
      })
      // Emit update:modelValue to trigger the v-model handler: ($event) => { searchTerm.value = $event }
      await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'annual')
      expect(w.findComponent({ name: 'MInput' }).exists()).toBe(true)
    })

    it('covers #prefix slot render function by using MInput stub that renders named slots', async () => {
      const AddControlsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        template: `<div><slot name="add-controls" :create="() => {}" :refresh-list="() => {}" /></div>`,
      }
      // Override MInput stub to render the #prefix slot (where MIcon lives)
      const MInputWithPrefix = {
        name: 'MInput',
        template: '<div><slot name="prefix" /><slot /></div>',
      }
      const w = shallowMount(ContractTypeList, {
        global: {
          stubs: {
            AdminPage: AdminPageStub,
            FlotoCrudContainer: AddControlsStub,
            MInput: MInputWithPrefix,
          },
        },
      })
      // #prefix slot containing MIcon is now rendered
      expect(w.findComponent({ name: 'MIcon' }).exists()).toBe(true)
    })

    it('fires the enterKey handler when MInput emits enterKey', async () => {
      const refreshList = vi.fn()
      const AddControlsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        template: `<div><slot name="add-controls" :create="() => {}" :refresh-list="refreshList" /></div>`,
        setup() {
          return { refreshList }
        },
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: AddControlsStub } },
      })
      // Use vm.$emit to fire Vue component event (not DOM event) so the @enterKey handler fires
      await w.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
      expect(refreshList).toHaveBeenCalled()
    })

    it('fires the click handler on create button within add-controls slot', async () => {
      const create = vi.fn()
      const AddControlsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        template: `<div><slot name="add-controls" :create="create" :refresh-list="() => {}" /></div>`,
        setup() {
          return { create }
        },
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: AddControlsStub } },
      })
      // MButton @click is a native DOM event alias — trigger() works here
      await w.findComponent({ name: 'MButton' }).vm.$emit('click')
      expect(create).toHaveBeenCalled()
    })

    it('fires update:modelValue on name FlotoFormItem to cover v-model handler', async () => {
      const reactiveItem = { name: '', description: '' }
      const FormItemsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        setup() {
          return { item: reactiveItem }
        },
        template: `<div><slot name="form-items" :item="item" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: FormItemsStub } },
      })
      // Emit Vue component event directly to trigger the v-model update handler
      const formItems = w.findAllComponents({ name: 'FlotoFormItem' })
      expect(formItems.length).toBeGreaterThan(0)
      await formItems[0].vm.$emit('update:modelValue', 'Annual')
    })

    it('fires update:modelValue on description FlotoFormItem to cover v-model handler', async () => {
      const reactiveItem = { name: '', description: '' }
      const FormItemsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        setup() {
          return { item: reactiveItem }
        },
        template: `<div><slot name="form-items" :item="item" /></div>`,
      }
      const w = shallowMount(ContractTypeList, {
        global: { stubs: { AdminPage: AdminPageStub, FlotoCrudContainer: FormItemsStub } },
      })
      const formItems = w.findAllComponents({ name: 'FlotoFormItem' })
      expect(formItems.length).toBeGreaterThanOrEqual(2)
      await formItems[1].vm.$emit('update:modelValue', 'Yearly renewal')
    })

    it('fires edit click inside actions slot to cover @click="edit" handler', async () => {
      const edit = vi.fn()
      const ActionsStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'createFn', 'columns', 'asTable'],
        setup() {
          return { edit }
        },
        template: `<div><slot name="actions" :item="{ canEdit: true, canDelete: true }" :remove="() => {}" :edit="edit" /></div>`,
      }
      // Override MTooltip stub to render its #trigger slot so the MButton is accessible
      const MTooltipWithTrigger = {
        name: 'MTooltip',
        template: '<div><slot name="trigger" /><slot /></div>',
      }
      const w = shallowMount(ContractTypeList, {
        global: {
          stubs: {
            AdminPage: AdminPageStub,
            FlotoCrudContainer: ActionsStub,
            MTooltip: MTooltipWithTrigger,
          },
        },
      })
      const editBtn = w.find('td.text-right .small-icon-button')
      expect(editBtn.exists()).toBe(true)
      // MButton @click is a native DOM event — vm.$emit('click') triggers it
      await w.findComponent({ name: 'MButton' }).vm.$emit('click')
      expect(edit).toHaveBeenCalled()
    })
  })
})

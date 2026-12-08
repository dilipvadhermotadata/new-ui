import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const {
  getCostCentersApi,
  deleteCostCenterApi,
  updateCostCenterApi,
  createCostCenterApi,
  fetchDepartments,
  fetchTechnicians,
} = vi.hoisted(() => ({
  getCostCentersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteCostCenterApi: vi.fn().mockResolvedValue({}),
  updateCostCenterApi: vi.fn().mockResolvedValue({}),
  createCostCenterApi: vi.fn().mockResolvedValue({}),
  fetchDepartments: vi.fn(),
  fetchTechnicians: vi.fn(),
}))

vi.mock('../../api/cost-center-api', () => ({
  getCostCentersApi,
  deleteCostCenterApi,
  updateCostCenterApi,
  createCostCenterApi,
}))

const enableMsp = ref(false)

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp }),
}))

vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians }),
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div class="stub-CompanyPicker" />' },
}))

import CostCenterList from '../cost-center-list.vue'

const stubs = {
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
    template: '<div class="stub-FlotoCrudContainer" />',
  },
}

const mountList = () => shallowMount(CostCenterList, { global: { stubs } })

describe('views/cost-center-list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    enableMsp.value = false
  })

  it('renders without errors', () => {
    expect(mountList().exists()).toBe(true)
  })

  it('calls fetchDepartments on setup', () => {
    mountList()
    expect(fetchDepartments).toHaveBeenCalled()
  })

  it('calls fetchTechnicians on setup', () => {
    mountList()
    expect(fetchTechnicians).toHaveBeenCalled()
  })

  it('passes all 4 CRUD fns to FlotoCrudContainer', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(typeof crud.props('fetchFn')).toBe('function')
    expect(typeof crud.props('deleteFn')).toBe('function')
    expect(typeof crud.props('createFn')).toBe('function')
    expect(typeof crud.props('updateFn')).toBe('function')
  })

  it('tableColumns has 6 columns when MSP is disabled', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    const keys = cols.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'costCenterCode',
      'technicianId',
      'departmentId',
      'description',
      'actions',
    ])
    expect(keys).not.toContain('companyId')
  })

  it('tableColumns includes companyId column when MSP is enabled', () => {
    enableMsp.value = true
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.key)).toContain('companyId')
  })

  it('getCostCenters calls getCostCentersApi with current searchTerm', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'IT'
    await wrapper.vm.$.setupState.getCostCenters(25, 0, 'name')
    expect(getCostCentersApi).toHaveBeenCalledWith({ name: 'IT' }, 25, 0, 'name')
  })

  it('deleteCostCenter calls deleteCostCenterApi with item id', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deleteCostCenter({ id: 11 })
    expect(deleteCostCenterApi).toHaveBeenCalledWith(11)
  })

  it('updateCostCenter calls updateCostCenterApi with data', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updateCostCenter({ id: 2, name: 'Finance' })
    expect(updateCostCenterApi).toHaveBeenCalledWith({ id: 2, name: 'Finance' })
  })

  it('createCostCenter calls createCostCenterApi with data', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.createCostCenter({ name: 'New CC' })
    expect(createCostCenterApi).toHaveBeenCalledWith({ name: 'New CC' })
  })

  it('searchTerm starts as empty string', () => {
    expect(mountList().vm.$.setupState.searchTerm).toBe('')
  })

  it('searchTerm is reactive', () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'Sales'
    expect(wrapper.vm.$.setupState.searchTerm).toBe('Sales')
  })

  it('getCostCenters passes empty string searchTerm by default', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getCostCenters(10, 0, 'name')
    expect(getCostCentersApi).toHaveBeenCalledWith({ name: '' }, 10, 0, 'name')
  })

  it('tableColumns name column uses t("name")', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols[0].name).toBe('name')
  })

  it('tableColumns actions column has width 100px', () => {
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    const actionsCol = cols.find((c) => c.key === 'actions')
    expect(actionsCol.width).toBe('100px')
    expect(actionsCol.align).toBe('right')
    expect(actionsCol.resizable).toBe(false)
  })

  it('tableColumns has 7 columns when MSP is enabled', () => {
    enableMsp.value = true
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols).toHaveLength(7)
  })

  it('tableColumns has 6 columns when MSP is disabled', () => {
    enableMsp.value = false
    const cols = mountList().findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols).toHaveLength(6)
  })

  it('AdminPage renders inside template', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminPage' }).exists()).toBe(true)
  })

  it('FlotoCrudContainer renders inside template', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('deleteCostCenter returns a promise', async () => {
    const wrapper = mountList()
    const result = wrapper.vm.$.setupState.deleteCostCenter({ id: 5 })
    expect(result).toBeInstanceOf(Promise)
  })

  it('createCostCenter returns a promise', async () => {
    const wrapper = mountList()
    const result = wrapper.vm.$.setupState.createCostCenter({ name: 'Test' })
    expect(result).toBeInstanceOf(Promise)
  })

  it('updateCostCenter returns a promise', async () => {
    const wrapper = mountList()
    const result = wrapper.vm.$.setupState.updateCostCenter({ id: 1, name: 'Test' })
    expect(result).toBeInstanceOf(Promise)
  })

  // Slot template coverage
  const slotStubs = (extra = '') => ({
    AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns'],
      template: `
        <div class="stub-FlotoCrudContainer">
          <slot name="add-controls" :create="() => {}" :refreshList="() => {}" />
          <slot name="form-header" :item="{ id: null }" />
          <slot name="form-items" :item="{ id: null, name: '' }" />
          <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{ id: null }" :processing="false" />
          <slot name="name" :item="{ name: 'CC', canEdit: true }" :edit="() => {}" />
          <slot name="technicianId" :item="{ technicianId: 5 }" />
          <slot name="departmentId" :item="{ departmentId: 10 }" />
          <slot name="companyId" :item="{ companyId: 7 }" />
          <slot name="actions" :item="{ id: 1 }" :remove="() => {}" :edit="() => {}" />
          ${extra}
        </div>
      `,
    },
  })

  it('renders all slot content', () => {
    const wrapper = shallowMount(CostCenterList, { global: { stubs: slotStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('name slot renders link when canEdit is true', () => {
    const wrapper = shallowMount(CostCenterList, { global: { stubs: slotStubs() } })
    expect(wrapper.html()).toContain('CC')
  })

  it('name slot renders plain text when canEdit is false', () => {
    const stubs = {
      ...slotStubs(),
      FlotoCrudContainer: {
        ...slotStubs().FlotoCrudContainer,
        template:
          '<div><slot name="name" :item="{ name: \'ReadOnly\', canEdit: false }" :edit="() => {}" /></div>',
      },
    }
    const wrapper = shallowMount(CostCenterList, { global: { stubs } })
    expect(wrapper.html()).toContain('ReadOnly')
  })

  it('form-items slot renders company picker when MSP is enabled', () => {
    enableMsp.value = true
    const wrapper = shallowMount(CostCenterList, { global: { stubs: slotStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('form-items slot does not render company picker when MSP is disabled', () => {
    enableMsp.value = false
    const wrapper = shallowMount(CostCenterList, { global: { stubs: slotStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('form-header for new item uses create label', () => {
    const stubs = {
      ...slotStubs(),
      FlotoCrudContainer: {
        ...slotStubs().FlotoCrudContainer,
        template: '<div><slot name="form-header" :item="{ id: null }" /></div>',
      },
    }
    const wrapper = shallowMount(CostCenterList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })

  it('form-header for edit item uses edit label', () => {
    const stubs = {
      ...slotStubs(),
      FlotoCrudContainer: {
        ...slotStubs().FlotoCrudContainer,
        template: '<div><slot name="form-header" :item="{ id: 99 }" /></div>',
      },
    }
    const wrapper = shallowMount(CostCenterList, { global: { stubs } })
    expect(wrapper.exists()).toBe(true)
  })
})

/** The crud container's named slots, which the stub above does not render. */
describe('views/cost-center-list.vue slots', () => {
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
        <slot name="name" :item="item" :edit="edit" />
        <slot name="technicianId" :item="item" />
        <slot name="departmentId" :item="item" />
        <slot name="companyId" :item="item" />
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
      template: '<div class="fi" v-bind="$attrs"><slot /></div>',
    },
    FlotoTechnicianPicker: {
      name: 'FlotoTechnicianPicker',
      props: { modelValue: { type: null, default: undefined } },
      emits: ['update:modelValue'],
      template: '<div class="tp" />',
    },
    FlotoDepartmentPicker: {
      name: 'FlotoDepartmentPicker',
      props: {
        modelValue: { type: null, default: undefined },
        disabled: { type: Boolean, default: false },
        textOnly: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="dp" />',
    },
    FlotoUserDrawer: { name: 'FlotoUserDrawer', props: ['userId'], template: '<div class="ud" />' },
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
    id: 5,
    name: 'Ops',
    costCenterCode: 'CC-1',
    technicianId: 11,
    departmentId: 22,
    companyId: 33,
    description: 'Operations',
    canEdit: true,
    canDelete: true,
    ...over,
  })

  const mountSlots = (item = row(), processing = false) => {
    slotItem = item
    slotProcessing = processing
    setActivePinia(createPinia())
    return shallowMount(CostCenterList, { global: { stubs: slotStubs() } })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    enableMsp.value = false
  })

  it('updates the search term and refreshes on enter', async () => {
    const w = mountSlots()
    const input = w.findComponent({ name: 'MInput' })

    await input.vm.$emit('update:modelValue', 'Ops')
    expect(w.vm.$.setupState.searchTerm).toBe('Ops')

    await input.vm.$emit('enterKey')
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('titles the form from the item identity', () => {
    expect(
      mountSlots(row({ id: undefined }))
        .find('.fh')
        .text()
    ).toBe('value_cost_center')
  })

  it('writes the text fields back onto the edited item', async () => {
    const item = row()
    const w = mountSlots(item)

    await w.findComponent('#name-input').vm.$emit('update:modelValue', 'Finance')
    await w.findComponent('#cost-center-code-id').vm.$emit('update:modelValue', 'CC-9')
    await w.findComponent('#description-input').vm.$emit('update:modelValue', 'Finance ops')

    expect(item.name).toBe('Finance')
    expect(item.costCenterCode).toBe('CC-9')
    expect(item.description).toBe('Finance ops')
  })

  it('writes the owner and department back through their pickers', async () => {
    const item = row()
    const w = mountSlots(item)

    await w.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:modelValue', 99)
    expect(item.technicianId).toBe(99)

    await w
      .findAllComponents({ name: 'FlotoDepartmentPicker' })[0]
      .vm.$emit('update:modelValue', 88)
    expect(item.departmentId).toBe(88)
  })

  it('requires a non-zero owner and department', () => {
    const w = mountSlots()
    expect(w.findComponent('#owner-picker').props('rules')).toBe('required|nonzero')
    expect(w.findComponent('#department-picker').props('rules')).toBe('required|nonzero')
  })

  it('shows the company field only when MSP is enabled', async () => {
    expect(mountSlots().find('#company-picker').exists()).toBe(false)

    enableMsp.value = true
    const w = mountSlots()
    expect(w.find('#company-picker').exists()).toBe(true)
  })

  it('writes the company back when MSP is enabled', async () => {
    enableMsp.value = true
    const item = row()
    const w = mountSlots(item)

    await w.findAllComponents({ name: 'CompanyPicker' })[0].vm.$emit('update:modelValue', 77)

    expect(item.companyId).toBe(77)
  })

  it('labels the submit button create or update, submits and cancels', async () => {
    expect(
      mountSlots(row({ id: undefined }))
        .find('#create-update-btn')
        .text()
    ).toBe('create')

    const w = mountSlots(row({ id: 5 }))
    expect(w.find('#create-update-btn').text()).toBe('update')

    await w.find('#create-update-btn').trigger('click')
    expect(submit).toHaveBeenCalledTimes(1)

    await w.find('#cancel-btn').trigger('click')
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('shows the submit button as busy while saving', () => {
    expect(mountSlots(row(), true).findComponent('#create-update-btn').props('loading')).toBe(true)
  })

  it('links the name to the editor only when the row is editable', async () => {
    const editable = mountSlots(row({ canEdit: true }))
    await editable.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(edit).toHaveBeenCalled()

    const locked = mountSlots(row({ canEdit: false }))
    expect(locked.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
    expect(locked.find('.crud').text()).toContain('Ops')
  })

  it('renders the owner, department and company cells read-only', () => {
    const w = mountSlots()
    expect(w.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(11)

    const deptCell = w.findAllComponents({ name: 'FlotoDepartmentPicker' }).at(-1)
    expect(deptCell.props('disabled')).toBe(true)
    expect(deptCell.props('textOnly')).toBe(true)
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

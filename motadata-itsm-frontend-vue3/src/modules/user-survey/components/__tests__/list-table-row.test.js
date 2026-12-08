import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getModuleRoute = vi.fn((mod, name, opts) => ({ name, params: opts?.params }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => `dt(${val})`,
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'externalLink', 'internalLink', 'link'],
    template: '<div class="stub-ResourceListTitle">{{ name }}</div>',
  },
}))

vi.mock('@/components/data-picker/survey-status-picker.vue', () => ({
  default: {
    name: 'SurveyStatusPicker',
    props: ['modelValue', 'disabled'],
    template: '<div class="stub-SurveyStatusPicker">{{ modelValue }}</div>',
  },
}))

vi.mock('@/components/data-picker/survey-source-picker.vue', () => ({
  default: {
    name: 'SurveySourcePicker',
    props: ['modelValue', 'disabled'],
    template: '<div class="stub-SurveySourcePicker">{{ modelValue }}</div>',
  },
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    props: ['modelValue'],
    template: '<div class="stub-ServiceCatalogPicker">{{ modelValue }}</div>',
  },
}))

vi.mock('@/components/data-picker/schedule-survey-picker.vue', () => ({
  default: {
    name: 'ScheduleSurveyPicker',
    props: ['modelValue', 'placeholder'],
    emits: ['change', 'is-archived'],
    template: '<div class="stub-ScheduleSurveyPicker" />',
  },
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    props: ['modelValue'],
    template: '<div class="stub-CompanyPicker">{{ modelValue }}</div>',
  },
}))

import ListTableRow from '../list-table-row.vue'

const baseItem = {
  id: 7,
  name: 'Survey 7',
  displayName: 'Display 7',
  archived: false,
  surveyStatus: 'design',
  surveyStartDate: 1700000000000,
  surveyEndDate: 1700001000000,
  source: 'manual',
  scheduleId: 5,
  lastClosedTime: 1700100000000,
  updatedAt: 1700200000000,
  createdAt: 1700300000000,
  owner: 11,
  tags: ['urgent', 'feedback'],
  createdBy: 22,
  departmentId: 33,
  companyId: 44,
  locationId: 55,
  serviceCatalogId: 66,
}

const allColumns = [
  { key: 'name' },
  { key: 'displayName' },
  { key: 'departmentId' },
  { key: 'companyId' },
  { key: 'surveyStatus' },
  { key: 'surveyStartDate' },
  { key: 'surveyEndDate' },
  { key: 'locationId' },
  { key: 'serviceCatalogId' },
  { key: 'source' },
  { key: 'scheduleId' },
  { key: 'lastClosedTime' },
  { key: 'updatedTime' },
  { key: 'createdTime' },
  { key: 'owner' },
  { key: 'tags' },
  { key: 'createdById' },
]

const mountRow = (overrides = {}) =>
  mount(ListTableRow, {
    props: {
      index: 0,
      columnWidths: [],
      moduleName: 'user_survey',
      item: baseItem,
      selectedItemIds: [],
      activeItem: undefined,
      onRowClick: vi.fn(),
      toggleSelectItem: vi.fn(),
      update: vi.fn(),
      view: 'list',
      columns: allColumns,
      ...overrides,
    },
    global: {
      provide: {
        activeTechniciansContext: { activeTechnicians: [] },
      },
    },
  })

describe('TableListRow (list-table-row.vue)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders one <td> per provided column', () => {
    const wrapper = mountRow()
    expect(wrapper.findAll('td')).toHaveLength(allColumns.length)
  })

  it('marks the row active when item.id is in selectedItemIds', () => {
    const wrapper = mountRow({ selectedItemIds: [7] })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('marks the row active when activeItem.id matches', () => {
    const wrapper = mountRow({ activeItem: { id: 7 } })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('does NOT mark the row active when neither selected nor activeItem matches', () => {
    const wrapper = mountRow({ selectedItemIds: [99], activeItem: { id: 100 } })
    expect(wrapper.find('tr').classes()).not.toContain('active-item')
  })

  it('clicking the row calls onRowClick with item', async () => {
    const onRowClick = vi.fn()
    const wrapper = mountRow({ onRowClick })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(baseItem)
  })

  it('renders ResourceListTitle for "name" column with module-route link', () => {
    const wrapper = mountRow({ columns: [{ key: 'name' }] })
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.exists()).toBe(true)
    expect(title.props('name')).toBe('Survey 7')
    expect(getModuleRoute).toHaveBeenCalledWith('user-survey', 'view', { params: { id: 7 } })
  })

  it('renders displayName text for "displayName" column', () => {
    const wrapper = mountRow({ columns: [{ key: 'displayName' }] })
    expect(wrapper.text()).toContain('Display 7')
  })

  it('renders datetime for surveyStartDate column', () => {
    const wrapper = mountRow({ columns: [{ key: 'surveyStartDate' }] })
    expect(wrapper.text()).toContain('dt(1700000000000)')
  })

  it('renders --- when surveyEndDate is missing', () => {
    const wrapper = mountRow({
      columns: [{ key: 'surveyEndDate' }],
      item: { ...baseItem, surveyEndDate: undefined },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders --- when lastClosedTime equals 0', () => {
    const wrapper = mountRow({
      columns: [{ key: 'lastClosedTime' }],
      item: { ...baseItem, lastClosedTime: 0 },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('joins tags with comma when tags array is non-empty', () => {
    const wrapper = mountRow({ columns: [{ key: 'tags' }] })
    expect(wrapper.text()).toContain('urgent, feedback')
  })

  it('renders --- placeholder when tags is empty/missing', () => {
    const wrapper = mountRow({ columns: [{ key: 'tags' }], item: { ...baseItem, tags: [] } })
    expect(wrapper.text()).toContain('---')
  })

  it('renders --- placeholder when serviceCatalogId is missing', () => {
    const wrapper = mountRow({
      columns: [{ key: 'serviceCatalogId' }],
      item: { ...baseItem, serviceCatalogId: undefined },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders ServiceCatalogPicker only when serviceCatalogId is present', () => {
    const wrapper = mountRow({ columns: [{ key: 'serviceCatalogId' }] })
    expect(wrapper.findComponent({ name: 'ServiceCatalogPicker' }).exists()).toBe(true)
  })

  it('shows the "Column Slot Missing" fallback for unknown column keys', () => {
    const wrapper = mountRow({ columns: [{ key: 'unknownKey' }] })
    expect(wrapper.text()).toContain('Column Slot Missing')
  })

  it('declares all required props', () => {
    expect(ListTableRow.props.index.required).toBe(true)
    expect(ListTableRow.props.columnWidths.required).toBe(true)
    expect(ListTableRow.props.moduleName.required).toBe(true)
    expect(ListTableRow.props.item.required).toBe(true)
    expect(ListTableRow.props.selectedItemIds.required).toBe(true)
    expect(ListTableRow.props.onRowClick.required).toBe(true)
    expect(ListTableRow.props.update.required).toBe(true)
    expect(ListTableRow.props.columns.required).toBe(true)
    expect(ListTableRow.props.view.default).toBe('list')
  })
})

// Every picker's @change handler and the width/placeholder conditionals were
// unexercised — the pickers are never asked to emit.
describe('TableListRow — picker change handlers and conditionals', () => {
  const pickerStub = (name, extra = {}) => ({
    name,
    props: {
      modelValue: { default: undefined },
      placeholder: { type: String, default: undefined },
      ...extra,
    },
    emits: ['change', 'is-archived'],
    template: `<div class="${name}" />`,
  })

  const stubs = {
    FlotoDepartmentPicker: pickerStub('FlotoDepartmentPicker'),
    FlotoLocationPicker: pickerStub('FlotoLocationPicker'),
    FlotoTechnicianPicker: pickerStub('FlotoTechnicianPicker', {
      activeTechnicians: { type: Array, default: () => [] },
    }),
    FlotoUserDrawer: {
      name: 'FlotoUserDrawer',
      props: { userId: { default: undefined } },
      template: '<div class="FlotoUserDrawer" />',
    },
  }

  const mountWithStubs = (overrides = {}) =>
    mount(ListTableRow, {
      props: {
        index: 0,
        columnWidths: [],
        moduleName: 'user_survey',
        item: baseItem,
        selectedItemIds: [],
        activeItem: undefined,
        onRowClick: vi.fn(),
        toggleSelectItem: vi.fn(),
        update: vi.fn(),
        view: 'list',
        columns: allColumns,
        ...overrides,
      },
      global: {
        provide: { activeTechniciansContext: { activeTechnicians: [{ id: 11 }] } },
        stubs,
      },
    })

  beforeEach(() => vi.clearAllMocks())

  describe('change handlers', () => {
    it.each([
      ['departmentId', 'FlotoDepartmentPicker', 'departmentId', 99],
      ['companyId', 'CompanyPicker', 'companyId', 88],
      ['surveyStatus', 'SurveyStatusPicker', 'surveyStatus', 'closed'],
      ['locationId', 'FlotoLocationPicker', 'locationId', 77],
      ['serviceCatalogId', 'ServiceCatalogPicker', 'serviceCatalogId', 66],
      ['source', 'SurveySourcePicker', 'source', 'auto'],
      ['scheduleId', 'ScheduleSurveyPicker', 'scheduleId', 55],
      ['owner', 'FlotoTechnicianPicker', 'owner', 44],
    ])('pushes a %s change through update', async (columnKey, pickerName, field, value) => {
      const update = vi.fn()
      const wrapper = mountWithStubs({ columns: [{ key: columnKey }], update })
      await wrapper.findComponent({ name: pickerName }).vm.$emit('change', value)
      expect(update).toHaveBeenCalledWith({ id: 7, [field]: value })
    })
  })

  describe('picker configuration', () => {
    it('binds the current value to each picker', () => {
      const wrapper = mountWithStubs()
      expect(wrapper.findComponent({ name: 'FlotoDepartmentPicker' }).props('modelValue')).toBe(33)
      expect(wrapper.findComponent({ name: 'CompanyPicker' }).props('modelValue')).toBe(44)
      expect(wrapper.findComponent({ name: 'SurveyStatusPicker' }).props('modelValue')).toBe(
        'design'
      )
      expect(wrapper.findComponent({ name: 'FlotoLocationPicker' }).props('modelValue')).toBe(55)
      expect(wrapper.findComponent({ name: 'SurveySourcePicker' }).props('modelValue')).toBe(
        'manual'
      )
      expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('modelValue')).toBe(11)
    })

    it('passes the injected active technicians to the owner picker', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'owner' }] })
      expect(
        wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('activeTechnicians')
      ).toEqual([{ id: 11 }])
    })

    it('shows the creator by id', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'createdById' }] })
      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(22)
    })
  })

  describe('schedule picker placeholder', () => {
    it('shows no placeholder for a live schedule', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'scheduleId' }] })
      expect(wrapper.findComponent({ name: 'ScheduleSurveyPicker' }).props('placeholder')).toBe('')
    })

    it('falls back to --- once the schedule reports itself archived', async () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'scheduleId' }] })
      await wrapper.findComponent({ name: 'ScheduleSurveyPicker' }).vm.$emit('is-archived', true)
      expect(wrapper.findComponent({ name: 'ScheduleSurveyPicker' }).props('placeholder')).toBe(
        '---'
      )
    })

    it('falls back to --- when the survey has no schedule', () => {
      const wrapper = mountWithStubs({
        columns: [{ key: 'scheduleId' }],
        item: { ...baseItem, scheduleId: undefined },
      })
      expect(wrapper.findComponent({ name: 'ScheduleSurveyPicker' }).props('placeholder')).toBe(
        '---'
      )
    })
  })

  describe('cell layout', () => {
    it('applies a fixed width when one is configured for the column', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'displayName' }], columnWidths: [180] })
      expect(wrapper.find('td').attributes('style')).toBe('width: 180px;')
    })

    it('leaves the width unset when none is configured', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'displayName' }], columnWidths: [] })
      expect(wrapper.find('td').attributes('style')).toBeUndefined()
    })

    it('applies the column class and alignment', () => {
      const wrapper = mountWithStubs({
        columns: [{ key: 'displayName', class: 'narrow', align: 'right' }],
      })
      const td = wrapper.find('td')
      expect(td.classes()).toContain('narrow')
      expect(td.attributes('align')).toBe('right')
    })

    it('exposes the row index', () => {
      const wrapper = mountWithStubs({ index: 4, columns: [{ key: 'displayName' }] })
      expect(wrapper.find('tr').attributes('data-index')).toBe('4')
    })
  })

  describe('name column linking', () => {
    it('links a live survey internally and externally', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'name' }] })
      const title = wrapper.findComponent({ name: 'ResourceListTitle' })
      expect(title.props('externalLink')).toBe(true)
      expect(title.props('internalLink')).toBe(true)
    })

    it('drops both link modes for an archived survey', () => {
      const wrapper = mountWithStubs({
        columns: [{ key: 'name' }],
        item: { ...baseItem, archived: true },
      })
      const title = wrapper.findComponent({ name: 'ResourceListTitle' })
      expect(title.props('externalLink')).toBe(false)
      expect(title.props('internalLink')).toBe(false)
    })
  })

  describe('remaining cells', () => {
    it('renders the end date when present', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'surveyEndDate' }] })
      expect(wrapper.text()).toContain('dt(1700001000000)')
    })

    it('renders the closed, updated and created timestamps', () => {
      expect(mountWithStubs({ columns: [{ key: 'lastClosedTime' }] }).text()).toContain(
        'dt(1700100000000)'
      )
      expect(mountWithStubs({ columns: [{ key: 'updatedTime' }] }).text()).toContain(
        'dt(1700200000000)'
      )
      expect(mountWithStubs({ columns: [{ key: 'createdTime' }] }).text()).toContain(
        'dt(1700300000000)'
      )
    })

    it('titles the tags cell with the full tag list', () => {
      const wrapper = mountWithStubs({ columns: [{ key: 'tags' }] })
      expect(wrapper.find('span').attributes('title')).toBe('urgent, feedback')
    })

    it('falls back to --- when the tags field is absent entirely', () => {
      const wrapper = mountWithStubs({
        columns: [{ key: 'tags' }],
        item: { ...baseItem, tags: undefined },
      })
      expect(wrapper.text()).toContain('---')
    })
  })
})

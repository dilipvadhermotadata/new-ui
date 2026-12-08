import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))
const license = vi.hoisted(() => ({ hasProjectRequesterLicense: false }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: ref(license.hasProjectRequesterLicense),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts })),
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (ts) => `dt:${ts}` }))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="title-stub" />' },
}))

import ListTableRow from '../list-table-row.vue'

const baseItem = {
  id: 1,
  name: 'P-001',
  displayName: 'Test Project',
  projectStatus: 'open',
  priorityId: 1,
  technicianId: 5,
  archived: false,
  startDate: 1000,
  endDate: 2000,
  tags: ['tag1', 'tag2'],
}

const baseColumns = [
  { key: 'name', name: 'Name' },
  { key: 'projectStatus', name: 'Status' },
  { key: 'priorityId', name: 'Priority' },
]

const baseProps = {
  item: baseItem,
  index: 0,
  columns: baseColumns,
  selectedItemIds: [],
  toggleSelectItem: vi.fn(),
  onRowClick: vi.fn(),
  moduleName: 'project',
  update: vi.fn(),
}

describe('ListTableRow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps,
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a table row', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps,
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    expect(wrapper.find('tr').exists()).toBe(true)
  })

  it('renders checkbox', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps,
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'MCheckbox' }).exists()).toBe(true)
  })

  it('calls onRowClick when row is clicked', async () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps,
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    await wrapper.find('tr').trigger('click')
    expect(baseProps.onRowClick).toHaveBeenCalledWith(baseItem)
  })

  it('highlights row when selected', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: { ...baseProps, selectedItemIds: [1] },
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('renders ResourceListTitle for name column', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps,
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).exists()).toBe(true)
  })

  it('has default view prop as list', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: baseProps,
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
      },
    })
    expect(wrapper.props('view')).toBe('list')
  })

  describe('technicianId column', () => {
    const mountTechnicianColumn = (item = baseItem) =>
      shallowMount(ListTableRow, {
        props: { ...baseProps, item, columns: [{ key: 'technicianId', name: 'Technician' }] },
        global: {
          provide: {
            activeTechniciansContext: { activeTechnicians: [7, 8] },
          },
        },
      })

    beforeEach(() => {
      license.hasProjectRequesterLicense = false
    })

    it('renders FlotoTechnicianPicker with full-width and item bindings', () => {
      const picker = mountTechnicianColumn().findComponent({ name: 'FlotoTechnicianPicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.attributes('max-width')).toBe('100%')
      expect(picker.attributes('model-value')).toBe('5')
      expect(picker.attributes('active-technicians')).toBe('7,8')
      expect(picker.attributes()).toHaveProperty('keep-unassigned')
      expect(picker.attributes('disabled')).toBe('false')
    })

    it('renders FlotoRequesterPicker with full-width when requester license is active', () => {
      license.hasProjectRequesterLicense = true
      const wrapper = mountTechnicianColumn()
      const picker = wrapper.findComponent({ name: 'FlotoRequesterPicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.attributes('max-width')).toBe('100%')
      expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
    })

    it('disables the picker for closed projects', () => {
      const picker = mountTechnicianColumn({ ...baseItem, projectStatus: 'closed' }).findComponent({
        name: 'FlotoTechnicianPicker',
      })
      expect(picker.attributes('disabled')).toBe('true')
    })

    it('calls update with technicianId on update:model-value', () => {
      mountTechnicianColumn()
        .findComponent({ name: 'FlotoTechnicianPicker' })
        .vm.$emit('update:model-value', 9)
      expect(baseProps.update).toHaveBeenCalledWith({ id: 1, technicianId: 9 })
    })
  })
})

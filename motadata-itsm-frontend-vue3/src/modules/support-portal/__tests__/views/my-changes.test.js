import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/table/resizable-table.vue', () => ({
  default: { template: '<div><slot /></div>' },
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
  buildFlatQualificationStructure: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
vi.mock('../../support-portal-api', () => ({
  getMyChangesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    changeFindStatus: { value: () => ({ id: 1 }) },
  }),
}))
vi.mock('@state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({
    changeTypeOptions: { value: [{ text: 'Emergency', id: 99 }] },
  }),
  useChangeTypeMethods: () => ({
    fetchChangeTypes: vi.fn(),
  }),
}))
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () =>
    new Proxy({}, { get: (t, p) => (typeof p === 'symbol' ? undefined : { value: true }) }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  }),
}))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))
const mockInitTicketModule = vi.hoisted(() => vi.fn().mockResolvedValue())
vi.mock('@modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => mockInitTicketModule,
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, o) => ({ name: `${m}.${n}`, ...o })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

import MyChanges from '../../views/my-changes.vue'

describe('MyChanges', () => {
  let getMyChangesApiMock
  let buildRelationalMock
  let buildFlatMock

  beforeEach(async () => {
    vi.clearAllMocks()
    const api = await import('../../support-portal-api')
    getMyChangesApiMock = api.getMyChangesApi
    getMyChangesApiMock.mockResolvedValue({ items: [], total: 0 })
    const qual = await import('@data/qualification')
    buildRelationalMock = qual.buildRelationalQualificationStructure
    buildFlatMock = qual.buildFlatQualificationStructure
    buildFlatMock.mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyChanges, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: {
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :items="[]" /><slot name="form" /><slot name="list-items" v-bind="{items: [], update: () => {}, activateItem: () => {}}" /></div>',
          },
          FlotoPageHeader: {
            template:
              '<div><slot /><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
          },
          FlotoScrollDropdown: { template: '<div><slot /><slot name="trigger" /></div>' },
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoNoData: { template: '<div />' },
          FlotoTechnicianPicker: { template: '<div />' },
          FlotoStatusPicker: { template: '<div />' },
          FlotoPriorityPicker: { template: '<div />' },
          FlotoChangeTypePicker: { template: '<div />' },
          FlotoRiskTypePicker: { template: '<div />' },
          ResourceListTitle: { template: '<div />' },
          ResizableTable: { template: '<div><slot /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['size'] },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // Bug 51015: /cportal/asset/category is gated on asset/CI access and would reject the init
  it('initializes the change module without asset/CMDB lookups', () => {
    mountComponent()
    expect(mockInitTicketModule).toHaveBeenCalledWith('change', true, { skipAssetLookups: true })
  })

  it('has correct component name', () => {
    expect(MyChanges.name || MyChanges.__name).toBe('MyChanges')
  })

  it('renders my_changes title', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('my_changes')
  })

  describe('handleViewDetail', () => {
    it('calls router.push with correct route for a change item', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleViewDetail({ id: 42 })
      expect(mockPush).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'support-portal.view-change',
          params: { id: 42 },
        })
      )
    })

    it('passes different item ids correctly', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleViewDetail({ id: 99 })
      expect(mockPush).toHaveBeenCalledWith(
        expect.objectContaining({
          params: { id: 99 },
        })
      )
    })
  })

  describe('getMyChanges', () => {
    it('calls buildFlatQualificationStructure and getMyChangesApi', () => {
      const wrapper = mountComponent()
      wrapper.vm.getMyChanges(10, 0)
      expect(buildFlatMock).toHaveBeenCalled()
      expect(getMyChangesApiMock).toHaveBeenCalledWith(expect.anything(), 10, 0)
    })

    it('passes limit and offset to getMyChangesApi', () => {
      const wrapper = mountComponent()
      wrapper.vm.getMyChanges(25, 50)
      expect(getMyChangesApiMock).toHaveBeenCalledWith(expect.anything(), 25, 50)
    })
  })

  describe('buildSearchQualification', () => {
    it('returns empty array for all_changes', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_changes'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toEqual([])
    })

    it('calls buildRelationalQualificationStructure for all_open_changes', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_open_changes'
      wrapper.vm.buildSearchQualification()
      expect(buildRelationalMock).toHaveBeenCalledWith(
        'statusId',
        'not_in',
        expect.any(Array),
        'long',
        'db'
      )
    })

    it('calls buildRelationalQualificationStructure for all_emergency_changes', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_emergency_changes'
      wrapper.vm.buildSearchQualification()
      expect(buildRelationalMock).toHaveBeenCalledWith(
        'changeTypeId',
        'in',
        expect.any(Array),
        'long',
        'db'
      )
    })

    it('returns empty array for unknown search type', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'unknown_type'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toEqual([])
    })
  })

  describe('columns', () => {
    it('contains expected column keys', () => {
      const wrapper = mountComponent()
      const columnKeys = wrapper.vm.columns.map((c) => c.key)
      expect(columnKeys).toContain('subject')
      expect(columnKeys).toContain('createdAt')
      expect(columnKeys).toContain('assignee')
      expect(columnKeys).toContain('statusId')
      expect(columnKeys).toContain('priorityId')
      expect(columnKeys).toContain('changeTypeId')
      expect(columnKeys).toContain('riskTypeId')
      expect(columnKeys).toContain('approvalStatus')
    })
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({ default: { ANNOUNCEMENT: 'announcement' } }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: { value: 'tok' } }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: { value: '' } }),
}))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    fetchRequesterGroups: vi.fn(),
    fetchTechnicianGroups: vi.fn(),
  }),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: vi.fn((p) => `enc-${p}`) }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))

const mockGetAnnouncementsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockUpdateAnnouncementApi = vi.fn().mockResolvedValue({ id: 1 })
const mockRemoveAnnouncementApi = vi.fn().mockResolvedValue({})
const mockCreateAnnouncementApi = vi.fn().mockResolvedValue({ id: 2 })
const mockToggleEnableApi = vi.fn().mockResolvedValue({ id: 1 })
const mockExportDataApi = vi.fn().mockResolvedValue({})
const mockDownloadApi = vi.fn().mockResolvedValue({})

vi.mock('../../announcement-api', () => ({
  getAnnouncementsApi: (...a) => mockGetAnnouncementsApi(...a),
  updateAnnouncementApi: (...a) => mockUpdateAnnouncementApi(...a),
  removeAnnouncementApi: (...a) => mockRemoveAnnouncementApi(...a),
  createAnnouncementApi: (...a) => mockCreateAnnouncementApi(...a),
  toggleEnableApi: (...a) => mockToggleEnableApi(...a),
  exportDataApi: (...a) => mockExportDataApi(...a),
}))
vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: (...a) => mockDownloadApi(...a),
}))
vi.mock('../../helpers/announcement-permissions', () => ({
  SupportPortalPermissionOptions: vi.fn(() => [{ key: 'all_requester_user', text: 'All' }]),
  TechnicianPortalPermissionOptions: vi.fn(() => [{ key: 'all_technician', text: 'All Tech' }]),
}))
vi.mock('../../components/announcement-form.vue', () => ({
  default: { template: '<div />', name: 'AnnouncementForm', props: ['announcement'] },
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { template: '<div />', name: 'ExportDrawer' },
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { template: '<div />', name: 'CompanyPicker' },
}))

import AnnouncementList from '../announcement-list.vue'

function mount() {
  return shallowMount(AnnouncementList)
}

describe('AnnouncementList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('getAnnouncements calls getAnnouncementsApi with searchCriterias', async () => {
    const wrapper = mount()
    await wrapper.vm.getAnnouncements(10, 0)
    expect(mockGetAnnouncementsApi).toHaveBeenCalled()
  })

  it('updateAnnouncement calls toggleEnableApi when only id+disabled passed', async () => {
    const wrapper = mount()
    await wrapper.vm.updateAnnouncement({ id: 1, disabled: true })
    expect(mockToggleEnableApi).toHaveBeenCalledWith(1, { id: 1, disabled: true })
  })

  it('updateAnnouncement calls updateAnnouncementApi for full data', async () => {
    const wrapper = mount()
    await wrapper.vm.updateAnnouncement({ id: 1, name: 'test', description: 'desc', extra: 'val' })
    expect(mockUpdateAnnouncementApi).toHaveBeenCalled()
  })

  it('removeAnnouncement calls removeAnnouncementApi', async () => {
    const wrapper = mount()
    await wrapper.vm.removeAnnouncement({ id: 3 })
    expect(mockRemoveAnnouncementApi).toHaveBeenCalledWith({ id: 3 })
  })

  it('createAnnouncement calls createAnnouncementApi', async () => {
    const wrapper = mount()
    await wrapper.vm.createAnnouncement({ name: 'new' })
    expect(mockCreateAnnouncementApi).toHaveBeenCalledWith({ name: 'new' })
  })

  it('applyCriteria updates searchCriterias and refreshes list', () => {
    const wrapper = mount()
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [1], type: 'Flat' }, refreshList)
    expect(wrapper.vm.searchCriterias).toEqual({ quals: [1], type: 'Flat' })
    expect(refreshList).toHaveBeenCalled()
  })

  it('columns computed excludes sPortalCompanyIds when MSP disabled', () => {
    const wrapper = mount()
    const keys = wrapper.vm.columns.map((c) => c.key)
    expect(keys).not.toContain('sPortalCompanyIds')
  })

  it('columns computed has at least 7 columns', () => {
    expect(mount().vm.columns.length).toBeGreaterThanOrEqual(7)
  })

  it('handleExportSubmit calls exportDataApi', async () => {
    const wrapper = mount()
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: '',
      columns: ['name', 'startTime'],
    })
    expect(mockExportDataApi).toHaveBeenCalled()
  })

  it('handleDownloadAnnouncement calls downloadApi', async () => {
    const wrapper = mount()
    await wrapper.vm.handleDownloadAnnouncement({
      exportFormat: 'csv',
      enabled: true,
      protectedPassword: '',
    })
    expect(mockDownloadApi).toHaveBeenCalledWith('announcement', expect.any(Object))
  })

  describe('crud slots', () => {
    const scope = {
      items: [{ id: 1 }],
      item: {},
      refreshList: vi.fn(),
      create: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      update: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
      processing: false,
    }
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'defaultItem', 'columns'],
      setup(_, { slots }) {
        return () =>
          h(
            'div',
            Object.keys(slots).map((name) => h('div', { 'data-slot': name }, slots[name](scope)))
          )
      },
    }
    const TooltipStub = {
      name: 'MTooltip',
      template: '<div><slot name="trigger" /><slot /></div>',
    }
    const ExportStub = (name) => ({
      name,
      template: '<div><slot name="trigger" :open="() => {}" /></div>',
    })
    const mountSlots = (item = {}) => {
      scope.item = item
      Object.values(scope).forEach((v) => v?.mockClear?.())
      return shallowMount(AnnouncementList, {
        global: {
          stubs: {
            AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
            FlotoCrudContainer: CrudStub,
            MTooltip: TooltipStub,
            ExportDrawer: ExportStub('ExportDrawer'),
            ExportButton: ExportStub('ExportButton'),
          },
        },
      })
    }
    const slot = (wrapper, name) => wrapper.find(`[data-slot="${name}"]`)

    it('passes the api wrappers to the crud container', () => {
      const wrapper = mountSlots()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(crud.props('defaultItem')).toEqual({ sendAsEmail: false })
      expect(crud.props('columns').map((c) => c.key)).toContain('enabled')
    })

    it('add-controls shows export controls only when there are items, and create fires', async () => {
      const wrapper = mountSlots()
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ExportButton' }).exists()).toBe(true)
      const create = slot(wrapper, 'add-controls')
        .findAll('.stub-MButton')
        .find((b) => b.text() === 'create_announcement')
      await create.trigger('click')
      expect(scope.create).toHaveBeenCalled()
      scope.items = []
      const empty = mountSlots()
      expect(empty.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      scope.items = [{ id: 1 }]
    })

    it('search bar change applies criteria and refreshes the list', () => {
      const wrapper = mountSlots()
      wrapper
        .findComponent({ name: 'FlotoSearchBar' })
        .vm.$emit('change', { quals: [{ a: 1 }], type: 'Flat' })
      expect(wrapper.vm.searchCriterias.quals).toEqual([{ a: 1 }])
      expect(scope.refreshList).toHaveBeenCalled()
    })

    it.each([
      [{}, 'add'],
      [{ id: 4 }, 'edit'],
    ])('form header and actions reflect create vs edit for %j', (item, word) => {
      const wrapper = mountSlots(item)
      expect(slot(wrapper, 'form-header').text()).toBe('value_announcement')
      expect(slot(wrapper, 'form-actions').find('#add-update-btn').text()).toBe(
        item.id ? 'update' : 'add'
      )
      expect(word).toBe(item.id ? 'edit' : 'add')
    })

    it('form actions wire submit and cancel', async () => {
      const wrapper = mountSlots()
      await wrapper.find('#add-update-btn').trigger('click')
      await wrapper.find('#cancel-btn').trigger('click')
      expect(scope.submit).toHaveBeenCalled()
      expect(scope.cancel).toHaveBeenCalled()
    })

    it('renders the form items component with the announcement', () => {
      const item = { id: 2, name: 'x' }
      const wrapper = mountSlots(item)
      expect(wrapper.findComponent({ name: 'AnnouncementForm' }).props('announcement')).toEqual(
        item
      )
    })

    it('name cell links to edit and shows the name', async () => {
      const wrapper = mountSlots({ name: 'Maintenance' })
      const cell = slot(wrapper, 'name')
      expect(cell.text()).toBe('Maintenance')
      await cell.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
      expect(scope.edit).toHaveBeenCalled()
    })

    it('date cells format start and end times', () => {
      const wrapper = mountSlots({ startTime: 11, endTime: 22 })
      expect(slot(wrapper, 'startAt').text()).toBe('date-11')
      expect(slot(wrapper, 'endAt').text()).toBe('date-22')
    })

    it('permission cells show the option text or a placeholder', () => {
      const withPerm = mountSlots({
        supportPortalPermission: 'all_requester_user',
        technicianPortalPermission: 'all_technician',
      })
      expect(slot(withPerm, 'supportPortalPermission').text()).toBe('All')
      expect(slot(withPerm, 'technicianPortalPermission').text()).toBe('All Tech')
      const without = mountSlots({})
      expect(slot(without, 'supportPortalPermission').text()).toBe('---')
      expect(slot(without, 'technicianPortalPermission').text()).toBe('---')
    })

    it('company cell shows the picker only when companies are set', () => {
      const withCompanies = mountSlots({ sPortalCompanyIds: [1, 2] })
      expect(
        slot(withCompanies, 'sPortalCompanyIds').findComponent({ name: 'CompanyPicker' }).exists()
      ).toBe(true)
      const without = mountSlots({})
      expect(slot(without, 'sPortalCompanyIds').text()).toBe('---')
    })

    it('enabled switch sends the inverted value as disabled', () => {
      const wrapper = mountSlots({ id: 7, enabled: true, canEdit: true })
      slot(wrapper, 'enabled').findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
      expect(scope.update).toHaveBeenCalledWith({ id: 7, disabled: true })
    })

    it('actions cell hides edit and marks delete invisible without permissions', () => {
      const denied = mountSlots({ canEdit: false, canDelete: false })
      expect(slot(denied, 'actions').findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(
        false
      )
      expect(slot(denied, 'actions').findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain(
        'invisible'
      )
      const allowed = mountSlots({ canEdit: true, canDelete: true })
      expect(slot(allowed, 'actions').findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(
        true
      )
      const del = slot(allowed, 'actions').findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.classes()).not.toContain('invisible')
      del.vm.$emit('confirm')
      expect(scope.remove).toHaveBeenCalled()
    })
  })
})

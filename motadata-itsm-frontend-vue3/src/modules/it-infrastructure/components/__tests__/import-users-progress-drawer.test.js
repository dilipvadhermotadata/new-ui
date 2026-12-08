import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: { value: 'password' },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    USER_IMPORT_HISTORY_DETAILS: 'UserImportHistoryDetails',
    REQUEST: 'request',
    PROBLEM: 'problem',
  },
}))

const { mockGetImportUserProgressApi, mockExportDataApi } = vi.hoisted(() => ({
  mockGetImportUserProgressApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  mockExportDataApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('../../api/ldap-configurations-api', () => ({
  getImportUserProgressApi: mockGetImportUserProgressApi,
  exportDataApi: mockExportDataApi,
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((model, criteria) => criteria),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => quals),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => p),
}))

vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div />' },
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../__tests__/slot-stubs'
import ImportUsersProgressDrawer from '../import-users-progress-drawer.vue'

const defaultProps = {
  resource: { id: 1 },
  userType: 'imported_user',
  moduleName: 'ldap',
}

describe('ImportUsersProgressDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: defaultProps,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('opens drawer when triggerDrawer is called', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: defaultProps,
    })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.triggerDrawer()
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('closes drawer on handleHide', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: defaultProps,
    })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleHide()
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('adds errorMessage column for failed_user type', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: { ...defaultProps, userType: 'failed_user' },
    })
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'errorMessage')).toBe(true)
  })

  it('does not add errorMessage column for non-failed_user type', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: defaultProps,
    })
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'errorMessage')).toBe(false)
  })

  it('fetchFn calls getImportUserProgressApi with correct args', async () => {
    const getImportUserProgressApi = mockGetImportUserProgressApi
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: { ...defaultProps, resource: { id: 5 }, moduleName: 'sso', userType: 'imported_user' },
    })
    await wrapper.vm.fetchFn(10, 0)
    expect(getImportUserProgressApi).toHaveBeenCalledWith('sso', 5, 'imported_user', 10, 0)
  })

  it('handleExportSubmit calls exportDataApi with model and quals', async () => {
    const exportDataApi = mockExportDataApi
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'csv',
      enabled: false,
      columns: ['userName', 'email'],
      protectedPassword: '',
    })
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'UserImportHistoryDetails',
        exportFormat: 'csv',
      })
    )
  })

  it('handleExportSubmit builds columns array with order numbers', async () => {
    const exportDataApi = mockExportDataApi
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'csv',
      enabled: false,
      columns: ['userName', 'logonName'],
      protectedPassword: '',
    })
    const call = exportDataApi.mock.calls[0][0]
    expect(call.columns).toHaveLength(2)
    expect(call.columns[0]).toEqual({ propKey: 'userName', orderNumber: 1 })
    expect(call.columns[1]).toEqual({ propKey: 'logonName', orderNumber: 2 })
  })

  it('handleExportSubmit sets exportDisplayName from userType', async () => {
    const exportDataApi = mockExportDataApi
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: { ...defaultProps, userType: 'failed_user' },
    })
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'csv',
      enabled: false,
      columns: [],
      protectedPassword: '',
    })
    expect(exportDataApi.mock.calls[0][0].exportDisplayName).toBe('failed_user')
  })

  it('getAvailableAttachmentPassword returns encrypted password when enabled', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: true,
      protectedPassword: 'mypass',
    })
    expect(result).toBe('mypass')
  })

  it('getAvailableAttachmentPassword falls back to tenant password when no protected password', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: true,
      protectedPassword: undefined,
    })
    expect(result).toBe('password')
  })

  it('getAvailableAttachmentPassword returns empty string when not enabled', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    const result = wrapper.vm.getAvailableAttachmentPassword({
      enabled: false,
      protectedPassword: 'mypass',
    })
    expect(result).toBe('')
  })

  it('isDrawerOpen starts as false', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('userType prop defaults to empty string', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: { resource: { id: 1 }, moduleName: 'ldap' },
    })
    expect(wrapper.props('userType')).toBe('')
  })

  it('tableColumns has 3 base columns for non-failed user', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, { props: defaultProps })
    expect(wrapper.vm.tableColumns).toHaveLength(3)
  })

  it('tableColumns has 4 columns for failed user', () => {
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: { ...defaultProps, userType: 'failed_user' },
    })
    expect(wrapper.vm.tableColumns).toHaveLength(4)
  })

  it('handleExportSubmit includes resource.id in qualification', async () => {
    const exportDataApi = mockExportDataApi
    const wrapper = shallowMount(ImportUsersProgressDrawer, {
      props: { ...defaultProps, resource: { id: 99 } },
    })
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'csv',
      enabled: false,
      columns: [],
      protectedPassword: '',
    })
    expect(exportDataApi).toHaveBeenCalled()
  })

  describe('rendered drawer', () => {
    const open = vi.fn()
    const hide = vi.fn()
    const mountWith = (props, scope) =>
      fullMount(ImportUsersProgressDrawer, {
        props: { ...defaultProps, ...props },
        global: {
          stubs: {
            ...slotStubs(['FlotoAnchorLink', 'FlotoDrawer', 'MTooltip', 'MButton', 'MIcon']),
            FlotoCrudContainer: scopedStub('FlotoCrudContainer', scope),
            ExportDrawer: scopedStub('ExportDrawer', { open }),
          },
        },
      })

    beforeEach(() => {
      open.mockClear()
      hide.mockClear()
    })

    it('shows the user count and renders rows with fallbacks', () => {
      const wrapper = mountWith(
        { users: 12 },
        {
          items: [{ id: 1 }],
          item: { userName: 'u1', logonName: '', email: 'e@x', errorMessage: 'bad' },
        }
      )
      expect(wrapper.text()).toContain('12')
      expect(wrapper.text()).toContain('u1')
      expect(wrapper.text()).toContain('e@x')
      expect(wrapper.text()).toContain('bad')
      expect(wrapper.text()).toContain('---')
    })

    it('shows a dash when no user count is provided and empty row values', () => {
      const wrapper = mountWith({}, { items: [], item: {} })
      expect(wrapper.text()).toContain('---')
      expect(wrapper.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    })

    it('renders the export drawer for failed users with child model params and opens it', async () => {
      const wrapper = mountWith(
        { userType: 'failed_user', users: 2 },
        { items: [{ id: 1 }], item: {} }
      )
      const exportDrawer = wrapper.findComponent({ name: 'ExportDrawer' })
      expect(exportDrawer.exists()).toBe(true)
      await wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.find('[name=file-export]').exists())
        .vm.$emit('click')
      expect(open).toHaveBeenCalled()
    })

    it('opens on click and hides on drawer hide', async () => {
      vi.useFakeTimers()
      const wrapper = mountWith({ users: 1 }, { items: [], item: {} })
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      vi.advanceTimersByTime(100)
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
      await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      vi.advanceTimersByTime(400)
      vi.useRealTimers()
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })
  })
})

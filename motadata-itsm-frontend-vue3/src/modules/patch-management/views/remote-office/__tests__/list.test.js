/**
 * @testType Component
 * @covers src/modules/patch-management/views/remote-office/list.vue
 * @description Tests the RemoteOffice list view including CRUD slot rendering, drawer-based form
 * open/close, column display, and create/update/delete API integration.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const DrawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'drawer' }, [
        slots.title?.(),
        slots.trigger?.(),
        slots.default?.(),
        slots.actions?.({ hide: () => {} }),
      ])
  },
}
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'columns', 'defaultItem'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.({ create: () => {} }),
        slots['form-header']?.({ item: { id: 1 } }),
        slots['form-header']?.({ item: {} }),
        slots['form-items']?.({ item: {}, resetForm: () => {} }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          item: { id: 1 },
          processing: false,
        }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          item: {},
          processing: false,
        }),
        slots.name?.({ item: { name: 'office-a' }, edit: () => {} }),
        slots.name?.({ item: {}, edit: () => {} }),
        slots.port?.({ item: { port: 8080 } }),
        slots.port?.({ item: {} }),
        slots.computerIds?.({ item: { id: 1, computerIds: [1, 2] } }),
        slots.computerIds?.({ item: { id: 2, computerIds: [] } }),
        slots.fileServerId?.({ item: { fileServerId: 1 } }),
        slots.proxyConfigId?.({ item: { proxyConfigId: 5 } }),
        slots.proxyConfigId?.({ item: {} }),
        slots.actions?.({
          item: { updatebleOob: true, deleteableOob: true },
          remove: () => {},
          edit: () => {},
        }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
// Hoisted so the spy survives across useNotifications() calls and can be asserted.
const { mockErrorNotification } = vi.hoisted(() => ({ mockErrorNotification: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: mockErrorNotification,
  }),
}))
vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((obj) => JSON.parse(JSON.stringify(obj))),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn(() => ({ quals: [] })),
}))
vi.mock('@components/item-selection-list/computer-list.vue', () => ({
  default: {
    name: 'ComputerList',
    template: '<div />',
    props: {
      ids: null,
      fetchFn: null,
      searchable: Boolean,
      showAgentId: Boolean,
      showLastSyncDate: Boolean,
      showEndpointGroup: Boolean,
    },
  },
}))
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoveryAgentsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('../remote-office-form.vue', () => ({
  default: { name: 'RemoteOfficeForm', template: '<div />', props: ['formData', 'resetForm'] },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />', props: ['modelValue'] },
}))

vi.mock('./../../../api/remote-office-api', () => ({
  getRemoteOfficesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateRemoteOfficesApi: vi.fn().mockResolvedValue({ id: 1 }),
  createRemoteOfficeApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteRemoteOfficeApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getFileServerListApi: vi.fn().mockResolvedValue({ items: [{ id: 1, name: 'FS1' }], total: 1 }),
}))

import RemoteOfficeList from '../list.vue'
import {
  getRemoteOfficesApi,
  updateRemoteOfficesApi,
  createRemoteOfficeApi,
  deleteRemoteOfficeApi,
} from './../../../api/remote-office-api'

describe('RemoteOffice List Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(RemoteOfficeList).exists()).toBe(true)
  })

  it('defines 5 table columns', () => {
    const wrapper = shallowMount(RemoteOfficeList)
    expect(wrapper.vm.tableColumns).toHaveLength(5)
  })

  it('getRemoteOffices delegates to API', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    await wrapper.vm.getRemoteOffices(10, 0)
    expect(getRemoteOfficesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('createRemoteOffice rejects when no computerIds', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    await expect(wrapper.vm.createRemoteOffice({ computerIds: [] })).rejects.toThrow()
  })

  // Bug 43057: the validation toast must say Endpoint, matching the column
  // header and drawer title on this same screen.
  it('createRemoteOffice surfaces the endpoint-worded validation toast', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    await expect(wrapper.vm.createRemoteOffice({ computerIds: [] })).rejects.toThrow()
    expect(mockErrorNotification).toHaveBeenCalledWith({
      message: 'managed_endpoint_field_is_required',
    })
  })

  it('createRemoteOffice calls API when computerIds exist', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    // Mock listRef to avoid refresh error
    wrapper.vm.listRef = { refresh: vi.fn() }
    await wrapper.vm.createRemoteOffice({ computerIds: [1] })
    expect(createRemoteOfficeApi).toHaveBeenCalledWith({ computerIds: [1] })
  })

  it('deleteRemoteOffice delegates to API', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    // Mock listRef to avoid refresh error
    wrapper.vm.listRef = { refresh: vi.fn() }
    await wrapper.vm.deleteRemoteOffice({ id: 5 })
    expect(deleteRemoteOfficeApi).toHaveBeenCalledWith(5)
  })

  it('getFileServerName returns --- for unknown id', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getFileServerName(999)).toBe('---')
  })

  it('fetches file server list on created', async () => {
    const { getFileServerListApi } = await import('@modules/patch-management/patch-management-api')
    shallowMount(RemoteOfficeList)
    expect(getFileServerListApi).toHaveBeenCalled()
  })

  it('getFileServerName returns name for known id', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    await flushPromises()
    expect(wrapper.vm.getFileServerName(1)).toBe('FS1')
  })

  it('updateRemoteOffices calls API and refreshes', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    wrapper.vm.listRef = { refresh: vi.fn() }
    await wrapper.vm.updateRemoteOffices({ id: 1, name: 'Updated' })
    expect(updateRemoteOfficesApi).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
    expect(wrapper.vm.listRef.refresh).toHaveBeenCalled()
  })

  it('defaultItem has empty computerIds', () => {
    const wrapper = shallowMount(RemoteOfficeList)
    expect(wrapper.vm.defaultItem).toEqual({ computerIds: [] })
  })

  it('currentSelectedItemId is initially null', () => {
    const wrapper = shallowMount(RemoteOfficeList)
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })

  it('fetchComputers builds qualifications and calls discovery API', async () => {
    const wrapper = shallowMount(RemoteOfficeList)
    const { getDiscoveryAgentsApi } =
      await import('@modules/asset-management/api/discovery-agents-api')
    const { buildRelationalQualificationStructure } = await import('@data/qualification')
    await wrapper.vm.fetchComputers({ ids: [1, 2] }, { quals: [] }, 10, 0)
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'id',
      'in',
      [1, 2],
      'long',
      'db'
    )
    expect(getDiscoveryAgentsApi).toHaveBeenCalled()
  })

  describe('slot rendering', () => {
    const mountWithSlots = async () => {
      const wrapper = mount(RemoteOfficeList, {
        global: {
          stubs: {
            FlotoCrudContainer: CrudStub,
            FlotoDrawer: DrawerStub,
            FlotoDeleteBtn: true,
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    it('renders add-controls create button', async () => {
      expect((await mountWithSlots()).html()).toContain('create_remote_office')
    })

    it('renders form-header with edit / create variants', async () => {
      expect((await mountWithSlots()).html()).toContain('value_remote_office')
    })

    it('renders name slot with value and fallback', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('office-a')
      expect(html).toContain('---')
    })

    it('renders computerIds slot with drawer counts', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('managed_endpoint')
      expect(html).not.toContain('managed_computer')
    })

    it('renders fileServerId slot resolving known server name', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('FS1')
    })

    it('renders proxyConfigId slot with picker and fallback', async () => {
      const html = (await mountWithSlots()).html()
      expect(html).toContain('---')
    })

    it('renders actions slot with edit tooltip', async () => {
      expect((await mountWithSlots()).html()).toContain('edit')
    })

    // Improvement 47562
    it('shows a searchable managed endpoint list with the Last Sync Date column', async () => {
      const list = (await mountWithSlots()).findComponent({ name: 'ComputerList' })
      expect(list.props('showLastSyncDate')).toBe(true)
      expect(list.props('searchable')).toBe(true)
    })

    it('shows Agent ID and Endpoint Group in the managed endpoint drawer', async () => {
      const list = (await mountWithSlots()).findComponent({ name: 'ComputerList' })
      expect(list.props('showAgentId')).toBe(true)
      expect(list.props('showEndpointGroup')).toBe(true)
    })
  })
})

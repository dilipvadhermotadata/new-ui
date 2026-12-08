/**
 * @testType Component
 * @covers src/modules/patch-management/views/remote-office/remote-office-form.vue
 * @description Tests the RemoteOfficeForm component including field bindings, computer list/drawer
 * integration, proxy server picker binding, and form data emit behavior.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    // Echo interpolated params so `add_value` assertions can prove the noun
    // actually reaches the {value} placeholder rather than being dropped.
    t: (key, named) => (named && named.value ? `${key}:${named.value}` : key),
    tc: (key) => key,
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))
vi.mock('@/constants', () => ({
  default: { REMOTE_OFFICE: 'remote_office' },
}))
vi.mock('@components/item-creation-forms/add-computer-drawer.vue', () => ({
  default: {
    name: 'AddComputerDrawer',
    template: '<div><slot name="trigger" /></div>',
    props: {
      hiddenColumns: null,
      excludedIds: null,
      moduleName: null,
      showLastSyncDate: Boolean,
      showEndpointGroup: Boolean,
    },
  },
}))
vi.mock('@components/item-selection-list/computer-list.vue', () => ({
  default: {
    name: 'ComputerList',
    template:
      '<div class="stub-ComputerList"><slot name="bulk-actions" :selectedItemIds="[10]" /></div>',
    props: {
      ids: null,
      selectable: Boolean,
      allowBulkAction: Boolean,
      showAgentId: Boolean,
      showEndpointGroup: Boolean,
      hasActions: Boolean,
      deleteFn: null,
      fetchFn: null,
      hiddenColumns: null,
      itemLabel: null,
      searchable: Boolean,
      showLastSyncDate: Boolean,
    },
  },
}))
vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template: '<div><slot name="delete" :hide="() => {}" /></div>',
    props: { actions: null },
  },
}))
vi.mock('@modules/asset-management/components/endpoint-scope/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />', props: { bulkDeleteItems: null } },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () =>
  bindingStub('ProxyServerPicker', ['modelValue', 'asInput', 'searchable', 'placeholder', 'types'])
)
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoveryAgentsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('lodash/cloneDeep', () => ({ default: (obj) => JSON.parse(JSON.stringify(obj)) }))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: (...args) => ({ type: 'flat', args }),
  buildRelationalQualificationStructure: (...args) => ({ type: 'relational', args }),
}))
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getFileServerListApi: vi.fn().mockResolvedValue({ items: [{ id: 1, name: 'FS1' }] }),
}))

import RemoteOfficeForm from '../remote-office-form.vue'
import { getFileServerListApi } from '@modules/patch-management/patch-management-api'

describe('RemoteOfficeForm Component', () => {
  const defaultProps = {
    formData: {
      name: '',
      description: '',
      proxyConfigId: null,
      fileServerId: null,
      computerIds: [1, 2],
    },
    resetForm: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(RemoteOfficeForm, { props: defaultProps }).exists()).toBe(true)
  })

  it('fetches file server list on created', async () => {
    shallowMount(RemoteOfficeForm, { props: defaultProps })
    await flushPromises()
    expect(getFileServerListApi).toHaveBeenCalled()
  })

  it('maps file server list to options', async () => {
    const wrapper = shallowMount(RemoteOfficeForm, { props: defaultProps })
    await flushPromises()
    expect(wrapper.vm.fileServerOptions).toEqual([
      expect.objectContaining({ text: 'FS1', value: 1 }),
    ])
  })

  it('handleDelete removes computer id from formData', async () => {
    const formData = { name: '', computerIds: [1, 2, 3] }
    const wrapper = shallowMount(RemoteOfficeForm, { props: { formData, resetForm: vi.fn() } })
    await wrapper.vm.handleDelete({ id: 2 })
    expect(formData.computerIds).toEqual([1, 3])
  })

  it('handleComputerUpdate sets computerIds and increments renderCount', () => {
    const formData = { name: '', computerIds: [] }
    const wrapper = shallowMount(RemoteOfficeForm, { props: { formData, resetForm: vi.fn() } })
    const initialCount = wrapper.vm.renderCount
    wrapper.vm.handleComputerUpdate([5, 6])
    expect(formData.computerIds).toEqual([5, 6])
    expect(wrapper.vm.renderCount).toBe(initialCount + 1)
  })

  it('handleComputerIdUpdate calls resetForm with updated ids', () => {
    const resetForm = vi.fn()
    const formData = { name: 'test', computerIds: [1, 2] }
    const wrapper = shallowMount(RemoteOfficeForm, { props: { formData, resetForm } })
    wrapper.vm.handleComputerIdUpdate([3, 4])
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test', computerIds: [3, 4] })
    )
  })

  it('getSelectedComputers builds qualifications and calls API', async () => {
    const { getDiscoveryAgentsApi } =
      await import('@modules/asset-management/api/discovery-agents-api')
    const wrapper = shallowMount(RemoteOfficeForm, { props: defaultProps })
    await wrapper.vm.getSelectedComputers({ ids: [1, 2] }, { quals: [] }, 10, 0)
    expect(getDiscoveryAgentsApi).toHaveBeenCalled()
  })

  it('handleDelete with single computerIds results in empty array', async () => {
    const formData = { name: '', computerIds: [1] }
    const wrapper = shallowMount(RemoteOfficeForm, { props: { formData, resetForm: vi.fn() } })
    await wrapper.vm.handleDelete({ id: 1 })
    expect(formData.computerIds).toEqual([])
  })

  it('isAddDrawerOpen is initially false', () => {
    const wrapper = shallowMount(RemoteOfficeForm, { props: defaultProps })
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('fileServerOptions returns empty array when no items', async () => {
    getFileServerListApi.mockResolvedValueOnce({ items: [] })
    const wrapper = shallowMount(RemoteOfficeForm, { props: defaultProps })
    await flushPromises()
    expect(wrapper.vm.fileServerOptions).toEqual([])
  })

  describe('template binding keys', () => {
    const mountForBindings = () =>
      mount(RemoteOfficeForm, {
        props: {
          formData: {
            name: 'Office-A',
            description: 'Desc',
            proxyConfigId: 42,
            fileServerId: 1,
            computerIds: [10, 20],
          },
          resetForm: vi.fn(),
        },
        global: {
          stubs: {
            FlotoDropdownPicker: bindingStubComponent('FlotoDropdownPicker', ['modelValue']),
          },
        },
      })

    it('binds formData.proxyConfigId to ProxyServerPicker', async () => {
      const wrapper = mountForBindings()
      await flushPromises()
      expectBound(wrapper, 'ProxyServerPicker', 'modelValue', 42)
    })

    it('binds formData.fileServerId to FlotoDropdownPicker', async () => {
      const wrapper = mountForBindings()
      await flushPromises()
      expectBound(wrapper, 'FlotoDropdownPicker', 'modelValue', 1)
    })
  })

  // Computer→Endpoint rename: this form shows both the drawer trigger
  // ("Add Endpoints", composed via add_value) and the selected-list heading
  // (the managed_endpoint key).
  describe('endpoint terminology', () => {
    const mountForText = () =>
      mount(RemoteOfficeForm, {
        props: {
          formData: {
            name: 'Office-A',
            description: 'Desc',
            proxyConfigId: 42,
            fileServerId: 1,
            computerIds: [10, 20],
          },
          resetForm: vi.fn(),
        },
      })

    it('renders the "Add Endpoints" drawer trigger', async () => {
      const wrapper = mountForText()
      await flushPromises()
      expect(wrapper.text()).toContain('add_value:endpoint')
      expect(wrapper.text()).not.toContain('add_computer')
    })

    it('renders the managed_endpoint list heading', async () => {
      const wrapper = mountForText()
      await flushPromises()
      expect(wrapper.find('h4').text()).toBe('managed_endpoint')
    })

    // The row delete button lives inside ComputerList, so the noun has to be
    // handed down — otherwise it says "Delete Computer?" under this heading.
    it('tells the selected list to word its delete confirmation as endpoint', async () => {
      const wrapper = mountForText()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ComputerList' }).props('itemLabel')).toBe('endpoint')
    })

    // Improvement 47562
    it('shows Last Sync Date in Add Endpoint and a searchable Managed Endpoint list', async () => {
      const wrapper = mountForText()
      await flushPromises()
      const managed = wrapper.findComponent({ name: 'ComputerList' })
      expect(wrapper.findComponent({ name: 'AddComputerDrawer' }).props('showLastSyncDate')).toBe(
        true
      )
      expect(managed.props('showLastSyncDate')).toBe(true)
      expect(managed.props('searchable')).toBe(true)
    })

    it('shows the Endpoint Group column and filter in the Add Endpoints drawer', async () => {
      const wrapper = mountForText()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'AddComputerDrawer' }).props('showEndpointGroup')).toBe(
        true
      )
    })

    it('adds Agent ID and Endpoint Group columns to the Managed Endpoint list', async () => {
      const wrapper = mountForText()
      await flushPromises()
      const managed = wrapper.findComponent({ name: 'ComputerList' })
      expect(managed.props('showAgentId')).toBe(true)
      expect(managed.props('showEndpointGroup')).toBe(true)
    })

    it('makes the Managed Endpoint list selectable with a bulk Remove action', async () => {
      const wrapper = mountForText()
      await flushPromises()
      const managed = wrapper.findComponent({ name: 'ComputerList' })
      expect(managed.props('selectable')).toBe(true)
      expect(managed.props('allowBulkAction')).toBe(true)
      expect(wrapper.findComponent({ name: 'BulkActionMenu' }).props('actions')).toEqual(['delete'])
    })

    it('confirming the menu Remove drops the selected endpoints', async () => {
      const wrapper = mountForText()
      await flushPromises()
      await wrapper.findComponent({ name: 'Delete' }).props('bulkDeleteItems')()
      expect(wrapper.props('formData').computerIds).toEqual([20])
    })

    it('bulk Remove drops only the selected endpoints and remounts the list', () => {
      const wrapper = mountForText()
      const before = wrapper.vm.renderCount
      wrapper.vm.handleBulkRemove([10])
      expect(wrapper.props('formData').computerIds).toEqual([20])
      expect(wrapper.vm.renderCount).toBe(before + 1)
    })
  })
})

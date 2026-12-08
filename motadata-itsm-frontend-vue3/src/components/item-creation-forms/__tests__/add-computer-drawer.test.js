import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    // Echo interpolated params so assertions can prove the noun actually reaches
    // the placeholder ({value} on add_value, {item} on confirm_remove_item)
    // rather than being dropped or left as the legacy wording.
    t: (k, named) =>
      named && typeof named === 'object' ? `${k}:${Object.values(named).join(',')}` : k,
    tc: (k) => k,
  }),
}))

vi.mock('@components/item-selection-list/computer-list.vue', () => ({
  default: {
    name: 'ComputerList',
    template:
      '<div class="stub-ComputerList"><slot name="bulk-actions" :selectedItemIds="[1]" :refreshList="() => {}" :toggleSelectAll="() => {}" /></div>',
    props: {
      allowBulkAction: null,
      fetchFn: null,
      hiddenColumns: null,
      showAgentId: { type: Boolean, default: false },
      showLastSyncDate: { type: Boolean, default: false },
      showEndpointGroup: { type: Boolean, default: false },
      excludeSearchParams: null,
      importFilterType: null,
      searchable: null,
      selectable: null,
      scrollable: null,
      disableRoute: { type: Boolean, default: false },
    },
    emits: ['selection-change'],
  },
}))

const { mockUpdateComputerApi, mockBulkDeleteApi, mockGetDiscoveryAgentsApi } = vi.hoisted(() => ({
  mockUpdateComputerApi: vi.fn(),
  mockBulkDeleteApi: vi.fn(),
  mockGetDiscoveryAgentsApi: vi.fn(),
}))

vi.mock('@modules/patch-management/patch-management-api', () => ({
  updateComputerApi: mockUpdateComputerApi,
}))

vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  bulkDeleteEndpointScopeApi: mockBulkDeleteApi,
  getDiscoveryAgentsApi: mockGetDiscoveryAgentsApi,
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => ({ quals: arr })),
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, src) => ({
    field,
    op,
    value,
    type,
    src,
  })),
}))

vi.mock('@constants', () => ({
  default: {
    AGENT: 'agent',
    REMOTE_OFFICE: 'remote_office',
    VULN_ENDPOINT_SCOPE: 'vuln_endpoint_scope',
  },
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template: '<div class="stub-BulkActionMenu"><slot name="delete" :hide="() => {}" /></div>',
    props: ['actions'],
  },
}))

import AddComputerDrawer from '../add-computer-drawer.vue'

const mountComponent = (props = {}) => shallowMount(AddComputerDrawer, { props })

describe('AddComputerDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateComputerApi.mockResolvedValue({ failed: [] })
    mockBulkDeleteApi.mockResolvedValue({})
    mockGetDiscoveryAgentsApi.mockResolvedValue({ objectList: [], totalCount: 0 })
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  // Bug 42936: endpoints not yet added to a scope must not be navigable to the
  // detail page from the "Add Computers" selection drawer.
  it('disables endpoint-detail navigation on the selection list', () => {
    const wrapper = mountComponent()
    const list = wrapper.findComponent({ name: 'ComputerList' })
    expect(list.exists()).toBe(true)
    expect(list.props('disableRoute')).toBe(true)
  })

  it.each([
    [{}, false],
    [{ showAgentId: true }, true],
  ])('forwards showAgentId %o to the selection list', (props, expected) => {
    const wrapper = mountComponent(props)
    expect(wrapper.findComponent({ name: 'ComputerList' }).props('showAgentId')).toBe(expected)
  })

  it.each([
    [{}, false],
    [{ showLastSyncDate: true }, true],
  ])('forwards showLastSyncDate %o to the selection list', (props, expected) => {
    const wrapper = mountComponent(props)
    expect(wrapper.findComponent({ name: 'ComputerList' }).props('showLastSyncDate')).toBe(expected)
  })

  it('drawer is closed initially', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('trigger opens drawer after 400ms delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.trigger()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('hide closes drawer and clears selectedItems', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.setupState.selectedItems = [{ id: 1 }]
    wrapper.vm.$.setupState.hide()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([])
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.selectionChange([{ id: 7 }])
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([{ id: 7 }])
  })

  it('handleAddSelectedItems emits computers-added when hasUpdate=false', () => {
    const wrapper = mountComponent({ hasUpdate: false })
    wrapper.vm.$.setupState.selectedItems = [{ id: 11 }, { id: 12 }]
    wrapper.vm.$.setupState.handleAddSelectedItems()
    expect(wrapper.emitted('computers-added')).toBeTruthy()
    expect(wrapper.emitted('computers-added')[0][0]).toEqual([11, 12])
  })

  it('handleAddSelectedItems calls updateComputerApi when hasUpdate=true', async () => {
    const wrapper = mountComponent({ hasUpdate: true })
    wrapper.vm.$.setupState.selectedItems = [{ id: 5 }]
    wrapper.vm.$.setupState.handleAddSelectedItems()
    await flushPromises()
    expect(mockUpdateComputerApi).toHaveBeenCalledWith({ endpointIds: [5] })
    expect(wrapper.emitted('computers-added')).toBeTruthy()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleAddSelectedItems with failed items emits bulk-update-error', async () => {
    mockUpdateComputerApi.mockResolvedValueOnce({ failed: [{ id: 5, reason: 'x' }] })
    const wrapper = mountComponent({ hasUpdate: true })
    wrapper.vm.$.setupState.selectedItems = [{ id: 5, name: 'srv1', subject: 'subj' }]
    wrapper.vm.$.setupState.handleAddSelectedItems()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 5, reason: 'x', subject: 'subj', name: 'srv1' },
    ])
  })

  it('handleAddSelectedItems includes excludedIds when REMOTE_OFFICE module', () => {
    const wrapper = mountComponent({
      moduleName: 'remote_office',
      excludedIds: [100, 101],
    })
    wrapper.vm.$.setupState.selectedItems = [{ id: 5 }]
    wrapper.vm.$.setupState.handleAddSelectedItems()
    expect(wrapper.emitted('computers-added')[0][0]).toEqual([5, 100, 101])
  })

  it('triggerBulkDelete opens delete modal after delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const hideMenu = vi.fn()
    wrapper.vm.$.setupState.triggerBulkDelete(hideMenu)
    expect(hideMenu).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.showDeleteModal).toBe(false)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showDeleteModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleBulkDelete calls API, refreshes list, emits success', async () => {
    const wrapper = mountComponent()
    const refreshList = vi.fn()
    const toggleSelectAll = vi.fn()
    wrapper.vm.$.setupState.handleBulkDelete({
      selectedItemIds: [1, 2],
      refreshList,
      toggleSelectAll,
    })
    await flushPromises()
    expect(mockBulkDeleteApi).toHaveBeenCalledWith([1, 2])
    expect(refreshList).toHaveBeenCalled()
    expect(toggleSelectAll).toHaveBeenCalled()
    expect(wrapper.emitted('bulk-delete-success')).toBeTruthy()
    expect(wrapper.vm.$.setupState.bulkDeleting).toBe(false)
    expect(wrapper.vm.$.setupState.showDeleteModal).toBe(false)
  })

  it('fetchComputers calls getDiscoveryAgentsApi with augmented criteria', () => {
    const wrapper = mountComponent({ excludedIds: [9] })
    const result = wrapper.vm.$.setupState.fetchComputers({}, { quals: [] }, 20, 0)
    expect(mockGetDiscoveryAgentsApi).toHaveBeenCalled()
    expect(result).toBeDefined()
  })

  // Bug 48845: the Vue 3 port read `this.moduleName` in <script setup>, so every
  // module fell through to `id not_in <excludedIds>` — an id list capped by
  // pagination that leaked scoped endpoints past the first page/1000 rows.
  describe('scope exclusion qualification', () => {
    const sentExclusionQual = () => {
      const [criterias] = mockGetDiscoveryAgentsApi.mock.calls.at(-1)
      return criterias.quals.at(-1).quals[1]
    }

    it('filters by endPointEnabled=false for the endpoint scope (AGENT) module', () => {
      const wrapper = mountComponent({ moduleName: 'agent', excludedIds: [1, 2, 3] })
      wrapper.vm.$.setupState.fetchComputers({}, { quals: [] }, 25, 0)
      expect(sentExclusionQual()).toEqual({
        field: 'endPointEnabled',
        op: 'equal',
        value: false,
        type: 'boolean',
        src: 'db',
      })
    })

    it('never sends an id not_in list for the AGENT module', () => {
      const wrapper = mountComponent({ moduleName: 'agent', excludedIds: [1, 2, 3] })
      wrapper.vm.$.setupState.fetchComputers({}, { quals: [] }, 25, 0)
      const [criterias] = mockGetDiscoveryAgentsApi.mock.calls.at(-1)
      expect(JSON.stringify(criterias)).not.toContain('not_in')
    })

    describe('REMOTE_OFFICE module (TFS-47562)', () => {
      const sentQuals = () => mockGetDiscoveryAgentsApi.mock.calls.at(-1)[0].quals.at(-1).quals
      const fetchFor = (excludedIds) => {
        const wrapper = mountComponent({ moduleName: 'remote_office', excludedIds })
        wrapper.vm.$.setupState.fetchComputers({}, { quals: [] }, 25, 0)
        return sentQuals()
      }

      it('lists only endpoints that are in Endpoint Scope (endPointEnabled=true)', () => {
        expect(fetchFor([7, 8])).toContainEqual({
          field: 'endPointEnabled',
          op: 'equal',
          value: true,
          type: 'boolean',
          src: 'db',
        })
      })

      it('keeps id not_in excludedIds so already-added endpoints stay hidden', () => {
        expect(fetchFor([7, 8])).toContainEqual({
          field: 'id',
          op: 'not_in',
          value: [7, 8],
          type: 'long',
          src: 'db',
        })
      })

      it('still applies the scope filter when the office has no endpoints yet', () => {
        const quals = fetchFor([])
        expect(quals).toHaveLength(2)
        expect(quals[1]).toMatchObject({ field: 'endPointEnabled', value: true })
        expect(JSON.stringify(quals)).not.toContain('not_in')
      })

      it('never sends endPointEnabled=false (that is the Endpoint Scope add list)', () => {
        expect(fetchFor([7])).not.toContainEqual(
          expect.objectContaining({ field: 'endPointEnabled', value: false })
        )
      })
    })

    it('forwards showEndpointGroup to the selection list', () => {
      const wrapper = mountComponent({ showEndpointGroup: true })
      expect(wrapper.findComponent({ name: 'ComputerList' }).props('showEndpointGroup')).toBe(true)
    })

    it('keeps the os_platform qualification alongside the exclusion', () => {
      const wrapper = mountComponent({ moduleName: 'agent' })
      wrapper.vm.$.setupState.fetchComputers({}, { quals: [] }, 25, 0)
      const [criterias] = mockGetDiscoveryAgentsApi.mock.calls.at(-1)
      const flat = criterias.quals.at(-1).quals
      expect(flat).toHaveLength(2)
      expect(flat[0]).toMatchObject({ field: 'os_platform', op: 'in' })
    })

    it('does not mutate the caller search criterias', () => {
      const wrapper = mountComponent({ moduleName: 'agent' })
      const input = { quals: [] }
      wrapper.vm.$.setupState.fetchComputers({}, input, 25, 0)
      expect(input.quals).toEqual([])
    })
  })

  // Computer→Endpoint rename. The label is composed via add_value + endpoint
  // because the backend serves no add_endpoint key — a bare tc('add_endpoint')
  // renders the raw key to screen. Asserting the absence of add_computer keeps
  // the old wording from creeping back.
  describe('endpoint terminology', () => {
    it('renders the "Add Endpoints" label on the default trigger', () => {
      const wrapper = mountComponent()
      expect(wrapper.text()).toContain('add_value:endpoint')
    })

    it('does not render the legacy add_computer label', () => {
      const wrapper = mountComponent()
      expect(wrapper.text()).not.toContain('add_computer')
    })

    // Needs mount, not shallowMount: the confirmation lives in ComputerList's
    // #bulk-actions slot, which a shallow stub would never render. The global
    // FlotoConfirmModal stub renders only its default slot, so #message needs
    // a local stub to reach.
    it('words the bulk-remove confirmation with endpoint, not computer', () => {
      const wrapper = mount(AddComputerDrawer, {
        props: { allowBulkAction: true },
        global: {
          stubs: {
            FlotoConfirmModal: {
              name: 'FlotoConfirmModal',
              template: '<div class="stub-FlotoConfirmModal"><slot name="message" /></div>',
            },
          },
        },
      })
      expect(wrapper.text()).toContain('confirm_remove_item:endpoint')
      expect(wrapper.text()).not.toContain('confirm_remove_item:computer')
    })
  })

  it('passes importFilterType to the endpoint list', () => {
    const wrapper = mountComponent({ importFilterType: 'endpoint' })
    const list = wrapper.findComponent({ name: 'ComputerList' })
    expect(list.props('importFilterType')).toBe('endpoint')
  })
})

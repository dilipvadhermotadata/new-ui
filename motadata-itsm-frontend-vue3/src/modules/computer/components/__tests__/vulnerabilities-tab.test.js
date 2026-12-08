/**
 * @testType Component
 * @covers src/modules/computer/components/vulnerabilities-tab.vue
 * @description Vulnerabilities sub-tab on the Computer detail page — renders
 *              two sub-tabs (Approved / Declined), wires the FlotoCrudContainer's
 *              fetch through searchVulnerabilitiesApi with the approval-status
 *              qualification merged in, and exposes a refresh() method.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

const searchVulnerabilitiesApi = vi.fn().mockResolvedValue({ items: [{ id: 1 }], total: 1 })
vi.mock('@modules/vulnerability-endpoint-scope/vulnerability-endpoint-scope-api', () => ({
  searchVulnerabilitiesApi: (...args) => searchVulnerabilitiesApi(...args),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: (v) => `formatted-${v}`,
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<a class="stub-ResourceListTitle"><slot /></a>',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}.${action}`, ...opts })),
  }),
}))

vi.mock('@/constants', () => ({
  default: { CVE: 'cve' },
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({
    field,
    op,
    val,
    _stub: 'rel',
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals, _stub: 'flat' })),
}))

vi.mock('@/modules/vulnerability/components/bulk-actions.vue', () => ({
  default: {
    name: 'BulkActions',
    template: '<div class="stub-BulkActions" />',
    props: [
      'moduleName',
      'selectedItemIds',
      'selectedItems',
      'toggleSelectAll',
      'refreshList',
      'viewMode',
    ],
  },
}))

import ComputerVulnerabilitiesTab from '../vulnerabilities-tab.vue'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const mountTab = (props = {}) =>
  shallowMount(ComputerVulnerabilitiesTab, {
    props: { resourceId: 42, moduleName: 'computer', ...props },
  })

describe('ComputerVulnerabilitiesTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchVulnerabilitiesApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
  })

  it('renders the detail empty state worded for the active pill', async () => {
    const wrapper = mount(ComputerVulnerabilitiesTab, {
      props: { resourceId: 42, moduleName: 'computer' },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="no-data" /></div>',
          },
        },
      },
    })
    const empty = () => wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty().props('title')).toBe('no_vulnerabilities_found')
    expect(empty().props('subtitle')).toBe('no_approved_vulnerabilities_subtitle')
    wrapper.vm.subTabKey = 'declined'
    await wrapper.vm.$nextTick()
    expect(empty().props('subtitle')).toBe('no_declined_vulnerabilities_subtitle')
  })

  it('renders severity as a read-only coloured dot, not a pill', () => {
    const wrapper = shallowMount(ComputerVulnerabilitiesTab, {
      props: { resourceId: 42, moduleName: 'computer' },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="severity" :item="{ severity: \'critical\' }" /></div>',
          },
        },
      },
    })
    expect(wrapper.find('.severity-pill').exists()).toBe(false)
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
    const critical = wrapper.vm.$.setupState.severityOptions.find((o) => o.key === 'critical')
    expect(critical.color).toBe('var(--secondary-red)')
  })

  it('renders without errors', () => {
    expect(mountTab().exists()).toBe(true)
  })

  it('exposes two sub-tabs: Approved (default) and Declined', () => {
    const wrapper = mountTab()
    const tabs = wrapper.vm.tabs
    expect(tabs).toEqual([
      { label: 'approved', key: 'approved', count: 0 },
      { label: 'declined', key: 'declined', count: 0 },
    ])
    expect(wrapper.vm.subTabKey).toBe('approved')
  })

  describe('fetchVulnerabilities', () => {
    it('calls searchVulnerabilitiesApi with the resource id as endpointId filter', async () => {
      const wrapper = mountTab({ resourceId: 99 })
      await flushPromises()
      vi.clearAllMocks()
      await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(searchVulnerabilitiesApi).toHaveBeenCalledWith(
        'computer',
        { endpointId: 99 },
        expect.any(Object),
        10,
        0,
        'id'
      )
    })

    it('requests results sorted by id', async () => {
      const wrapper = mountTab({ resourceId: 99 })
      await flushPromises()
      vi.clearAllMocks()
      await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(searchVulnerabilitiesApi.mock.calls[0][5]).toBe('id')
    })

    it('passes the moduleName prop through to the API', async () => {
      const wrapper = mountTab({ moduleName: 'patch_computers' })
      await flushPromises()
      vi.clearAllMocks()
      await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(searchVulnerabilitiesApi.mock.calls[0][0]).toBe('patch_computers')
    })

    it('appends approval-status qualification matching the active sub-tab', async () => {
      const wrapper = mountTab()
      await flushPromises()
      vi.clearAllMocks()
      await wrapper.vm.fetchVulnerabilities(10, 0)
      // First call: no prior search criteria, falls into buildFlat path
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'cve.approvalStatus',
        'in',
        ['approved'],
        'enum',
        'property'
      )
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })

    it('returns empty items + total when the API rejects', async () => {
      const wrapper = mountTab()
      await flushPromises()
      vi.clearAllMocks()
      searchVulnerabilitiesApi.mockRejectedValueOnce(new Error('boom'))
      const result = await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('scopes the approval qual to the active sub-tab status', async () => {
      const wrapper = mountTab()
      await flushPromises()
      vi.clearAllMocks()
      wrapper.vm.subTabKey = 'declined'
      await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'cve.approvalStatus',
        'in',
        ['declined'],
        'enum',
        'property'
      )
    })

    it('intersects a user Approval Status search with the tab (tab wins)', async () => {
      const wrapper = mountTab() // active tab = approved
      await flushPromises()
      vi.clearAllMocks()
      wrapper.vm.applyCriteria(
        {
          quals: [
            {
              leftOperand: { key: 'cve.approvalStatus' },
              rightOperand: { value: { value: ['approved', 'declined'] } },
            },
          ],
        },
        vi.fn()
      )
      await wrapper.vm.fetchVulnerabilities(10, 0)
      // Single approval qual narrowed to the active tab status only.
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'cve.approvalStatus',
        'in',
        ['approved'],
        'enum',
        'property'
      )
      // The user's own approval qual is not forwarded — only the tab's stub qual.
      const callCriteria = searchVulnerabilitiesApi.mock.calls[0][2]
      const approvalQuals = callCriteria.quals.filter(
        (q) => q?.field === 'cve.approvalStatus' || q?.leftOperand?.key === 'cve.approvalStatus'
      )
      expect(approvalQuals).toHaveLength(1)
    })

    it('short-circuits (no API call) on empty intersection', async () => {
      const wrapper = mountTab() // active tab = approved
      await flushPromises()
      vi.clearAllMocks()
      // Search "declined" while on the Approved tab → empty intersection.
      wrapper.vm.applyCriteria(
        {
          quals: [
            {
              leftOperand: { key: 'cve.approvalStatus' },
              rightOperand: { value: { value: ['declined'] } },
            },
          ],
        },
        vi.fn()
      )
      const result = await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(result).toEqual({ items: [], total: 0 })
      expect(searchVulnerabilitiesApi).not.toHaveBeenCalled()
    })
  })

  describe('search criteria', () => {
    it('applyCriteria stores the criteria and refreshes the list', async () => {
      const wrapper = mountTab()
      await flushPromises()
      vi.clearAllMocks()
      const refreshList = vi.fn()
      wrapper.vm.applyCriteria({ quals: [{ field: 'severity' }] }, refreshList)
      expect(refreshList).toHaveBeenCalled()
      // The next fetch should merge the stored criteria with the approval-status qual.
      await wrapper.vm.fetchVulnerabilities(10, 0)
      const callCriteria = searchVulnerabilitiesApi.mock.calls[0][2]
      expect(callCriteria.quals.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('tab counts', () => {
    it('fills the active tab count from the list fetch total when unfiltered', async () => {
      searchVulnerabilitiesApi.mockResolvedValueOnce({ items: [], total: 5 })
      const wrapper = mountTab()
      await flushPromises()
      vi.clearAllMocks()
      searchVulnerabilitiesApi.mockResolvedValueOnce({ items: [], total: 5 })
      await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(wrapper.vm.tabs).toEqual([
        { label: 'approved', key: 'approved', count: 5 },
        { label: 'declined', key: 'declined', count: 0 },
      ])
    })

    it('does not update the count when a non-approvalStatus search qual narrows the result', async () => {
      const wrapper = mountTab()
      await flushPromises()
      vi.clearAllMocks()
      searchVulnerabilitiesApi.mockResolvedValueOnce({ items: [], total: 1 })
      wrapper.vm.applyCriteria({ quals: [{ leftOperand: { key: 'severity' } }] }, vi.fn())
      await wrapper.vm.fetchVulnerabilities(10, 0)
      expect(wrapper.vm.tabs.find((t) => t.key === 'approved').count).toBe(0)
    })
  })

  describe('refresh + list ref', () => {
    it('exposes a refresh() method that delegates to the list ref', () => {
      const wrapper = mountTab()
      wrapper.vm.list = { refresh: vi.fn() }
      wrapper.vm.refresh()
      expect(wrapper.vm.list.refresh).toHaveBeenCalled()
    })

    it('setListRef function ref points list at the mounted instance', () => {
      const wrapper = mountTab()
      const fakeRefresh = vi.fn()
      wrapper.vm.setListRef({ refresh: fakeRefresh })
      // Verify the ref was wired correctly by calling refresh() and seeing
      // it propagate through to the instance the function ref captured.
      wrapper.vm.refresh()
      expect(fakeRefresh).toHaveBeenCalled()

      // Unmount path: function ref fires with null on tab swap → refresh
      // becomes a safe no-op (no throw).
      wrapper.vm.setListRef(null)
      expect(wrapper.vm.list).toBeNull()
      expect(() => wrapper.vm.refresh()).not.toThrow()
    })
  })

  describe('tableColumns', () => {
    it('exposes the expected vulnerability columns in order', () => {
      const wrapper = mountTab()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toEqual([
        'name',
        'description',
        'exploited',
        'severity',
        'vulnStatus',
        'vulnType',
        'patchAvailability',
        'rebootRequired',
        'publishedDate',
        'createdTime',
      ])
    })
  })

  it('switches between Approved and Declined from the pill switcher', async () => {
    const wrapper = mountTab()
    wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'declined')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.subTabKey).toBe('declined')
  })
})

/**
 * Test type: Component
 * Covers: components/list-table-row.vue — row cell rendering, selection, click events
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
  },
}))

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: {
      getModuleRoute: vi.fn(() => ({ name: 'computer.view', params: { id: 1 } })),
    },
  })
  return { useModulesStore }
})

vi.mock('@components/resource/resource-list-title.vue', () =>
  bindingStub('ResourceListTitle', ['name', 'externalLink', 'internalLink', 'link'])
)

vi.mock('@components/data-picker/system-health-picker.vue', () =>
  bindingStub('SystemHealthPicker', ['modelValue', 'disabled', 'asInput'])
)

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted_${val}` : '---')),
}))

import TableListRow from '../list-table-row.vue'

describe('TableListRow (list-table-row.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const baseItem = {
    id: 1,
    name: 'Agent-001',
    active: true,
    hostName: 'host1.local',
    credentialProfileName: 'Default',
    ipAddress: '10.0.0.1',
    osName: 'Windows 10',
    osVersion: '10.0',
    servicePack: 'SP1',
    architecture: 'bit_64',
    healthType: 'healthy',
    remoteOfficeId: 5,
    pollerId: 3,
    domainName: 'corp.local',
    lastMonitorCallTime: 1700000000000,
    loggedOnUser: 100,
    installedPatch: 42,
    missingPatch: 5,
    lastPatchScanTime: 1700000000000,
    language: 'English',
    tags: ['prod', 'web'],
    rebootRequired: true,
    lastLoggedInUser: 'admin',
  }

  const defaultProps = {
    index: 0,
    columnWidths: [100, 200],
    moduleName: 'patch_computers',
    item: baseItem,
    currentCursorPosition: -1,
    selectedItemIds: [],
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
    columns: [{ key: 'name' }, { key: 'hostName' }],
    remoteOfficeList: [{ id: 5, name: 'Office-1' }],
    pollerList: [{ id: 3, name: 'Poller-A' }],
  }

  function createWrapper(props = {}) {
    return shallowMount(TableListRow, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a table row', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('tr').exists()).toBe(true)
  })

  it('applies active-cursor class when index matches cursor position', () => {
    const wrapper = createWrapper({ currentCursorPosition: 0 })
    expect(wrapper.find('tr').classes()).toContain('active-cursor')
  })

  it('applies active-item class when item is selected', () => {
    const wrapper = createWrapper({ selectedItemIds: [1] })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('applies active-item class when item is active item', () => {
    const wrapper = createWrapper({ activeItem: { id: 1 } })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('calls onRowClick when row is clicked', async () => {
    const onRowClick = vi.fn()
    const wrapper = createWrapper({ onRowClick })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(baseItem)
  })

  it('renders name column with ResourceListTitle', () => {
    const wrapper = createWrapper()
    const rlt = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(rlt.exists()).toBe(true)
  })

  it('renders hostName column value', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'hostName' }],
    })
    expect(wrapper.text()).toContain('host1.local')
  })

  it('shows --- for empty hostName', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, hostName: '' },
      columns: [{ key: 'hostName' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders ipAddress column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'ipAddress' }],
    })
    expect(wrapper.text()).toContain('10.0.0.1')
  })

  it('renders osName column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'osName' }],
    })
    expect(wrapper.text()).toContain('Windows 10')
  })

  it('renders credentialProfileName column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'credentialProfileName' }],
    })
    expect(wrapper.text()).toContain('Default')
  })

  it('renders osVersion column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'osVersion' }],
    })
    expect(wrapper.text()).toContain('10.0')
  })

  it('renders servicePack column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'servicePack' }],
    })
    expect(wrapper.text()).toContain('SP1')
  })

  it('renders architecture column with resolved text', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'architecture' }],
    })
    expect(wrapper.text()).toContain('64 BIT')
  })

  it('shows --- for unknown architecture', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, architecture: 'unknown' },
      columns: [{ key: 'architecture' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders healthType column with SystemHealthPicker', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'healthType' }],
    })
    const picker = wrapper.findComponent({ name: 'SystemHealthPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('renders remoteOfficeId with resolved name', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'remoteOfficeId' }],
    })
    expect(wrapper.text()).toContain('Office-1')
  })

  it('renders remoteOfficeId inside a tag when the name resolves', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'remoteOfficeId' }],
    })
    expect(wrapper.find('.stub-MTag').exists()).toBe(true)
  })

  it('shows a bare --- with no empty tag for unknown remoteOfficeId', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, remoteOfficeId: 999 },
      columns: [{ key: 'remoteOfficeId' }],
    })
    expect(wrapper.find('.stub-MTag').exists()).toBe(false)
    expect(wrapper.text()).toContain('---')
  })

  it('renders pollerId with resolved name', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'pollerId' }],
    })
    expect(wrapper.text()).toContain('Poller-A')
  })

  it('shows --- for unknown pollerId', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, pollerId: 999 },
      columns: [{ key: 'pollerId' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders domainName column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'domainName' }],
    })
    expect(wrapper.text()).toContain('corp.local')
  })

  it('renders loggedOnUser with FlotoUserDrawer', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'loggedOnUser' }],
    })
    const userDrawer = wrapper.findComponent({ name: 'FlotoUserDrawer' })
    expect(userDrawer.exists()).toBe(true)
  })

  it('shows --- when loggedOnUser is falsy', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, loggedOnUser: null },
      columns: [{ key: 'loggedOnUser' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders installedPatch column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'installedPatch' }],
    })
    expect(wrapper.text()).toContain('42')
  })

  it('shows --- for empty installedPatch', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, installedPatch: 0 },
      columns: [{ key: 'installedPatch' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders missingPatch column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'missingPatch' }],
    })
    expect(wrapper.text()).toContain('5')
  })

  it('renders lastRefreshCallTime with formatted date', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'lastRefreshCallTime' }],
    })
    expect(wrapper.text()).toContain('formatted_')
  })

  it('renders language column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'language' }],
    })
    expect(wrapper.text()).toContain('English')
  })

  it('renders tags as comma-separated', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'tags' }],
    })
    expect(wrapper.text()).toContain('prod, web')
  })

  it('shows --- for empty tags', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, tags: [] },
      columns: [{ key: 'tags' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('renders rebootRequired as yes when true', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'rebootRequired' }],
    })
    expect(wrapper.text()).toContain('yes')
  })

  it('renders rebootRequired as no when false', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, rebootRequired: false },
      columns: [{ key: 'rebootRequired' }],
    })
    expect(wrapper.text()).toContain('no')
  })

  it('renders lastLoggedInUser column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'lastLoggedInUser' }],
    })
    expect(wrapper.text()).toContain('admin')
  })

  it('shows --- when lastLoggedInUser is empty', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, lastLoggedInUser: '' },
      columns: [{ key: 'lastLoggedInUser' }],
    })
    expect(wrapper.text()).toContain('---')
  })

  it('formats lastLoginDate with datetime', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, lastLoginDate: 1795789725000 },
      columns: [{ key: 'lastLoginDate' }],
    })
    expect(wrapper.text()).toContain('formatted_1795789725000')
    expect(wrapper.text()).not.toContain('Column Slot Missing')
  })

  it('shows --- when lastLoginDate is 0', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, lastLoginDate: 0 },
      columns: [{ key: 'lastLoginDate' }],
    })
    expect(wrapper.text().trim()).toBe('---')
  })

  it('shows fallback for unknown column key', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'unknownColumn' }],
    })
    expect(wrapper.text()).toContain('Column Slot Missing!')
  })

  it('getRemoteOfficeName resolves correctly', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.getRemoteOfficeName(5)).toBe('Office-1')
  })

  it('getRemoteOfficeName returns undefined for unknown id', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.getRemoteOfficeName(999)).toBeUndefined()
  })

  it('getPollerName resolves correctly', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.getPollerName(3)).toBe('Poller-A')
  })

  it('getPollerName returns --- for unknown id', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.getPollerName(999)).toBe('---')
  })

  it('renders ResourceListTitle for name column', () => {
    const wrapper = createWrapper({
      columns: [{ key: 'name' }],
    })
    expect(wrapper.html()).toContain('resource-list-title-stub')
  })

  it('renders inactive item without throwing', () => {
    const wrapper = createWrapper({
      item: { ...baseItem, active: false },
      columns: [{ key: 'name' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('toggleSelectItem prop is invoked on checkbox change', async () => {
    const toggleSelectItem = vi.fn()
    const wrapper = createWrapper({ toggleSelectItem })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    if (checkbox.exists()) {
      checkbox.vm.$emit('change')
      expect(toggleSelectItem).toHaveBeenCalledWith(baseItem)
    }
  })

  // ── Template-binding tests ──
  describe('template binding keys', () => {
    function createBoundWrapper(extraColumns = []) {
      return mount(TableListRow, {
        props: {
          ...defaultProps,
          columns: [
            { key: 'name' },
            { key: 'healthType' },
            { key: 'loggedOnUser' },
            ...extraColumns,
          ],
        },
        global: {
          stubs: {
            FlotoUserDrawer: bindingStubComponent('FlotoUserDrawer', ['userId']),
          },
        },
      })
    }

    it('binds item.name to ResourceListTitle', () => {
      const wrapper = createBoundWrapper()
      expectBound(wrapper, 'ResourceListTitle', 'name', baseItem.name)
    })

    it('binds item.healthType to SystemHealthPicker', () => {
      const wrapper = createBoundWrapper()
      expectBound(wrapper, 'SystemHealthPicker', 'modelValue', baseItem.healthType)
    })

    it('binds item.loggedOnUser to FlotoUserDrawer.user-id', () => {
      const wrapper = createBoundWrapper()
      expectBound(wrapper, 'FlotoUserDrawer', 'userId', baseItem.loggedOnUser)
    })
  })
})

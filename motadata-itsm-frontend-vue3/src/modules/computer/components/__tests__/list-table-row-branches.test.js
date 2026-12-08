import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { getModuleRoute, resolve } = vi.hoisted(() => ({
  getModuleRoute: vi.fn(),
  resolve: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ resolve }) }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `DT(${v})` }))
vi.mock('../../helpers/options-map.js', () => ({
  architectureOptions: () => [{ key: 'bit_64', text: '64 bit' }],
  systemHealthSettingOptions: () => [],
}))

import ListTableRow from '../list-table-row.vue'

const mountRow = (key, item = {}, props = {}) => {
  const handlers = { onRowClick: vi.fn(), toggleSelectItem: vi.fn(), update: vi.fn() }
  const wrapper = shallowMount(ListTableRow, {
    props: {
      index: 0,
      columnWidths: [],
      moduleName: 'computer',
      item: { id: 1, name: 'PC', ...item },
      currentCursorPosition: -1,
      selectedItemIds: [],
      columns: [{ key }],
      ...handlers,
      ...props,
    },
    global: {
      stubs: {
        FlotoDot: { name: 'FlotoDot', props: ['bg'], template: '<i />' },
        MTag: { name: 'MTag', template: '<b><slot /></b>' },
        MCheckbox: { name: 'MCheckbox', props: ['checked'], template: '<input />' },
        ResourceListTitle: {
          name: 'ResourceListTitle',
          props: ['name', 'link'],
          template: '<div><slot name="before-title" /></div>',
        },
      },
    },
  })
  return { wrapper, ...handlers }
}
const cell = (w) => w.findAll('td').at(1)

beforeEach(() => {
  getModuleRoute.mockReset()
  getModuleRoute.mockImplementation((m, r) => ({ m, r }))
  resolve.mockReset()
  resolve.mockImplementation((loc) => ({ href: `/${loc.m}/${loc.r}` }))
})

describe('computer list-table-row text columns', () => {
  it.each([
    'hostName',
    'credentialProfileName',
    'ipAddress',
    'osName',
    'agentVersion',
    'servicePack',
    'osVersion',
    'domainName',
    'installedPatch',
    'missingPatch',
    'language',
  ])('%s shows value, falls back to ---', (key) => {
    expect(cell(mountRow(key, { [key]: 'abc' }).wrapper).text()).toBe('abc')
    expect(cell(mountRow(key, { [key]: '' }).wrapper).text()).toBe('---')
  })

  it.each([
    ['lastMonitorCallTime', { lastMonitorCallTime: 5 }, 'DT(5)'],
    ['lastRefreshCallTime', { lastPatchScanTime: 7 }, 'DT(7)'],
    ['lastVulnScanTime', { lastVulnScanTime: 9 }, 'DT(9)'],
    ['lastRebootTime', { lastRebootTime: 11 }, 'DT(11)'],
    ['rebootRequired', { rebootRequired: true }, 'tc:yes'],
    ['rebootRequired', { rebootRequired: false }, 'tc:no'],
    ['totalVulnerabilities', { totalVulnerabilities: 4 }, '4'],
    ['totalVulnerabilities', {}, '0'],
    ['swVulnerabilities', { swVulnerabilities: 2 }, '2'],
    ['swVulnerabilities', {}, '0'],
    ['osVulnerabilities', { osVulnerabilities: 3 }, '3'],
    ['osVulnerabilities', {}, '0'],
    ['architecture', { architecture: 'bit_64' }, '64 bit'],
    ['architecture', { architecture: 'unknown' }, '---'],
    ['tags', { tags: ['a', 'b'] }, 'a, b'],
    ['tags', { tags: [] }, '---'],
    ['tags', {}, '---'],
    ['lastLoggedInUser', { lastLoggedInUser: 'bob' }, 'bob'],
    ['lastLoggedInUser', {}, '---'],
    ['unknownKey', {}, 'Column Slot Missing!'],
  ])('%s with %j renders %s', (key, item, expected) => {
    expect(cell(mountRow(key, item).wrapper).text()).toBe(expected)
  })
})

describe('computer list-table-row lookups', () => {
  it.each([
    [[{ id: 5, name: 'HQ' }], 5, 'HQ'],
    [[{ id: 5, name: 'HQ' }], 9, '---'],
    [[], 5, '---'],
  ])('remoteOfficeId resolves name from list %j', (list, id, expected) => {
    const { wrapper } = mountRow(
      'remoteOfficeId',
      { remoteOfficeId: id },
      { remoteOfficeList: list }
    )
    expect(cell(wrapper).text()).toContain(expected)
  })

  it.each([
    [[{ id: 3, name: 'P1' }], 3, 'P1'],
    [[{ id: 3, name: '' }], 3, '---'],
    [[], 3, '---'],
  ])('pollerId resolves name from list %j', (list, id, expected) => {
    const { wrapper } = mountRow('pollerId', { pollerId: id }, { pollerList: list })
    expect(cell(wrapper).text()).toBe(expected)
  })

  it.each([
    [{ healthType: 'h' }, true],
    [{}, false],
  ])('healthType %j renders picker=%s', (item, picker) => {
    const { wrapper } = mountRow('healthType', item)
    expect(wrapper.findComponent({ name: 'SystemHealthPicker' }).exists()).toBe(picker)
    if (!picker) expect(cell(wrapper).text()).toBe('---')
  })

  it.each([
    [{ loggedOnUser: 4 }, true],
    [{}, false],
  ])('loggedOnUser %j renders user drawer=%s', (item, drawer) => {
    const { wrapper } = mountRow('loggedOnUser', item)
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(drawer)
    if (!drawer) expect(cell(wrapper).text()).toBe('---')
  })
})

describe('computer list-table-row linked columns', () => {
  it.each([
    ['assetId', { assetId: 1, assetName: 'A' }, 'A', '/asset/view'],
    ['assetId', { assetId: 1 }, '1', '/asset/view'],
    ['assetId', { assetName: 'A' }, 'A', undefined],
    ['assetId', {}, '---', undefined],
    ['ciId', { ciId: 2, ciName: 'C' }, 'C', '/cmdb/view'],
    ['ciId', { ciId: 2 }, '2', '/cmdb/view'],
    ['ciId', { ciName: 'C' }, 'C', undefined],
    ['ciId', {}, '---', undefined],
  ])('%s %j', (key, item, text, href) => {
    const { wrapper } = mountRow(key, item)
    const a = cell(wrapper).find('a')
    expect(cell(wrapper).text()).toBe(text)
    expect(a.exists()).toBe(!!href)
    if (href) expect(a.attributes('href')).toBe(href)
  })
})

describe('computer list-table-row name + row state', () => {
  it.each([
    [true, '#6bda7b'],
    [false, '#ffe000'],
  ])('active=%s colors the dot %s', (active, bg) => {
    const { wrapper } = mountRow('name', { active })
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.exists()).toBe(true)
    expect(getModuleRoute).toHaveBeenCalledWith('computer', 'view', {
      params: { id: 1, configType: 'computer' },
    })
    expect(wrapper.findComponent({ name: 'FlotoDot' }).props('bg')).toBe(bg)
  })

  it.each([
    [0, [], undefined, ['active-cursor']],
    [3, [1], undefined, ['active-item']],
    [3, [], { id: 1 }, ['active-item']],
    [3, [], { id: 2 }, []],
  ])('row classes idx=%s selected=%j active=%j', (cursor, selected, activeItem, classes) => {
    const { wrapper } = mountRow(
      'hostName',
      {},
      {
        currentCursorPosition: cursor,
        selectedItemIds: selected,
        activeItem,
      }
    )
    const tr = wrapper.find('tr')
    expect(tr.classes('active-cursor')).toBe(classes.includes('active-cursor'))
    expect(tr.classes('active-item')).toBe(classes.includes('active-item'))
  })

  it('click on row emits onRowClick with item; width applied only when provided', async () => {
    const { wrapper, onRowClick } = mountRow('hostName', {}, { columnWidths: [120] })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    expect(cell(wrapper).attributes('style')).toContain('width: 120px')
    expect(cell(mountRow('hostName').wrapper).attributes('style') || '').not.toContain('width')
  })
})

describe('computer list-table-row checkbox', () => {
  it.each([
    [[1], true],
    [[], false],
  ])('selected=%j sets checked=%s and change toggles the item', async (selected, checked) => {
    const { wrapper, toggleSelectItem, onRowClick } = mountRow(
      'hostName',
      {},
      { selectedItemIds: selected }
    )
    const cb = wrapper.findComponent({ name: 'MCheckbox' })
    expect(cb.props('checked')).toBe(checked)
    await cb.vm.$emit('change')
    expect(toggleSelectItem).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    expect(onRowClick).not.toHaveBeenCalled()
  })
})

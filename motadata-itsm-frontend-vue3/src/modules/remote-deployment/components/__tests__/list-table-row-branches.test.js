import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { getModuleRoute } = vi.hoisted(() => ({ getModuleRoute: vi.fn() }))

vi.mock('@/modules', () => ({ default: { getModuleRoute } }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `DT(${v})` }))
vi.mock('@/modules/remote-deployment/helpers/options-map', () => ({
  originOptions: () => [{ key: 'cloud', text: 'Cloud' }],
}))

import ListTableRow from '../list-table-row.vue'

const pickerStub = (name) => ({
  name,
  props: { modelValue: null, disabled: Boolean, placeholder: String },
  emits: ['update:modelValue'],
  template: '<i />',
})

const mountRow = (key, item = {}, props = {}) => {
  const handlers = { onRowClick: vi.fn(), toggleSelectItem: vi.fn(), update: vi.fn() }
  const wrapper = shallowMount(ListTableRow, {
    props: {
      index: 0,
      columnWidths: [],
      moduleName: 'patch_remote_deployment',
      item: { id: 1, name: 'rd', ...item },
      currentCursorPosition: -1,
      selectedItemIds: [],
      columns: [{ key }],
      ...handlers,
      ...props,
    },
    global: {
      stubs: {
        ResourceListTitle: {
          name: 'ResourceListTitle',
          props: ['name', 'link'],
          template: '<i />',
        },
        DeploymentStagePicker: pickerStub('DeploymentStagePicker'),
        ConfigurationTypePicker: pickerStub('ConfigurationTypePicker'),
        DeploymentPolicyPicker: pickerStub('DeploymentPolicyPicker'),
        FlotoUserDrawer: { name: 'FlotoUserDrawer', props: ['userId', 'user'], template: '<i />' },
        MCheckbox: { name: 'MCheckbox', props: ['checked'], template: '<input />' },
      },
    },
  })
  return { wrapper, ...handlers }
}
const cell = (w) => w.findAll('td').at(-1)

beforeEach(() => {
  getModuleRoute.mockReset()
  getModuleRoute.mockReturnValue({ name: 'rd.view' })
})

describe('remote-deployment list-table-row text columns', () => {
  it.each([
    ['displayName', { displayName: 'Disp' }, 'Disp'],
    ['displayName', {}, '---'],
    ['totalInstallations', { totalInstallations: 8 }, '8'],
    ['totalInstallations', { totalInstallations: 0 }, '---'],
    ['installAfterTime', { installAfterTime: 0 }, '---'],
    ['installAfterTime', { installAfterTime: 5 }, 'DT(5)'],
    ['expireTime', { expireTime: 0 }, '---'],
    ['expireTime', { expireTime: 6 }, 'DT(6)'],
    ['origin', { origin: 'cloud' }, 'Cloud'],
    ['origin', {}, '---'],
    ['createdTime', { createdAt: 7 }, 'DT(7)'],
    ['updatedTime', { updatedAt: 8 }, 'DT(8)'],
    ['bogus', {}, 'Column Slot Missing!'],
  ])('%s %j renders %s', (key, item, expected) => {
    expect(cell(mountRow(key, item).wrapper).text()).toBe(expected)
  })
})

describe('remote-deployment list-table-row name link', () => {
  it('links to the view route when not archived', () => {
    const { wrapper } = mountRow('name', { archived: false })
    expect(getModuleRoute).toHaveBeenCalledWith('remote-deployment', 'view', {
      params: { id: 1, configType: 'patch_remote_deployment' },
    })
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).props('link')).toEqual({
      name: 'rd.view',
    })
  })

  it.each([[true], [undefined]])('archived=%s gives no link', (archived) => {
    const { wrapper } = mountRow('name', { archived })
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).props('link')).toBeUndefined()
    expect(getModuleRoute).not.toHaveBeenCalled()
  })
})

describe('remote-deployment list-table-row pickers', () => {
  it.each([
    ['remoteDeployStage', 'DeploymentStagePicker', 'stage'],
    ['action', 'ConfigurationTypePicker', 'install'],
    ['deploymentPolicyId', 'DeploymentPolicyPicker', 4],
  ])('%s picker is disabled and forwards updates (null when cleared)', async (key, name, val) => {
    const { wrapper, update } = mountRow(key, { [key]: val })
    const picker = wrapper.findComponent({ name })
    expect(picker.props('modelValue')).toBe(val)
    expect(picker.props('disabled')).toBe(true)
    await picker.vm.$emit('update:modelValue', 'x')
    expect(update).toHaveBeenLastCalledWith({ id: 1, [key]: 'x' })
    await picker.vm.$emit('update:modelValue', undefined)
    expect(update).toHaveBeenLastCalledWith({ id: 1, [key]: null })
  })

  it('createdById passes id and updatedById passes the user object', () => {
    expect(
      mountRow('createdById', { createdById: 3 })
        .wrapper.findComponent({ name: 'FlotoUserDrawer' })
        .props('userId')
    ).toBe(3)
    expect(
      mountRow('updatedById', { lastUpdatedByData: { id: 9 } })
        .wrapper.findComponent({ name: 'FlotoUserDrawer' })
        .props('user')
    ).toEqual({ id: 9 })
  })
})

describe('remote-deployment list-table-row row state', () => {
  it.each([
    [0, [], undefined, true, false],
    [5, [1], undefined, false, true],
    [5, [], { id: 1 }, false, true],
    [5, [], { id: 2 }, false, false],
  ])('cursor=%s selected=%j active=%j', (cursor, selected, activeItem, ac, ai) => {
    const { wrapper } = mountRow(
      'displayName',
      {},
      {
        currentCursorPosition: cursor,
        selectedItemIds: selected,
        activeItem,
      }
    )
    expect(wrapper.find('tr').classes('active-cursor')).toBe(ac)
    expect(wrapper.find('tr').classes('active-item')).toBe(ai)
  })

  it.each([
    [true, 2],
    [false, 1],
  ])('selectable=%s renders %s cells', (selectable, count) => {
    const { wrapper } = mountRow('displayName', {}, { selectable })
    expect(wrapper.findAll('td')).toHaveLength(count)
  })

  it('checkbox reflects selection and toggles without triggering row click', async () => {
    const { wrapper, toggleSelectItem, onRowClick } = mountRow(
      'displayName',
      {},
      { selectedItemIds: [1] }
    )
    const cb = wrapper.findComponent({ name: 'MCheckbox' })
    expect(cb.props('checked')).toBe(true)
    await cb.vm.$emit('change')
    expect(toggleSelectItem).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledTimes(1)
  })

  it('applies column width only when defined', () => {
    expect(
      cell(mountRow('displayName', {}, { columnWidths: [90] }).wrapper).attributes('style')
    ).toContain('90px')
    expect(cell(mountRow('displayName').wrapper).attributes('style') || '').not.toContain('width')
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/modules/form-rules/form-rules-api', () => ({
  bulkDeleteFormRuleApi: vi.fn().mockResolvedValue({}),
  bulkDisableFormRuleApi: vi.fn().mockResolvedValue({}),
  bulkEnableFormRuleApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template:
      '<div><slot name="enable" :hide="() => {}" /><slot name="disable" :hide="() => {}" /><slot name="delete" :hide="() => {}" /></div>',
    props: ['actions'],
  },
}))

vi.mock('../../action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />', props: ['handleDeleteItems'] },
}))

vi.mock('../../action-menu-items/disable.vue', () => ({
  default: { name: 'Disable', template: '<div />', props: ['handleDisableItems'] },
}))

vi.mock('../../action-menu-items/enable.vue', () => ({
  default: { name: 'Enable', template: '<div />', props: ['handleEnableItems'] },
}))

import {
  bulkDeleteFormRuleApi,
  bulkDisableFormRuleApi,
  bulkEnableFormRuleApi,
} from '@/modules/form-rules/form-rules-api'
import BulkActions from '../../action-menu-items/bulk-actions.vue'

const defaultProps = {
  items: [{ id: 1 }, { id: 2 }],
  selectedItemIds: [1],
  toggleSelectAll: vi.fn(),
  refreshList: vi.fn(),
  moduleName: 'request',
}

describe('FormRuleBulkActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(bulkDeleteFormRuleApi).mockResolvedValue({})
    vi.mocked(bulkDisableFormRuleApi).mockResolvedValue({})
    vi.mocked(bulkEnableFormRuleApi).mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('bulkDelete calls bulkDeleteFormRuleApi with moduleName and selectedItemIds', async () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: defaultProps })
    await wrapper.vm.bulkDelete()
    expect(bulkDeleteFormRuleApi).toHaveBeenCalledWith('request', [1])
  })

  it('bulkDisable calls bulkDisableFormRuleApi with disabled=true', async () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: defaultProps })
    await wrapper.vm.bulkDisable()
    expect(bulkDisableFormRuleApi).toHaveBeenCalledWith('request', [1], true)
  })

  it('bulkEnable calls bulkEnableFormRuleApi with moduleName and selectedItemIds', async () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: defaultProps })
    await wrapper.vm.bulkEnable()
    expect(bulkEnableFormRuleApi).toHaveBeenCalledWith('request', [1])
  })

  it('bulk handlers do NOT refresh directly — refresh is driven by handleActionDone', async () => {
    const refreshList = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(BulkActions, {
      props: { ...defaultProps, refreshList },
    })
    await wrapper.vm.bulkEnable()
    expect(refreshList).not.toHaveBeenCalled()
  })

  it('bulkEnable does NOT call bulkDisableFormRuleApi (distinct API path)', async () => {
    const refreshList = vi.fn().mockResolvedValue({})
    const wrapper = shallowMountWithPlugins(BulkActions, {
      props: { ...defaultProps, refreshList },
    })
    await wrapper.vm.bulkEnable()
    expect(bulkDisableFormRuleApi).not.toHaveBeenCalled()
  })

  it('handleActionDone calls refreshList', () => {
    const refreshList = vi.fn()
    const wrapper = shallowMountWithPlugins(BulkActions, {
      props: { ...defaultProps, refreshList },
    })
    wrapper.vm.handleActionDone()
    expect(refreshList).toHaveBeenCalled()
  })

  it('actions array contains enable, disable and delete in that order', () => {
    const wrapper = shallowMountWithPlugins(BulkActions, { props: defaultProps })
    expect(wrapper.vm.actions).toEqual(['enable', 'disable', 'delete'])
  })
})

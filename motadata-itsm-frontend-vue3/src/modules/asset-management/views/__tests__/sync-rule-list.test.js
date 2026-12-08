import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { x: 'y' } }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: () => ({ path: '/' }) }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset'] } }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

const getSyncRulesApi = vi.fn(() => Promise.resolve([]))
const deleteSyncRuleApi = vi.fn(() => Promise.resolve())
const toggleEnableApi = vi.fn(() => Promise.resolve())
const bulkUpdateSyncRuleApi = vi.fn(() => Promise.resolve())

vi.mock('../../../asset-management/api/sync-rule-api.js', () => ({
  getSyncRulesApi: (...a) => getSyncRulesApi(...a),
  deleteSyncRuleApi: (...a) => deleteSyncRuleApi(...a),
  toggleEnableApi: (...a) => toggleEnableApi(...a),
  bulkUpdateSyncRuleApi: (...a) => bulkUpdateSyncRuleApi(...a),
}))

import SyncRuleList from '../asset-type/sync-rule-list.vue'

const dummyItem = { id: 1, name: 'r', enabled: true, disabled: false, assetCiTypeId: 1, canDelete: true }
const slotProps = {
  create: vi.fn(),
  refreshList: vi.fn(),
  item: dummyItem,
  index: 0,
  update: vi.fn(),
  remove: vi.fn(),
}

const buildStubs = () => ({
  FlotoCrudContainer: {
    template: `
      <div>
        <slot name="add-controls" v-bind="slotProps" />
        <slot name="name" v-bind="slotProps" />
        <slot name="enabled" v-bind="slotProps" />
        <slot name="assetCiTypeId" v-bind="slotProps" />
        <slot name="actions" v-bind="slotProps" />
      </div>
    `,
    setup() {
      return { slotProps }
    },
  },
})

describe('SyncRuleList', () => {
  const props = { moduleName: 'asset', resourceId: 1, type: 'sync' }

  it('mounts', () => {
    const wrapper = shallowMount(SyncRuleList, { props, global: { stubs: buildStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slots for cmdb module', () => {
    const wrapper = shallowMount(SyncRuleList, {
      props: { ...props, moduleName: 'cmdb' },
      global: { stubs: buildStubs() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'assetCiTypeId', 'enabled', 'actions'])
  })

  it('canCreate true', () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    expect(wrapper.vm.$.setupState.canCreate).toBe(true)
  })

  it('getSyncRules calls api with correct params', async () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    await wrapper.vm.$.setupState.getSyncRules(10, 0)
    expect(getSyncRulesApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'asset', parentId: 1 }),
      10,
      0
    )
  })

  it('deleteSyncRule calls api with id', async () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    await wrapper.vm.$.setupState.deleteSyncRule({ id: 5 })
    expect(deleteSyncRuleApi).toHaveBeenCalledWith(5)
  })

  it('updateSyncRule toggles disabled', async () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    await wrapper.vm.$.setupState.updateSyncRule({ id: 5, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(5, { disabled: true })
  })

  it('bulkUpdateSyncRule calls api', async () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    await wrapper.vm.$.setupState.bulkUpdateSyncRule([{ id: 1 }])
    expect(bulkUpdateSyncRuleApi).toHaveBeenCalledWith('asset', [{ id: 1 }])
  })

  it('searchTerm defaults to empty', () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
  })

  it('isDragging defaults false', () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    expect(wrapper.vm.$.setupState.isDragging).toBe(false)
  })

  it('getSyncRules respects searchTerm', async () => {
    const wrapper = shallowMount(SyncRuleList, { props })
    wrapper.vm.$.setupState.searchTerm = 'foo'
    await wrapper.vm.$.setupState.getSyncRules(10, 0)
    expect(getSyncRulesApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'foo' }),
      10,
      0
    )
  })
})

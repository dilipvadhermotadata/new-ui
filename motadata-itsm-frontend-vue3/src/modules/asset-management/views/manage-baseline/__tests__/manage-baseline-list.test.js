import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: () => ({ path: '/' }) }),
}))

vi.mock('@/constants', () => ({
  default: { BASELINE: 'baseline' },
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('@/components/data-picker/baseline-status-picker.vue', () => ({
  default: { name: 'BaselineStatusPicker', template: '<div />' },
}))

const getApi = vi.fn(() => Promise.resolve([]))
const createApi = vi.fn(() => Promise.resolve())
const deleteApi = vi.fn(() => Promise.resolve())
const updateApi = vi.fn(() => Promise.resolve())
const bulkUpdateApi = vi.fn(() => Promise.resolve())

vi.mock('../../../api/manage-baseline-api', () => ({
  getManageBaselineApi: (...a) => getApi(...a),
  createManageBaselineApi: (...a) => createApi(...a),
  deleteManageBaselineApi: (...a) => deleteApi(...a),
  updateManageBaselineApi: (...a) => updateApi(...a),
  bulkUpdateBaselineApi: (...a) => bulkUpdateApi(...a),
}))

vi.mock('../variance-detection-drawer.vue', () => ({
  default: { name: 'VarianceDetectionDrawer', template: '<div />' },
}))

import ManageBaselineList from '../manage-baseline-list.vue'

const dummyItem = {
  id: 1,
  name: 'b',
  displayName: 'B',
  assetTypeId: 1,
  status: 'draft',
  createdAt: 'a',
  updatedAt: 'b',
  canDelete: true,
}
const slotProps = {
  create: vi.fn(),
  refreshList: vi.fn(),
  item: dummyItem,
  remove: vi.fn(),
  edit: vi.fn(),
}

const buildStubs = () => ({
  AdminPage: { template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    template: `
      <div>
        <slot name="add-controls" v-bind="slotProps" />
        <slot name="name" v-bind="slotProps" />
        <slot name="assetTypeId" v-bind="slotProps" />
        <slot name="createdAt" v-bind="slotProps" />
        <slot name="updatedAt" v-bind="slotProps" />
        <slot name="status" v-bind="slotProps" />
        <slot name="actions" v-bind="slotProps" />
      </div>
    `,
    setup() {
      return { slotProps }
    },
  },
})

describe('ManageBaselineList', () => {
  it('mounts', () => {
    const wrapper = shallowMount(ManageBaselineList, { global: { stubs: buildStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slots for published item', () => {
    const wrapper = shallowMount(ManageBaselineList, {
      global: {
        stubs: {
          ...buildStubs(),
        },
      },
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(ManageBaselineList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('assetTypeId')
    expect(keys).toContain('status')
    expect(keys).toContain('actions')
  })

  it('applyCriteria sets criteria and refreshes', () => {
    const wrapper = shallowMount(ManageBaselineList)
    const refresh = vi.fn()
    wrapper.vm.$.setupState.applyCriteria({ quals: [{}] }, refresh)
    expect(refresh).toHaveBeenCalled()
  })

  it('getManageBaseline calls api', async () => {
    const wrapper = shallowMount(ManageBaselineList)
    await wrapper.vm.$.setupState.getManageBaseline(10, 0, null)
    expect(getApi).toHaveBeenCalled()
  })

  it('createManageBaseline calls api', async () => {
    const wrapper = shallowMount(ManageBaselineList)
    await wrapper.vm.$.setupState.createManageBaseline({ name: 'x' })
    expect(createApi).toHaveBeenCalled()
  })

  it('deleteManageBaseline calls api and refresh page', async () => {
    const wrapper = shallowMount(ManageBaselineList)
    wrapper.vm.$.setupState.listRef = { refreshCurrentPage: vi.fn() }
    await wrapper.vm.$.setupState.deleteManageBaseline({ id: 7 })
    expect(deleteApi).toHaveBeenCalledWith({ id: 7 })
  })

  it('updateManageBaseline calls api', async () => {
    const wrapper = shallowMount(ManageBaselineList)
    await wrapper.vm.$.setupState.updateManageBaseline({ id: 1 })
    expect(updateApi).toHaveBeenCalled()
  })

  it('bulkUpdateBaseline calls api', async () => {
    const wrapper = shallowMount(ManageBaselineList)
    await wrapper.vm.$.setupState.bulkUpdateBaseline([{ id: 1 }])
    expect(bulkUpdateApi).toHaveBeenCalled()
  })

  it('isDragging default false', () => {
    const wrapper = shallowMount(ManageBaselineList)
    expect(wrapper.vm.$.setupState.isDragging).toBe(false)
  })
})

describe('search persistence', () => {
  const restored = { quals: [{ key: 'name', value: 'x' }], type: 'FlatQualificationRest' }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  it('calls usePersistedSearch with the baseline module', () => {
    shallowMount(ManageBaselineList)
    expect(usePersistedSearch).toHaveBeenCalledWith('baseline')
  })

  it('first fetch uses the restored search', async () => {
    vi.mocked(usePersistedSearch).mockReturnValue(restored)
    const wrapper = shallowMount(ManageBaselineList)
    await wrapper.vm.$.setupState.getManageBaseline(10, 0, null)
    expect(getApi).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ quals: restored.quals }),
      10,
      0,
      null
    )
  })

  it('enables persistence on the search bar', () => {
    const wrapper = shallowMount(ManageBaselineList, { global: { stubs: buildStubs() } })
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).attributes('persist-criteria')).toBe(
      'true'
    )
  })
})

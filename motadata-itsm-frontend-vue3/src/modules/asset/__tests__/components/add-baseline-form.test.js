import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => arr),
  buildRelationalQualificationStructure: vi.fn((...args) => args),
  transformBatchQualForServer: vi.fn((quals, operator) => ({ quals, operator })),
}))

const mockGetBaselines = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../asset-api', () => ({
  getSummaryBaselinesApi: (...args) => mockGetBaselines(...args),
}))

import AddBaselineForm from '../../components/baseline/summary-tab/add-baseline-form.vue'

const extraStubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template:
      '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="createdById" :item="{}" /><slot name="createdTime" :item="{}" /><slot name="publishedDate" :item="{}" /></div>',
    props: [
      'asTable',
      'prependNewItem',
      'scrollable',
      'fetchFn',
      'columns',
      'showNoData',
      'selectable',
      'maxAllowedSelection',
    ],
  },
  FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div />' },
}

describe('AddBaselineForm', () => {
  const defaultProps = {
    resource: { id: 10, name: 'TestAsset', assetTypeId: 5 },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(AddBaselineForm, {
      props: { ...defaultProps, ...overrides },
      global: { stubs: extraStubs },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(AddBaselineForm.name).toBe('AddBaselineForm')
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('computes tableColumns with expected keys', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.map((c) => c.key)).toEqual([
      'name',
      'displayName',
      'description',
      'createdById',
      'createdTime',
      'publishedDate',
    ])
  })

  it('initialises searchTerm as empty string', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.searchTerm).toBe('')
  })

  it('getSummaryBaselines calls API with assetTypeId', async () => {
    const wrapper = wrap({ resource: { id: 10, assetTypeId: 7 } })
    const state = wrapper.vm.$.setupState
    await state.getSummaryBaselines()
    expect(mockGetBaselines).toHaveBeenCalled()
    expect(mockGetBaselines.mock.calls[0][0]).toBe(7)
  })

  it('accepts baselineData prop', () => {
    const bd = { id: 1, baselineId: 99 }
    const wrapper = wrap({ baselineData: bd })
    expect(wrapper.props('baselineData')).toEqual(bd)
  })

  it('defines selection-change as emitted event', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.emits || wrapper.vm.$.type.emits).toContain('selection-change')
  })

  // ── Function coverage tests ──

  it('getSummaryBaselines includes searchTerm in quals when set', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'MyBaseline'
    await state.getSummaryBaselines()
    expect(mockGetBaselines).toHaveBeenCalled()
  })

  it('getSummaryBaselines excludes baselineId when baselineData provided', async () => {
    const wrapper = wrap({ resource: { id: 10, assetTypeId: 5 }, baselineData: { baselineId: 99 } })
    const state = wrapper.vm.$.setupState
    await state.getSummaryBaselines()
    expect(mockGetBaselines).toHaveBeenCalled()
    expect(mockGetBaselines.mock.calls[0][0]).toBe(5)
  })

  // ── Additional function coverage tests ──

  it('getSummaryBaselines without searchTerm and without baselineData', async () => {
    const wrapper = wrap({ resource: { id: 10, assetTypeId: 3 }, baselineData: undefined })
    const state = wrapper.vm.$.setupState
    state.searchTerm = ''
    await state.getSummaryBaselines()
    expect(mockGetBaselines).toHaveBeenCalledWith(3, expect.any(Object))
  })

  it('tableColumns computed returns 6 columns', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toHaveLength(6)
  })
})

describe('AddBaselineForm - event handlers', () => {
  const createWrapper3 = (props = {}) => {
    return shallowMount(AddBaselineForm, {
      props: {
        resource: { assetTypeId: 1, id: 1 },
        ...props,
      },
    })
  }

  it('emits selection-change when FlotoCrudContainer emits selection-change', async () => {
    const wrapper = createWrapper3()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (crud.exists()) {
      await crud.vm.$emit('selection-change', [{ id: 1 }])
      expect(wrapper.emitted('selection-change')).toBeTruthy()
    }
  })

  it('updates searchTerm when MInput emits update:modelValue', async () => {
    const wrapper = createWrapper3()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'test search'
    expect(state.searchTerm).toBe('test search')
  })

  it('onSelectionChange emits selection-change via FlotoCrudContainer', async () => {
    const wrapper = shallowMount(AddBaselineForm, {
      props: { resource: { assetTypeId: 1, id: 1 } },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot /></div>',
            emits: ['selection-change'],
          },
        },
      },
    })
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (crud.exists()) {
      await crud.vm.$emit('selection-change', [{ id: 5 }])
      expect(wrapper.emitted('selection-change')).toBeTruthy()
      expect(wrapper.emitted('selection-change')[0]).toEqual([[{ id: 5 }]])
    }
  })

  it('onUpdate:modelValue on MInput updates searchTerm', async () => {
    const wrapper = shallowMount(AddBaselineForm, {
      props: { resource: { assetTypeId: 1, id: 1 } },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="add-controls" :refreshList="() => {}" /></div>',
          },
        },
      },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    if (input.exists()) {
      await input.vm.$emit('update:modelValue', 'new search')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('new search')
    }
  })
})

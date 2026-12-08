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

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const mockCheckExist = vi.fn().mockResolvedValue(true)
const mockGetBaseline = vi.fn().mockResolvedValue({ items: [{ id: 1 }], total: 1 })
const mockDeleteBaseline = vi.fn().mockResolvedValue({})
const mockCreateBaseline = vi.fn().mockResolvedValue({})
const mockUpdateBaseline = vi.fn().mockResolvedValue({})

vi.mock('../../asset-api', () => ({
  checkSummaryBaselineRelationExistApi: (...args) => mockCheckExist(...args),
  getSummaryBaselineApi: (...args) => mockGetBaseline(...args),
  deleteSummaryBaselinesApi: (...args) => mockDeleteBaseline(...args),
  createSummaryBaselinesApi: (...args) => mockCreateBaseline(...args),
  updateSummaryBaselinesApi: (...args) => mockUpdateBaseline(...args),
}))

vi.mock('../../components/baseline/summary-tab/add-baseline-form.vue', () => ({
  default: { name: 'AddBaselineForm', props: ['resource', 'baselineData'], template: '<div />' },
}))

vi.mock('../../components/baseline/summary-tab/baseline-list-attribute-drawer.vue', () => ({
  default: { name: 'BaselineListAttributeDrawer', props: ['attributes'], template: '<div />' },
}))

import BaselineList from '../../components/baseline/summary-tab/baseline-list.vue'

const extraStubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template:
      '<div><slot name="add-controls" :items="[]" :create="() => {}" /><slot name="form-header" :item="{}" /><slot name="form-items" :item="{}" /><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{}" /><slot name="actions" :item="{}" :remove="() => {}" :edit="() => {}" /></div>',
    methods: { refresh: vi.fn() },
  },
  FlotoDeleteBtn: { name: 'FlotoDeleteBtn', template: '<div />' },
  FlotoUserDrawer: { name: 'FlotoUserDrawer', template: '<div />' },
}

describe('BaselineList', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset' },
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BaselineList, {
      props: { ...defaultProps, ...overrides },
      global: { stubs: extraStubs },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(BaselineList.name).toBe('BaselineList')
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('renders the baseline as a card, not a table', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('asTable')).toBeFalsy()
  })

  it('initialises selectedItems as empty array', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([])
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.selectionChange([{ id: 1 }, { id: 2 }])
    expect(state.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('getSummaryBaselines calls checkExist API with resourceId', async () => {
    const wrapper = wrap({ resourceId: 55 })
    const state = wrapper.vm.$.setupState
    await state.getSummaryBaselines(10, 0)
    expect(mockCheckExist).toHaveBeenCalledWith(55)
  })

  it('getSummaryBaselines returns empty when check is false', async () => {
    mockCheckExist.mockResolvedValueOnce(false)
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = await state.getSummaryBaselines(10, 0)
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('deleteSummaryBaselines calls delete API', async () => {
    const wrapper = wrap({ resourceId: 10 })
    const state = wrapper.vm.$.setupState
    await state.deleteSummaryBaselines({ id: 1 })
    expect(mockDeleteBaseline).toHaveBeenCalledWith(10)
  })

  it('deleteSummaryBaselines emits refresh', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.deleteSummaryBaselines({ id: 1 })
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  // ── Additional function coverage tests ──

  it('addSummaryBaselines calls createSummaryBaselinesApi with selected baseline ids', async () => {
    const wrapper = wrap({ resourceId: 10 })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 50 }]
    await state.addSummaryBaselines({})
    expect(mockCreateBaseline).toHaveBeenCalledWith(10, [50])
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('updateSummaryBaselines calls updateSummaryBaselinesApi with selected baseline ids', async () => {
    const wrapper = wrap({ resourceId: 10 })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 99 }]
    await state.updateSummaryBaselines({})
    expect(mockUpdateBaseline).toHaveBeenCalledWith(10, [99])
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('checkExist calls checkSummaryBaselineRelationExistApi', async () => {
    const wrapper = wrap({ resourceId: 10 })
    const state = wrapper.vm.$.setupState
    await state.checkExist()
    expect(mockCheckExist).toHaveBeenCalledWith(10)
  })

  it('refresh calls listRef.refresh when available', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockRefresh = vi.fn()
    state.listRef = { refresh: mockRefresh }
    state.refresh()
    expect(mockRefresh).toHaveBeenCalled()
  })

  // BugHunt #542: cancelling the Add Baseline form must not leave the old pick behind
  describe('selection reset when the form closes', () => {
    const pickThenCloseForm = async (wrapper) => {
      wrapper.findComponent({ name: 'AddBaselineForm' }).vm.$emit('selection-change', [{ id: 50 }])
      await wrapper.vm.$nextTick()
      wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('form-hide')
      await wrapper.vm.$nextTick()
    }

    it('clears selectedItems when the crud form is hidden (cancel)', async () => {
      const wrapper = wrap()
      await pickThenCloseForm(wrapper)
      expect(wrapper.vm.$.setupState.selectedItems).toEqual([])
    })

    it('disables the Add button again after a cancelled selection', async () => {
      const wrapper = wrap()
      const addBtn = () =>
        wrapper
          .findAllComponents({ name: 'MButton' })
          .find((b) => b.attributes('id') === 'update-add-btn')
      wrapper.findComponent({ name: 'AddBaselineForm' }).vm.$emit('selection-change', [{ id: 50 }])
      await wrapper.vm.$nextTick()
      expect(addBtn().vm.$attrs.disabled).toBe(false)

      wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('form-hide')
      await wrapper.vm.$nextTick()
      expect(addBtn().vm.$attrs.disabled).toBe(true)
    })

    it('does not send the cancelled baseline id on the next add', async () => {
      const wrapper = wrap({ resourceId: 10 })
      await pickThenCloseForm(wrapper)
      await wrapper.vm.$.setupState.addSummaryBaselines({})
      expect(mockCreateBaseline).toHaveBeenCalledWith(10, [])
    })
  })

  it('refresh does not throw when listRef is null', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.listRef = null
    expect(() => state.refresh()).not.toThrow()
  })

  // ── Empty state vs loading ──

  const crudStub = (loading) => ({
    ...extraStubs,
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      template: `<div><slot name="add-controls" :items="[]" :loading="${loading}" :create="() => {}" /><slot name="waiting" /></div>`,
    },
  })

  it('shows the empty state once loading has finished with no baseline', () => {
    const wrapper = shallowMount(BaselineList, {
      props: defaultProps,
      global: { stubs: crudStub(false) },
    })
    expect(wrapper.find('.baseline-empty').exists()).toBe(true)
  })

  it('holds the empty state back while the baseline is still loading', () => {
    const wrapper = shallowMount(BaselineList, {
      props: defaultProps,
      global: { stubs: crudStub(true) },
    })
    expect(wrapper.find('.baseline-empty').exists()).toBe(false)
  })

  it('provides a single-card skeleton for the wait', () => {
    const wrapper = shallowMount(BaselineList, {
      props: defaultProps,
      global: {
        stubs: {
          ...crudStub(true),
          FlotoCardSkeleton: {
            name: 'FlotoCardSkeleton',
            props: ['cardCount', 'colSize'],
            template: '<div />',
          },
        },
      },
    })
    expect(wrapper.findComponent({ name: 'FlotoCardSkeleton' }).props('cardCount')).toBe(1)
  })

  // ── Baseline card actions ──

  const cardStubs = {
    ...extraStubs,
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      template:
        '<div><slot name="list-items" :items="[{ id: 1, name: \'BAS-1\', displayName: \'Base\', rules: [] }]" :edit="() => {}" :remove="() => {}" /></div>',
    },
    MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  }

  it('history action navigates to the History tab on baseline_history', async () => {
    const wrapper = shallowMount(BaselineList, {
      props: defaultProps,
      global: { stubs: cardStubs },
    })
    const buttons = wrapper.findAll('.baseline-card-actions .baseline-card-action')
    await buttons[1].trigger('click')
    expect(wrapper.emitted('navigate-tab')).toEqual([
      ['history', { historyType: 'baseline_history' }],
    ])
  })

  it('keeps view and history actions but hides change/delete when disabled', () => {
    const wrapper = shallowMount(BaselineList, {
      props: { ...defaultProps, disabled: true },
      global: { stubs: cardStubs },
    })
    expect(wrapper.find('.baseline-card-actions').exists()).toBe(true)
    expect(wrapper.findAll('.baseline-card-action')).toHaveLength(2)
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })
})

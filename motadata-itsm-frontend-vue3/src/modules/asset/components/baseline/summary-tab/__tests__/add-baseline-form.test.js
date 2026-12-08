import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'FlatQualificationRest', quals })),
  buildRelationalQualificationStructure: vi.fn((key, operator, value) => ({
    type: 'RelationalQualificationRest',
    key,
    operator,
    value,
  })),
  transformBatchQualForServer: vi.fn((quals, operator) => ({
    type: 'BatchQualificationRest',
    quals,
    operator: operator || 'and',
  })),
}))

vi.mock('../../../../asset-api', () => ({
  getSummaryBaselinesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AddBaselineForm from '../add-baseline-form.vue'

describe('baseline/summary-tab/add-baseline-form.vue', () => {
  const resource = { assetTypeId: 7 }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(AddBaselineForm, { props: { resource } })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name AddBaselineForm', () => {
    const wrapper = shallowMountWithPlugins(AddBaselineForm, { props: { resource } })
    expect(wrapper.vm.$options.name).toBe('AddBaselineForm')
  })

  it('wires the search MInput to refreshList via @enterKey, not @update', () => {
    const wrapper = shallowMountWithPlugins(AddBaselineForm, {
      props: { resource },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="add-controls" :refresh-list="() => {}" /></div>',
          },
        },
      },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
    expect(Object.keys(input.vm.$attrs)).not.toContain('onUpdate')
    expect(input.vm.$attrs).toHaveProperty('onEnterKey')
  })

  it('default fetch includes only the published-status qualification (no search, no exclusion)', async () => {
    const { getSummaryBaselinesApi } = await import('../../../../asset-api')
    const wrapper = shallowMountWithPlugins(AddBaselineForm, { props: { resource } })
    await wrapper.vm.$.setupState.getSummaryBaselines()

    expect(getSummaryBaselinesApi).toHaveBeenCalledTimes(1)
    const [assetTypeId, criteria] = getSummaryBaselinesApi.mock.calls[0]
    expect(assetTypeId).toBe(7)
    expect(criteria.qualDetails.quals).toHaveLength(1)
    expect(criteria.qualDetails.quals[0]).toMatchObject({
      key: 'status',
      operator: 'equal',
      value: 'published',
    })
  })

  it('regression: entering a search term and refreshing filters by Baseline ID OR Name', async () => {
    const { getSummaryBaselinesApi } = await import('../../../../asset-api')
    const wrapper = shallowMountWithPlugins(AddBaselineForm, { props: { resource } })
    const setup = wrapper.vm.$.setupState

    setup.searchTerm = 'BAS-1'
    await wrapper.vm.$nextTick()
    await setup.getSummaryBaselines()

    const [, criteria] = getSummaryBaselinesApi.mock.calls[0]
    const searchQual = criteria.qualDetails.quals.find((q) => q.type === 'BatchQualificationRest')

    expect(searchQual).toBeTruthy()
    expect(searchQual.operator).toBe('or')
    expect(searchQual.quals).toHaveLength(2)
    expect(searchQual.quals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'name', operator: 'contains', value: 'BAS-1' }),
        expect.objectContaining({ key: 'displayName', operator: 'contains', value: 'BAS-1' }),
      ])
    )
  })

  it('excludes the current baseline via not_equal when baselineData.baselineId is provided', async () => {
    const { getSummaryBaselinesApi } = await import('../../../../asset-api')
    const wrapper = shallowMountWithPlugins(AddBaselineForm, {
      props: { resource, baselineData: { baselineId: 99 } },
    })
    await wrapper.vm.$.setupState.getSummaryBaselines()

    const [, criteria] = getSummaryBaselinesApi.mock.calls[0]
    const exclusionQual = criteria.qualDetails.quals.find((q) => q.key === 'id')

    expect(exclusionQual).toMatchObject({ key: 'id', operator: 'not_equal', value: 99 })
  })

  it('non-matching search still returns an empty result set from the API (no client-side bypass)', async () => {
    const { getSummaryBaselinesApi } = await import('../../../../asset-api')
    getSummaryBaselinesApi.mockResolvedValueOnce({ items: [], total: 0 })

    const wrapper = shallowMountWithPlugins(AddBaselineForm, { props: { resource } })
    const setup = wrapper.vm.$.setupState
    setup.searchTerm = 'no-such-baseline'
    await wrapper.vm.$nextTick()

    const result = await setup.getSummaryBaselines()
    expect(result).toEqual({ items: [], total: 0 })
  })
})

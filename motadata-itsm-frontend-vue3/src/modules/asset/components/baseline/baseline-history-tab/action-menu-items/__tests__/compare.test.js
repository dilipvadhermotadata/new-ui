import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ accessToken: 'mock-token-123' }),
}))

vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getSupportedDataApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  compareBaselienApi: vi.fn(() =>
    Promise.resolve({
      items: [{ baseline1Name: 'B1', baseline2Name: 'B2' }],
    })
  ),
}))

vi.mock('@/data/baseline', () => ({
  transformRuleValue: vi.fn((v) => v),
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div class="stub-ExportButton"><slot name="trigger" /></div>',
    props: ['buttonText', 'header', 'options', 'formatOptions'],
    emits: ['submit'],
  },
}))

vi.mock('@/components/baseline-attribute-component/baseline-attribute-field-element.vue', () => ({
  default: {
    name: 'AttributeFieldElement',
    template: '<div class="stub-AttributeFieldElement" />',
    props: ['column', 'item', 'disabled'],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import Compare from '../compare.vue'

const defaultItems = [
  { id: 10, name: 'Baseline-10', rules: [] },
  { id: 20, name: 'Baseline-20', rules: [] },
]

describe('action-menu-items/compare.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('mounts without errors', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with drawer closed (showDrawer = false)', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    const setup = wrapper.vm.$.setupState
    expect(setup.showDrawer).toBe(false)
  })

  it('exposes open() method that sets showDrawer to true', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
  })

  it('selectedItemIds computed returns ids of both selected items', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    const setup = wrapper.vm.$.setupState
    expect(setup.selectedItemIds).toEqual([10, 20])
  })

  it('tableColumns computed has 3 columns', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    const setup = wrapper.vm.$.setupState
    expect(setup.tableColumns).toHaveLength(3)
  })

  it('tableColumns contains fieldName, baselineOneValue, baselineTwoValue keys', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('fieldName')
    expect(keys).toContain('baselineOneValue')
    expect(keys).toContain('baselineTwoValue')
  })

  it('calls getSupportedDataApi on mount', async () => {
    const { getSupportedDataApi } =
      await import('@/modules/asset-management/api/manage-baseline-api')
    getSupportedDataApi.mockResolvedValue({ items: [{ key: 'cpu' }] })

    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    await wrapper.vm.$nextTick()
    expect(getSupportedDataApi).toHaveBeenCalled()
  })

  it('triggerAction emits trigger and opens drawer after delay for valid ids', () => {
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
  })

  it('triggerAction does NOT open drawer when any id is 0 or negative', () => {
    const items = [
      { id: 0, name: 'B1' },
      { id: 20, name: 'B2' },
    ]
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: items },
    })
    wrapper.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('handleExportBaselineCompare opens a new window with correct URL', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    wrapper.vm.$.setupState.handleExportBaselineCompare({ exportFormat: 'pdf' })
    expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('baseline1=10'), '__blank')
    expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('baseline2=20'), '__blank')
    openSpy.mockRestore()
  })

  it('prepareItem returns object with value from transformRuleValue', async () => {
    const { transformRuleValue } = await import('@/data/baseline')
    transformRuleValue.mockReturnValue('transformed')
    const wrapper = mountWithPlugins(Compare, {
      props: { selectedItems: defaultItems },
    })
    const result = wrapper.vm.$.setupState.prepareItem({ fieldKey: 'cpu', fieldName: 'CPU' }, 'raw')
    expect(result.value).toBe('transformed')
  })
})

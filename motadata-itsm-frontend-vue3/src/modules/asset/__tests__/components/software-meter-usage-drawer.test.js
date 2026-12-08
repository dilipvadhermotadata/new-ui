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

vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue',
  () => ({
    default: { name: 'BoxNode', template: '<div />' },
  })
)

vi.mock('moment', () => {
  const m = () => ({
    subtract: () => m(),
    add: () => m(),
    startOf: () => m(),
    endOf: () => m(),
    unix: () => 1000,
  })
  m.subtract = m
  m.add = m
  m.startOf = m
  m.endOf = m
  m.unix = () => 1000
  return { default: m }
})

vi.mock('@/components/paginated-crud.vue', () => ({
  default: {
    name: 'PaginatedCrud',
    template: '<div><slot /><slot name="form" /><slot name="trigger" /></div>',
  },
}))

vi.mock('../../software-meter-api', () => ({
  getSoftwareUsageApi: vi.fn().mockResolvedValue({ items: [], usageDuration: 0 }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v || '---'),
}))

vi.mock('@/filters/duration', () => ({
  default: vi.fn((v) => v || '---'),
}))

import SoftwareMeterUsageDrawer from '../../components/software-meter-tab/software-meter-usage-drawer.vue'

describe('SoftwareMeterUsageDrawer', () => {
  const defaultProps = {
    resourceId: 1,
    agentId: 1,
    resource: { id: 1, name: 'Test Meter' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(SoftwareMeterUsageDrawer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink', () => {
    const wrapper = wrap()
    const link = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(link.exists()).toBe(true)
  })

  it('renders FlotoDrawer', () => {
    const wrapper = wrap()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('agentId')).toBe(1)
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('has table columns defined', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBeGreaterThan(0)
  })

  // ── Function coverage tests ──

  it('triggerDrawer sets isDrawerOpen to true after timeout', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
    state.triggerDrawer()
    vi.advanceTimersByTime(200)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide sets isDrawerOpen to false after timeout', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.handleHide()
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('handleHide resets a custom date range back to the default 7-day range', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const defaultStart = state.startDate
    const defaultEnd = state.endDate
    state.isDrawerOpen = true
    state.startDate = 5000000
    state.endDate = 9000000
    state.handleHide()
    vi.advanceTimersByTime(400)
    expect(state.startDate).toBe(defaultStart)
    expect(state.endDate).toBe(defaultEnd)
    vi.useRealTimers()
  })

  it('reopening the drawer after hide fetches usage with the default date range', async () => {
    vi.useFakeTimers()
    const { getSoftwareUsageApi } = await import('../../software-meter-api')
    getSoftwareUsageApi.mockResolvedValue({ items: [], usageDuration: 0 })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const defaultRange = { startDate: state.startDate, endDate: state.endDate }
    state.isDrawerOpen = true
    state.startDate = 5000000
    state.endDate = 9000000
    state.handleHide()
    vi.advanceTimersByTime(400)
    state.triggerDrawer()
    vi.advanceTimersByTime(200)
    await state.getSoftwareUsage()
    expect(getSoftwareUsageApi).toHaveBeenLastCalledWith(1, 1, defaultRange)
    vi.useRealTimers()
  })

  it('handleSearchSubmit increments renderCount', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const before = state.renderCount
    state.handleSearchSubmit()
    expect(state.renderCount).toBe(before + 1)
  })

  it('submitForm does nothing when processing is true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.processing = true
    const mockSubmit = vi.fn()
    state.formRef = { submit: mockSubmit }
    state.submitForm()
    expect(mockSubmit).not.toHaveBeenCalled()
  })

  it('submitForm calls formRef.submit when not processing', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.processing = false
    const mockSubmit = vi.fn()
    state.formRef = { submit: mockSubmit }
    state.submitForm()
    expect(mockSubmit).toHaveBeenCalled()
  })

  it('formatDateTime delegates to datetime filter', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.formatDateTime(12345)
    expect(result).toBeDefined()
  })

  it('formatDuration delegates to duration filter', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.formatDuration(60000)
    expect(result).toBeDefined()
  })

  it('getSoftwareUsage calls API and returns items on success', async () => {
    const { getSoftwareUsageApi } = await import('../../software-meter-api')
    getSoftwareUsageApi.mockResolvedValue({ items: [{ id: 1 }], usageDuration: 5000 })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = await state.getSoftwareUsage()
    expect(result).toEqual([{ id: 1 }])
    expect(state.processing).toBe(false)
    expect(state.usageInfo.usageDuration).toBe(5000)
  })

  it('getSoftwareUsage handles API error gracefully', async () => {
    const { getSoftwareUsageApi } = await import('../../software-meter-api')
    getSoftwareUsageApi.mockRejectedValue(new Error('fail'))
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getSoftwareUsage()
    expect(state.processing).toBe(false)
    expect(state.usageInfo).toEqual({})
  })

  it('tableColumns computed returns correct keys', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('dayWiseUsage')
    expect(keys).toContain('usageDuration')
  })

  // ── Additional function coverage tests ──

  it('startDate is initialized with a numeric value', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.startDate).toBe('number')
  })

  it('endDate is initialized with a numeric value', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.endDate).toBe('number')
  })

  it('usageInfo is initially an empty object', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.usageInfo).toEqual({})
  })

  it('renderCount is initially 1', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.renderCount).toBe(1)
  })

  it('processing is initially false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('tableColumns has exactly 2 columns', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toHaveLength(2)
  })

  it('tableColumns first entry has name from tc(date)', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns[0].name).toBe('date')
    expect(state.tableColumns[1].name).toBe('usage_duration')
  })

  it('submitForm does nothing when formRef is null and not processing', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.processing = false
    state.formRef = null
    // Should not throw
    state.submitForm()
  })

  it('getSoftwareUsage sets processing to true during API call', async () => {
    const { getSoftwareUsageApi } = await import('../../software-meter-api')
    let resolvePromise
    getSoftwareUsageApi.mockReturnValue(
      new Promise((resolve) => {
        resolvePromise = resolve
      })
    )
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const promise = state.getSoftwareUsage()
    expect(state.processing).toBe(true)
    resolvePromise({ items: [], usageDuration: 0 })
    await promise
    expect(state.processing).toBe(false)
  })

  it('resource prop defaults to empty object', () => {
    const wrapper = wrap({ resource: undefined })
    expect(wrapper.exists()).toBe(true)
  })

  // ── Template event handler coverage tests ──

  it('FlotoDrawer v-model:open handler updates isDrawerOpen (onUpdate:open)', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
    await drawer.vm.$emit('update:open', false)
    await wrapper.vm.$nextTick()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('FlotoDrawer @hide handler calls handleHide', async () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('hide')
    vi.advanceTimersByTime(400)
    expect(state.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('FlotoFormItem for startDate v-model handler updates startDate', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThanOrEqual(2)
    await items[0].vm.$emit('update:modelValue', 5000000)
    await wrapper.vm.$nextTick()
    expect(state.startDate).toBe(5000000)
  })

  it('FlotoFormItem for endDate v-model handler updates endDate', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThanOrEqual(2)
    await items[1].vm.$emit('update:modelValue', 9000000)
    await wrapper.vm.$nextTick()
    expect(state.endDate).toBe(9000000)
  })

  it('FlotoDatePicker for startDate v-model handler updates startDate', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const datePickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(datePickers.length).toBeGreaterThanOrEqual(2)
    await datePickers[0].vm.$emit('update:modelValue', 1111111)
    await wrapper.vm.$nextTick()
    expect(state.startDate).toBe(1111111)
  })

  it('FlotoDatePicker for endDate v-model handler updates endDate', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const datePickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(datePickers.length).toBeGreaterThanOrEqual(2)
    await datePickers[1].vm.$emit('update:modelValue', 2222222)
    await wrapper.vm.$nextTick()
    expect(state.endDate).toBe(2222222)
  })
})

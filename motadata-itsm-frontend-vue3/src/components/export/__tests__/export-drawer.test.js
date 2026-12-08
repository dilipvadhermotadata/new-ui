import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { mockGetExportAvailableColumnsApi, mockErrorNotification } = vi.hoisted(() => ({
  mockGetExportAvailableColumnsApi: vi.fn(),
  mockErrorNotification: vi.fn(),
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  getExportAvailableColumnsApi: (...args) => mockGetExportAvailableColumnsApi(...args),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: mockErrorNotification,
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: false }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: null }),
}))

vi.mock('@/utils/arr', () => ({
  searchList: vi.fn((list, query, key) =>
    list.filter((item) => String(item[key] || '').toLowerCase().includes(query.toLowerCase()))
  ),
}))

vi.mock('@/modules/reports/components/form-components/column-selection-list.vue', () => ({
  default: {
    name: 'ColumnSelectionList',
    props: ['modelValue', 'columns', 'query'],
    emits: ['update:modelValue'],
    template: '<div class="column-selection-list" />',
  },
}))

vi.mock('@/components/crud/_base-drawer-form.vue', () => ({
  default: {
    name: 'FlotoDrawerForm',
    props: ['open', 'width', 'scrolledContent'],
    emits: ['submit', 'cancel', 'show'],
    template: '<div class="drawer-form"><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" /></div>',
  },
}))

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k }),
  createI18n: () => ({ global: { t: (k) => k, locale: { value: 'en' } }, install: vi.fn() }),
}))

import ExportDrawer from '../export-drawer.vue'

const createFn = vi.fn().mockResolvedValue({})

const defaultProps = {
  moduleName: 'request',
  createFn,
}

describe('ExportDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetExportAvailableColumnsApi.mockResolvedValue({
      exportColumns: [
        { key: 'subject', text: 'Subject' },
        { key: 'status', text: 'Status' },
      ],
    })
  })

  it('renders without errors', () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('formatOptions includes csv and excel', () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const values = state.formatOptions.map((o) => o.value)
    expect(values).toContain('csv')
    expect(values).toContain('excel')
  })

  it('formatOptions includes pdf when allowPdf is true', () => {
    const wrapper = mount(ExportDrawer, {
      props: { ...defaultProps, allowPdf: true },
    })
    const state = wrapper.vm.$.setupState
    const values = state.formatOptions.map((o) => o.value)
    expect(values).toContain('pdf')
  })

  it('handleOpen sets isOpen to true', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleOpen()
    await wrapper.vm.$nextTick()
    expect(state.isOpen).toBe(true)
  })

  it('handleSelectAll selects all columns', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.availableColumns = [{ key: 'subject' }, { key: 'status' }]
    state.handleSelectAll(true)
    await wrapper.vm.$nextTick()
    expect(state.data.columns).toHaveLength(2)
  })

  it('handleSelectAll deselects all columns when false', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.data.columns = ['subject', 'status']
    state.handleSelectAll(false)
    await wrapper.vm.$nextTick()
    expect(state.data.columns).toHaveLength(0)
  })

  it('getSupportData fetches and sets availableColumns', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await state.getSupportData()
    expect(mockGetExportAvailableColumnsApi).toHaveBeenCalledWith('request', {})
    expect(state.availableColumns).toHaveLength(2)
  })

  it('getSupportData uses supportedDataFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({
      exportColumns: [{ key: 'name', text: 'Name' }],
    })
    const wrapper = mount(ExportDrawer, {
      props: { ...defaultProps, supportedDataFn: customFn },
    })
    const state = wrapper.vm.$.setupState
    await state.getSupportData()
    expect(customFn).toHaveBeenCalled()
    expect(mockGetExportAvailableColumnsApi).not.toHaveBeenCalled()
  })

  it('onExport shows errorNotification when no columns selected', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.data.columns = []
    await state.onExport()
    expect(mockErrorNotification).toHaveBeenCalled()
    expect(createFn).not.toHaveBeenCalled()
  })

  it('onExport calls createFn with data when columns selected', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.data.columns = ['subject']
    await state.onExport()
    expect(createFn).toHaveBeenCalledWith(expect.objectContaining({ columns: ['subject'] }))
  })

  it('onCancel resets data and emits update:open false', async () => {
    const wrapper = mount(ExportDrawer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.data.columns = ['subject', 'status']
    state.onCancel()
    await wrapper.vm.$nextTick()
    expect(state.data.columns).toHaveLength(0)
    expect(state.data.exportFormat).toBe('csv')
    expect(wrapper.emitted('update:open')).toBeTruthy()
    expect(wrapper.emitted('update:open').at(-1)[0]).toBe(false)
  })
})

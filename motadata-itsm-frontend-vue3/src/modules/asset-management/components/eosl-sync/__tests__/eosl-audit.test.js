import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('./eosl-management-api', () => ({
  downloadAuditApi: vi.fn(() => Promise.resolve()),
  getEoslSyncAuditApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

// Mock the api file at path relative to the component
vi.mock('../eosl-management-api', () => ({
  downloadAuditApi: vi.fn(() => Promise.resolve()),
  getEoslSyncAuditApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))

vi.mock('@/utils/object-difference', () => ({
  getValueExistProperties: vi.fn((d) => d),
}))

vi.mock('@/constants', () => ({
  default: { ADMIN_AUDIT: 'admin_audit' },
}))

vi.mock('@/modules/organization/components/admin-audit/audit-filter-picker.vue', () => ({
  default: {
    name: 'AuditFilterPicker',
    template: '<div class="stub-AuditFilterPicker" />',
    props: ['modelValue', 'allowedFields'],
    emits: ['change', 'close', 'update:modelValue'],
  },
}))

vi.mock('@/modules/organization/components/admin-audit/admin-audit-list.vue', () => ({
  default: {
    name: 'EoslAuditList',
    template: '<div class="stub-EoslAuditList" />',
    props: ['fetchFn'],
    expose: ['refresh'],
  },
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div class="stub-ExportButton"><slot name="trigger" /></div>',
    props: [
      'buttonText',
      'header',
      'fileName',
      'options',
      'defaultData',
      'downloadFn',
      'allowPasswordProtected',
    ],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import EoslAudit from '../eosl-audit.vue'

describe('eosl-sync/eosl-audit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name EoslAudit', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    expect(wrapper.vm.$options.name).toBe('EoslAudit')
  })

  it('starts with showTimeFilter false', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.showTimeFilter).toBe(false)
  })

  it('starts with items as empty array', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.items).toEqual([])
  })

  it('dataFilter has refModel set to eosl_sync_settings', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.dataFilter.refModel).toEqual(['eosl_sync_settings'])
  })

  it('dataFilter has startDate and endDate set', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.dataFilter.startDate).toBeDefined()
    expect(setup.dataFilter.endDate).toBeDefined()
  })

  it('refresh calls list.value.refresh()', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    setup.list = { refresh: vi.fn() }
    setup.refresh()
    expect(setup.list.refresh).toHaveBeenCalled()
  })

  it('refresh does not throw when list is null', () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    setup.list = null
    expect(() => setup.refresh()).not.toThrow()
  })

  it('filterChanged updates dataFilter and calls refresh', async () => {
    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    const refreshSpy = vi.fn()
    setup.list = { refresh: refreshSpy }

    setup.filterChanged({ technicianIds: [5], ipAddress: '192.168.1.1' })
    await wrapper.vm.$nextTick()
    expect(setup.dataFilter.technicianIds).toEqual([5])
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('handleDownload returns result from downloadAuditApi', async () => {
    const { downloadAuditApi } = await import('../eosl-management-api')
    downloadAuditApi.mockResolvedValue('download-ref')

    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    await setup.handleDownload({ exportFormat: 'pdf' })
    expect(downloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ exportFormat: 'pdf', model: 'admin_audit' })
    )
  })

  it('getEoslAuditItems stores items from api response', async () => {
    const { getEoslSyncAuditApi } = await import('../eosl-management-api')
    getEoslSyncAuditApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })

    const wrapper = mountWithPlugins(EoslAudit)
    const setup = wrapper.vm.$.setupState
    await setup.getEoslAuditItems(10, 0)
    expect(setup.items).toEqual([{ id: 1 }])
  })
})

describe('eosl-sync/eosl-audit.vue header slots', () => {
  const HeaderStub = {
    name: 'FlotoPageHeader',
    template: '<div><slot name="after-title" /><slot name="additional-rows" /></div>',
  }
  const mountHeader = (opts = {}) =>
    mountWithPlugins(EoslAudit, {
      global: {
        stubs: {
          FlotoPageHeader: HeaderStub,
          FlotoExpand: { template: '<div><slot /></div>' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
      ...opts,
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the date range and no export button without items', () => {
    const wrapper = mountHeader()
    const { startDate, endDate } = wrapper.vm.$.setupState.dataFilter
    expect(wrapper.text()).toContain(String(startDate))
    expect(wrapper.text()).toContain(String(endDate))
    expect(wrapper.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
  })

  it('filter button toggles the filter picker', async () => {
    const wrapper = mountHeader()
    const [filterBtn] = wrapper.findAllComponents({ name: 'MButton' })
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
    await filterBtn.trigger('click')
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(true)
    wrapper.findComponent({ name: 'AuditFilterPicker' }).vm.$emit('close')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
  })

  it('picker change replaces filter and refreshes the list', async () => {
    const wrapper = mountHeader()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.list = { refresh }
    wrapper.vm.$.setupState.showTimeFilter = true
    await wrapper.vm.$nextTick()
    const picker = wrapper.findComponent({ name: 'AuditFilterPicker' })
    picker.vm.$emit('update:modelValue', { ipAddress: '1.1.1.1' })
    picker.vm.$emit('change', { ipAddress: '2.2.2.2' })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.dataFilter).toEqual({ ipAddress: '2.2.2.2' })
    expect(refresh).toHaveBeenCalled()
  })

  it('refresh button refreshes the list', async () => {
    const wrapper = mountHeader()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.list = { refresh }
    await wrapper.findAllComponents({ name: 'MButton' })[1].trigger('click')
    expect(refresh).toHaveBeenCalled()
  })

  it('shows the export button once items are loaded and downloads via API', async () => {
    const { downloadAuditApi } = await import('../eosl-management-api')
    const wrapper = mountHeader()
    wrapper.vm.$.setupState.items = [{ id: 1 }]
    await wrapper.vm.$nextTick()
    const exportBtn = wrapper.findComponent({ name: 'ExportButton' })
    expect(exportBtn.exists()).toBe(true)
    await exportBtn.props('downloadFn')({ exportFormat: 'excel' })
    expect(downloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ exportFormat: 'excel', model: 'admin_audit' })
    )
  })
})

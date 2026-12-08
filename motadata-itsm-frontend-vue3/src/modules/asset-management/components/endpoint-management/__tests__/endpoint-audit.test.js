import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  }
})

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getEndpointAuditApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@modules/organization/admin-audit-api', () => ({
  downloadAuditApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))

vi.mock('@utils/object-difference', () => ({
  getValueExistProperties: vi.fn((d) => d),
}))

vi.mock('@/constants', () => ({
  default: { ADMIN_AUDIT: 'admin_audit' },
}))

vi.mock('@modules/organization/components/admin-audit/audit-filter-picker.vue', () => ({
  default: {
    name: 'AuditFilterPicker',
    template: '<div class="stub-AuditFilterPicker" />',
    props: ['modelValue', 'allowedFields'],
    emits: ['change', 'close', 'update:modelValue'],
  },
}))

vi.mock('@modules/organization/components/admin-audit/admin-audit-list.vue', () => ({
  default: {
    name: 'EndpointAuditList',
    template: '<div class="stub-EndpointAuditList" />',
    props: ['fetchFn'],
    expose: ['refresh'],
  },
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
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
import EndpointAudit from '../endpoint-audit.vue'

describe('endpoint-management/endpoint-audit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name EndpointAudit', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    expect(wrapper.vm.$options.name).toBe('EndpointAudit')
  })

  it('starts with showTimeFilter false', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.showTimeFilter).toBe(false)
  })

  it('starts with items as empty array', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.items).toEqual([])
  })

  it('dataFilter has refModel set to endpoint_scope', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.dataFilter.refModel).toEqual(['endpoint_scope'])
  })

  it('dataFilter has startDate and endDate initialized', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    expect(setup.dataFilter.startDate).toBeDefined()
    expect(setup.dataFilter.endDate).toBeDefined()
    expect(setup.dataFilter.startDate).toBeLessThan(setup.dataFilter.endDate)
  })

  it('refresh calls listRef.value?.refresh()', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    const refreshMock = vi.fn()
    setup.listRef = { refresh: refreshMock }
    setup.refresh()
    expect(refreshMock).toHaveBeenCalled()
  })

  it('refresh does not throw when listRef is null', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    setup.listRef = null
    expect(() => setup.refresh()).not.toThrow()
  })

  it('filterChanged merges data into dataFilter and calls refresh', async () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    const refreshMock = vi.fn()
    setup.listRef = { refresh: refreshMock }

    setup.filterChanged({ ipAddress: '10.0.0.1' })
    await wrapper.vm.$nextTick()
    expect(setup.dataFilter.ipAddress).toBe('10.0.0.1')
    expect(refreshMock).toHaveBeenCalled()
  })

  it('handleDownload calls downloadAuditApi with model and exportFormat', async () => {
    const { downloadAuditApi } = await import('@modules/organization/admin-audit-api')
    downloadAuditApi.mockResolvedValue()

    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    await setup.handleDownload({ exportFormat: 'excel' })
    expect(downloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'admin_audit',
        exportFormat: 'excel',
      })
    )
  })

  it('getEndpointAuditItems stores items from api response', async () => {
    const { getEndpointAuditApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    getEndpointAuditApi.mockResolvedValue({ items: [{ id: 99 }], total: 1 })

    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    const result = await setup.getEndpointAuditItems(10, 0)
    expect(setup.items).toEqual([{ id: 99 }])
    expect(result.total).toBe(1)
  })

  it('getEndpointAuditItems calls getEndpointAuditApi with limit and offset', async () => {
    const { getEndpointAuditApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    getEndpointAuditApi.mockResolvedValue({ items: [], total: 0 })

    const wrapper = mountWithPlugins(EndpointAudit)
    const setup = wrapper.vm.$.setupState
    await setup.getEndpointAuditItems(25, 50)
    expect(getEndpointAuditApi).toHaveBeenCalledWith(expect.any(Object), 25, 50)
  })

  it('renders the endpoint audit list inside the page', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    expect(wrapper.findComponent({ name: 'EndpointAuditList' }).exists()).toBe(true)
  })

  it('ExportButton is hidden when items array is empty', () => {
    const wrapper = mountWithPlugins(EndpointAudit)
    const exportButton = wrapper.findComponent({ name: 'ExportButton' })
    // items is empty so ExportButton should not be rendered
    expect(exportButton.exists()).toBe(false)
  })
})

describe('endpoint-audit.vue - header slots', () => {
  const HeaderStub = {
    name: 'FlotoPageHeader',
    setup:
      (_, { slots }) =>
      () => [slots['after-title']?.(), slots['additional-rows']?.()],
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }
  const build = () =>
    mountWithPlugins(EndpointAudit, {
      global: { stubs: { FlotoPageHeader: HeaderStub, MTooltip: TooltipStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the date range from the filter', () => {
    const wrapper = build()
    const { dataFilter } = wrapper.vm.$.setupState
    expect(wrapper.find('small').text()).toBe(`${dataFilter.startDate} - ${dataFilter.endDate}`)
  })

  it('the filter button toggles the time filter picker', async () => {
    const wrapper = build()
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
    const filterBtn = wrapper.findAllComponents({ name: 'MButton' })[0]
    await filterBtn.trigger('click')
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(true)
    await filterBtn.trigger('click')
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
  })

  it('picker change merges the filter and refreshes; close hides the picker', async () => {
    const wrapper = build()
    wrapper.vm.$.setupState.showTimeFilter = true
    await wrapper.vm.$nextTick()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh }
    const picker = wrapper.findComponent({ name: 'AuditFilterPicker' })
    picker.vm.$emit('change', { displayName: 'srv' })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.dataFilter.displayName).toBe('srv')
    expect(refresh).toHaveBeenCalled()
    picker.vm.$emit('close')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(false)
  })

  it('the refresh button refreshes the list', async () => {
    const wrapper = build()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh }
    await wrapper.findAllComponents({ name: 'MButton' })[1].trigger('click')
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('shows the export button once items exist and forwards the download to the api', async () => {
    const { getEndpointAuditApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    const { downloadAuditApi } = await import('@modules/organization/admin-audit-api')
    getEndpointAuditApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = build()
    await wrapper.vm.$.setupState.getEndpointAuditItems(10, 0)
    await wrapper.vm.$nextTick()
    const exportBtn = wrapper.findComponent({ name: 'ExportButton' })
    expect(exportBtn.exists()).toBe(true)
    await exportBtn.props('downloadFn')({ exportFormat: 'pdf' })
    expect(downloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'admin_audit', exportFormat: 'pdf' })
    )
  })
})

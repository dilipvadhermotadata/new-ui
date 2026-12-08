/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/patch-audit.vue
 * @description Tests rendering of audit log list, page header slots, search filtering, and pagination for the PatchAudit component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

// Renders header + after-title + additional-rows slots so patch-audit template is covered
const FixedViewStub = { template: '<div class="fixed-view"><slot /></div>' }
const PageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['title'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'page-header' }, [
        slots.default?.(),
        slots['after-title']?.(),
        slots['additional-rows']?.(),
      ])
  },
}
const ExpandStub = { template: '<div class="expand"><slot /></div>' }
const TooltipStub = {
  setup(_, { slots }) {
    return () => h('div', { class: 'tip' }, [slots.trigger?.(), slots.default?.()])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))
vi.mock('moment', () => {
  const m = () => ({
    subtract: () => ({ startOf: () => ({ unix: () => () => 1000 }) }),
    endOf: () => ({ unix: () => () => 2000 }),
  })
  m.default = m
  return { default: m }
})
vi.mock('../../../patch-management-api', () => ({
  getPatchAuditApi: vi.fn().mockResolvedValue({ items: [{ id: 1 }], total: 1 }),
}))
vi.mock('@modules/organization/admin-audit-api', () => ({
  downloadAuditApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@modules/organization/components/admin-audit/audit-filter-picker.vue', () => ({
  default: {
    name: 'AuditFilterPicker',
    template: '<div />',
    props: ['modelValue', 'allowedFields'],
  },
}))
vi.mock('@modules/organization/components/admin-audit/admin-audit-list.vue', () => ({
  default: { name: 'PatchAuditList', template: '<div />', props: ['fetchFn'] },
}))
vi.mock('@modules/reports/components/export-button.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'ExportButton',
      props: [
        'buttonText',
        'header',
        'fileName',
        'options',
        'defaultData',
        'downloadFn',
        'allowPasswordProtected',
      ],
      setup(_, { slots }) {
        return () => h('div', { class: 'export-btn' }, [slots.trigger?.()])
      },
    },
  }
})
vi.mock('@utils/object-difference', () => ({
  getValueExistProperties: (obj) => obj,
}))
vi.mock('@/constants', () => ({
  default: { ADMIN_AUDIT: 'admin_audit' },
}))
vi.mock('@/filters/datetime.js', () => ({
  default: (value) => `formatted_${value}`,
}))

import PatchAudit from '../patch-audit.vue'
import { getPatchAuditApi } from '../../../patch-management-api'
import { downloadAuditApi } from '@modules/organization/admin-audit-api'

describe('PatchAudit Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchAudit).exists()).toBe(true)
  })

  it('initializes showTimeFilter as false', () => {
    const wrapper = shallowMount(PatchAudit)
    expect(wrapper.vm.showTimeFilter).toBe(false)
  })

  it('dataFilter has refModel set to patch_db_settings', () => {
    const wrapper = shallowMount(PatchAudit)
    expect(wrapper.vm.dataFilter.refModel).toEqual(['patch_db_settings'])
  })

  it('getPatchAuditItems calls API and stores items', async () => {
    const wrapper = shallowMount(PatchAudit)
    const result = await wrapper.vm.getPatchAuditItems(10, 0)
    expect(getPatchAuditApi).toHaveBeenCalled()
    expect(result.items).toEqual([{ id: 1 }])
    expect(wrapper.vm.items).toEqual([{ id: 1 }])
  })

  it('filterChanged updates dataFilter and refreshes list', async () => {
    const wrapper = shallowMount(PatchAudit)
    wrapper.vm.listRef = { refresh: vi.fn() }
    wrapper.vm.filterChanged({ technicianIds: [1] })
    expect(wrapper.vm.dataFilter.technicianIds).toEqual([1])
    await flushPromises()
    expect(wrapper.vm.listRef.refresh).toHaveBeenCalled()
  })

  it('refresh calls listRef.refresh', () => {
    const wrapper = shallowMount(PatchAudit)
    wrapper.vm.listRef = { refresh: vi.fn() }
    wrapper.vm.refresh()
    expect(wrapper.vm.listRef.refresh).toHaveBeenCalled()
  })

  it('handleDownload calls downloadAuditApi with correct format', async () => {
    const wrapper = shallowMount(PatchAudit)
    await wrapper.vm.handleDownload({ exportFormat: 'pdf' })
    expect(downloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'admin_audit',
        exportFormat: 'pdf',
      })
    )
  })

  it('handleDownload passes excel format', async () => {
    const wrapper = shallowMount(PatchAudit)
    await wrapper.vm.handleDownload({ exportFormat: 'excel' })
    expect(downloadAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ exportFormat: 'excel' })
    )
  })

  it('toggle showTimeFilter', () => {
    const wrapper = shallowMount(PatchAudit)
    expect(wrapper.vm.showTimeFilter).toBe(false)
    wrapper.vm.showTimeFilter = true
    expect(wrapper.vm.showTimeFilter).toBe(true)
  })

  it('dataFilter has technicianIds, ipAddress, refModel, event, startDate, endDate', () => {
    const wrapper = shallowMount(PatchAudit)
    expect(wrapper.vm.dataFilter).toHaveProperty('technicianIds')
    expect(wrapper.vm.dataFilter).toHaveProperty('startDate')
    expect(wrapper.vm.dataFilter).toHaveProperty('endDate')
    expect(wrapper.vm.dataFilter).toHaveProperty('event')
  })

  it('items starts empty', () => {
    const wrapper = shallowMount(PatchAudit)
    expect(wrapper.vm.items).toEqual([])
  })

  it('filterChanged with multiple properties', async () => {
    const wrapper = shallowMount(PatchAudit)
    wrapper.vm.listRef = { refresh: vi.fn() }
    wrapper.vm.filterChanged({ technicianIds: [1], ipAddress: '192.168.1.1' })
    expect(wrapper.vm.dataFilter.technicianIds).toEqual([1])
    expect(wrapper.vm.dataFilter.ipAddress).toBe('192.168.1.1')
    await flushPromises()
    expect(wrapper.vm.listRef.refresh).toHaveBeenCalled()
  })

  describe('template rendering', () => {
    const mountFull = async (itemsOverride) => {
      const wrapper = mount(PatchAudit, {
        global: {
          stubs: {
            FlotoFixedView: FixedViewStub,
            FlotoPageHeader: PageHeaderStub,
            FlotoExpand: ExpandStub,
            FlotoScrollView: { template: '<div><slot /></div>' },
            MTooltip: TooltipStub,
          },
        },
      })
      if (itemsOverride) wrapper.vm.items = itemsOverride
      await flushPromises()
      return wrapper
    }

    // Title/description moved to the single admin shell header; this component
    // now renders only its toolbar (filter/refresh) in a title-less header.
    it('renders the filter/refresh toolbar buttons', async () => {
      const wrapper = await mountFull()
      const html = wrapper.html()
      expect(html).toContain('filter')
      expect(html).toContain('refresh')
    })

    it('renders ExportButton when items has entries', async () => {
      const wrapper = await mountFull([{ id: 1 }])
      await flushPromises()
      expect(wrapper.html()).toContain('download')
    })

    it('showTimeFilter toggles AuditFilterPicker visibility', async () => {
      const wrapper = await mountFull()
      wrapper.vm.showTimeFilter = true
      await flushPromises()
      expect(wrapper.findComponent({ name: 'AuditFilterPicker' }).exists()).toBe(true)
    })

    it('formats dateFilter startDate and endDate via datetime filter', async () => {
      const wrapper = await mountFull()
      expect(wrapper.html()).toContain('formatted_')
    })
  })
})

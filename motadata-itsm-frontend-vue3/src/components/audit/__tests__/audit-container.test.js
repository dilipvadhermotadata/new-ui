import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `date:${v}`,
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: { value: 'secret123' },
  }),
}))

vi.mock('@/constants', () => ({
  default: { AUDIT: 'audit' },
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: (v) => `encrypted:${v}`,
}))

vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../api', () => ({
  getAuditApi: vi.fn().mockResolvedValue({
    items: [{ id: 1, text: 'Audit 1' }],
    totalCount: 1,
  }),
}))

vi.mock('./audit.vue', () => ({
  default: {
    name: 'Audit',
    props: ['parentId', 'moduleName'],
    template: '<div class="audit-item" />',
  },
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['buttonText', 'header', 'fileName', 'options', 'defaultData', 'downloadFn'],
    template: '<div class="export-button"><slot name="trigger" /></div>',
  },
}))

import Moment from 'moment'
import AuditContainer from '../audit-container.vue'

const defaultProps = {
  resourceId: 42,
  moduleName: 'request',
}

const mountComp = (props = {}) =>
  mount(AuditContainer, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          props: ['fetchFn', 'scrollable', 'resourceName'],
          template:
            '<div class="crud-container"><slot name="add-controls" :refreshList="() => {}" :items="[]" /><slot name="list-items" :items="[]" /><slot name="no-data" /></div>',
        },
        MTimeline: {
          name: 'MTimeline',
          props: ['mode'],
          template: '<div class="timeline"><slot /></div>',
        },
        MPopover: {
          name: 'MPopover',
          props: ['open', 'trigger', 'placement', 'transitionName'],
          template: '<div class="popover"><slot name="trigger" /><slot name="content" /></div>',
        },
        FlotoForm: {
          name: 'FlotoForm',
          template: '<form><slot /><slot name="submit" /></form>',
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['modelValue', 'label', 'asInput', 'rules'],
          template: '<div class="form-item"><slot /></div>',
        },
        FlotoDatePicker: {
          name: 'FlotoDatePicker',
          props: ['modelValue', 'allowClear', 'appendToBody', 'minDate', 'maxDate'],
          template: '<input class="date-picker" />',
        },
      },
    },
  })

describe('AuditContainer', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the shared detail empty state instead of the generic no-data message', () => {
    const empty = mountComp().findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('no_audit_trail_found')
    expect(empty.props('subtitle')).toBe('no_audit_trail_found_subtitle')
  })

  it('accepts resourceId and moduleName props', () => {
    const wrapper = mountComp({ resourceId: 100, moduleName: 'incident' })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes showSearchRow as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showSearchRow).toBe(false)
  })

  it('initializes searchLoading as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchLoading).toBe(false)
  })

  it('handleFilterOpenChange toggles showSearchRow and reseeds the draft range on open', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.draftStartDate = 1
    state.draftEndDate = 2

    state.handleFilterOpenChange(true)
    await wrapper.vm.$nextTick()
    expect(state.showSearchRow).toBe(true)
    expect(state.draftStartDate).toBe(state.startDate)
    expect(state.draftEndDate).toBe(state.endDate)

    state.handleFilterOpenChange(false)
    await wrapper.vm.$nextTick()
    expect(state.showSearchRow).toBe(false)
  })

  // Guards the fix for the filter closing on date select: the calendars must
  // render inside the popover, not be appended to <body>.
  it('renders both filter date pickers with append-to-body disabled', () => {
    const wrapper = mountComp()
    const pickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(pickers.length).toBe(2)
    pickers.forEach((picker) => {
      expect(picker.props('appendToBody')).toBe(false)
    })
  })

  it('applyFilter commits the draft range, closes the popover and refreshes', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.showSearchRow = true
    state.draftStartDate = 111
    state.draftEndDate = 222

    state.applyFilter(refreshList)
    await wrapper.vm.$nextTick()
    expect(state.startDate).toBe(111)
    expect(state.endDate).toBe(222)
    expect(state.showSearchRow).toBe(false)
    expect(refreshList).toHaveBeenCalled()
  })

  it('clearFilter resets to the default range, closes the popover and refreshes', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.showSearchRow = true
    state.startDate = 111
    state.endDate = 222

    state.clearFilter(refreshList)
    await wrapper.vm.$nextTick()
    expect(state.startDate).not.toBe(111)
    expect(state.endDate).not.toBe(222)
    expect(state.startDate).toBe(state.draftStartDate)
    expect(state.endDate).toBe(state.draftEndDate)
    expect(state.showSearchRow).toBe(false)
    expect(refreshList).toHaveBeenCalled()
  })

  it('getAuditItems calls getAuditApi with correct params', async () => {
    const { getAuditApi } = await import('../api')
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getAuditItems(10, 0)
    expect(getAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: expect.any(Number),
        endDate: expect.any(Number),
      }),
      'request',
      42,
      10,
      0
    )
  })

  it('getAuditItems sets searchLoading during call', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const promise = state.getAuditItems(10, 0)
    // searchLoading should be true during the call
    expect(state.searchLoading).toBe(true)
    await promise
    expect(state.searchLoading).toBe(false)
  })

  it('getAvailableAttachmentPassword returns encrypted protectedPassword when provided', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      protectedPassword: 'mypass',
      enabled: true,
    })
    expect(result).toBe('encrypted:mypass')
  })

  it('getAvailableAttachmentPassword returns empty string when not enabled', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.getAvailableAttachmentPassword({
      enabled: false,
    })
    expect(result).toBe('')
  })

  it('handleDownload calls downloadApi with correct structure', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleDownload({ exportFormat: 'pdf', enabled: false })
    expect(downloadApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({
        model: 'audit',
        exportFormat: 'pdf',
        auditExportDataRest: expect.objectContaining({
          refModel: 'request',
          refId: 42,
        }),
      })
    )
  })
  it('defaults startDate to six months ago when no createdAt is given', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.startDate).toBe(
      Moment().subtract(6, 'months').startOf('day').unix() * 1000
    )
  })

  it('defaults startDate to the ticket creation date when createdAt is given', () => {
    const createdAt = Moment().subtract(3, 'years').valueOf()
    const wrapper = mountComp({ createdAt })
    expect(wrapper.vm.$.setupState.startDate).toBe(Moment(createdAt).startOf('day').unix() * 1000)
  })

  it('queries audit records from the ticket creation date when createdAt is given', async () => {
    const { getAuditApi } = await import('../api')
    getAuditApi.mockClear()
    const createdAt = Moment().subtract(3, 'years').valueOf()
    const wrapper = mountComp({ createdAt })
    await wrapper.vm.$.setupState.getAuditItems(10, 0)
    expect(getAuditApi).toHaveBeenCalledWith(
      expect.objectContaining({ startDate: Moment(createdAt).startOf('day').unix() * 1000 }),
      'request',
      42,
      10,
      0
    )
  })

  it('exports audit records from the ticket creation date when createdAt is given', async () => {
    const { downloadApi } = await import('@/modules/reports/reports-api')
    downloadApi.mockClear()
    const createdAt = Moment().subtract(3, 'years').valueOf()
    const wrapper = mountComp({ createdAt })
    await wrapper.vm.$.setupState.handleDownload({ exportFormat: 'pdf', enabled: false })
    expect(downloadApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({
        auditExportDataRest: expect.objectContaining({
          startDate: Moment(createdAt).startOf('day').unix() * 1000,
        }),
      })
    )
  })

  describe('with audit entries', () => {
    const refreshSpy = vi.fn()
    const items = [
      { id: 1, createdAt: new Date('2024-03-05T08:00:00').getTime() },
      { id: 2, createdAt: new Date('2024-03-05T09:00:00').getTime() },
      { id: 3, createdAt: new Date('2024-03-07T09:00:00').getTime() },
    ]
    const mountItems = () =>
      mount(AuditContainer, {
        props: defaultProps,
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              data: () => ({ items, refresh: refreshSpy }),
              template:
                '<div><slot name="add-controls" :refreshList="refresh" :items="items" /><slot name="list-items" :items="items" /></div>',
            },
            MTimeline: { template: '<ul><slot /></ul>' },
            MPopover: { template: '<div><slot name="trigger" /><slot name="content" /></div>' },
            MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
            FlotoForm: {
              name: 'FlotoForm',
              emits: ['submit'],
              template: '<form><slot /><slot name="submit" /></form>',
            },
            FlotoFormItem: { template: '<div><slot /></div>' },
            FlotoDatePicker: { template: '<input />' },
            MButton: {
              name: 'MButton',
              emits: ['click'],
              template: '<button @click="$emit(\'click\')"><slot /></button>',
            },
          },
        },
      })

    it('groups entries by day and renders an Audit per entry', () => {
      const wrapper = mountItems()
      expect(wrapper.findAll('.audit-day-divider')).toHaveLength(2)
      expect(wrapper.findAllComponents({ name: 'Audit' })).toHaveLength(3)
    })

    it('renders the download button and builds the export request on download', async () => {
      const { downloadApi } = await import('@/modules/reports/reports-api')
      const wrapper = mountItems()
      const exporter = wrapper.findComponent({ name: 'ExportButton' })
      expect(exporter.exists()).toBe(true)
      await exporter.props('downloadFn')({ exportFormat: 'csv', enabled: true })
      expect(downloadApi).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({
          model: 'audit',
          exportFormat: 'csv',
          attachmentPassword: 'encrypted:secret123',
          auditExportDataRest: expect.objectContaining({ refModel: 'request', refId: 42 }),
        })
      )
    })

    it('apply commits the draft range, closes the popover and refreshes', async () => {
      refreshSpy.mockClear()
      const wrapper = mountItems()
      const st = wrapper.vm.$.setupState
      st.handleFilterOpenChange(true)
      st.draftStartDate = 1000
      st.draftEndDate = 2000
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await wrapper.vm.$nextTick()
      expect(st.startDate).toBe(1000)
      expect(st.endDate).toBe(2000)
      expect(st.showSearchRow).toBe(false)
      expect(refreshSpy).toHaveBeenCalledTimes(1)
    })

    it('clear resets both ranges to the defaults and refreshes', async () => {
      refreshSpy.mockClear()
      const wrapper = mountItems()
      const st = wrapper.vm.$.setupState
      st.startDate = 1
      st.endDate = 2
      await wrapper.find('#clear-btn').trigger('click')
      expect(st.startDate).toBeGreaterThan(1000)
      expect(st.endDate).toBeGreaterThan(st.startDate)
      expect(st.draftStartDate).toBe(st.startDate)
      expect(refreshSpy).toHaveBeenCalledTimes(1)
    })
  })
})

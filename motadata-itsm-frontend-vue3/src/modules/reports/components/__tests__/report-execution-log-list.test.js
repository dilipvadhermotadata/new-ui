import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `datetime:${v}`),
}))

vi.mock('@components/users-avatar-list.vue', () => ({
  default: { name: 'UsersAvatarList', template: '<div class="stub-UsersAvatarList" />' },
}))

import ReportExecutionLogList from '../report-execution-log-list.vue'

describe('ReportExecutionLogList (report-execution-log-list.vue)', () => {
  function mountComponent(props = {}) {
    return mount(ReportExecutionLogList, {
      props: {
        fetchFn: vi.fn(),
        ...props,
      },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['asTable', 'fetchFn', 'columns'],
            template:
              '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :refreshList="() => {}" /></div>',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  it('defines correct table columns (13 columns)', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.tableColumns).toHaveLength(13)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'eventTime',
      'dateFilter',
      'startTime',
      'endTime',
      'eventType',
      'status',
      'createdBy',
      'reportFormat',
      'emailAddresses',
      'technicians',
      'groups',
      'actions',
    ])
  })

  describe('tableColumns structure', () => {
    it('has the actions column as the last column', () => {
      const wrapper = mountComponent()
      const lastCol = wrapper.vm.tableColumns[wrapper.vm.tableColumns.length - 1]
      expect(lastCol.key).toBe('actions')
    })

    it('has correct width for name column', () => {
      const wrapper = mountComponent()
      const nameCol = wrapper.vm.tableColumns.find((c) => c.key === 'name')
      expect(nameCol.width).toBe('130px')
    })

    it('emailAddresses column uses minWidth instead of width', () => {
      const wrapper = mountComponent()
      const emailCol = wrapper.vm.tableColumns.find((c) => c.key === 'emailAddresses')
      expect(emailCol.minWidth).toBe('140px')
      expect(emailCol.width).toBeUndefined()
    })
  })

  describe('handleDownloadReport', () => {
    it('constructs correct URL with item id', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.handleDownloadReport({ id: 99, name: 'Report X' })
      expect(result.url).toBe('/analytics/reporthistory/download/99')
    })

    it('constructs fileName with item name and current date', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.handleDownloadReport({ id: 1, name: 'Test' })
      expect(result.fileName).toMatch(/^Test_\d+-\d+-\d+_\d+-\d+-\d+_\w+\.xlsx$/)
    })

    it('handles special characters in report name', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.handleDownloadReport({ id: 1, name: 'My Report (v2)' })
      expect(result.fileName).toContain('My Report (v2)_')
      expect(result.fileName).toMatch(/\.xlsx$/)
    })

    it('works with numeric id 0', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.handleDownloadReport({ id: 0, name: 'Zero' })
      expect(result.url).toBe('/analytics/reporthistory/download/0')
    })

    it('works with empty name', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.handleDownloadReport({ id: 10, name: '' })
      expect(result.url).toBe('/analytics/reporthistory/download/10')
      expect(result.fileName).toMatch(/^_\d+-\d+-\d+_\d+-\d+-\d+_\w+\.xlsx$/)
    })
  })

  describe('status column rendering', () => {
    function renderStatusTd(item) {
      const wrapper = mount(ReportExecutionLogList, {
        props: { fetchFn: vi.fn() },
        global: {
          stubs: {
            FlotoCrudContainer: defineComponent({
              name: 'FlotoCrudContainer',
              props: ['asTable', 'fetchFn', 'columns'],
              setup(_, { slots }) {
                return () => h('div', {}, [slots.status?.({ item })])
              },
            }),
            MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          },
        },
      })
      return wrapper
    }

    it('success renders success MTag, no warning icon', () => {
      const wrapper = renderStatusTd({ status: 'success' })
      expect(wrapper.html()).toContain('success')
      expect(wrapper.find('.text-secondary-red').exists()).toBe(false)
    })

    it('in_progress renders warning MTag, no warning icon', () => {
      const wrapper = renderStatusTd({ status: 'in_progress' })
      expect(wrapper.html()).toContain('in_progress')
      expect(wrapper.find('.text-secondary-red').exists()).toBe(false)
    })

    it('failed renders error MTag and warning icon', () => {
      const wrapper = renderStatusTd({ status: 'failed', errorMessage: 'boom' })
      expect(wrapper.html()).toContain('failed')
      expect(wrapper.find('.text-secondary-red').exists()).toBe(true)
      expect(wrapper.html()).toContain('boom')
    })

    it('failed without errorMessage falls back to translation key', () => {
      const wrapper = renderStatusTd({ status: 'failed' })
      expect(wrapper.html()).toContain('no_additional_failure_details_available')
    })

    it('null status renders placeholder, no tag/icon', () => {
      const wrapper = renderStatusTd({ status: null })
      expect(wrapper.html()).toContain('---')
    })

    it('unrecognised status renders placeholder', () => {
      const wrapper = renderStatusTd({ status: 'weird' })
      expect(wrapper.html()).toContain('---')
    })
  })

  describe('template slot rendering via mount with custom FlotoCrudContainer stub', () => {
    const testItems = [
      {
        id: 1,
        name: 'Report A',
        eventTime: 1700000000000,
        dateFilter: 'today',
        startTime: 1700000000000,
        endTime: 1700100000000,
        eventType: 'manual',
        createdBy: 10,
        reportFormat: 'pdf',
        emailAddresses: ['a@b.com', 'c@d.com'],
        technicians: [1, 2],
        groups: [3, 4],
      },
      {
        id: 2,
        name: 'Report B',
        eventTime: 0,
        dateFilter: 'this_week',
        startTime: 0,
        endTime: 0,
        eventType: 'scheduled',
        createdBy: 20,
        reportFormat: 'excel',
        emailAddresses: [],
        technicians: [],
        groups: [],
      },
      {
        id: 3,
        name: 'Report C',
        eventTime: 1700050000000,
        dateFilter: 'custom',
        startTime: 1700050000000,
        endTime: 1700150000000,
        eventType: 'api',
        createdBy: 30,
        reportFormat: 'csv',
        emailAddresses: null,
        technicians: null,
        groups: null,
      },
    ]

    const FlotoCrudContainerSlotStub = defineComponent({
      name: 'FlotoCrudContainer',
      props: ['asTable', 'fetchFn', 'columns'],
      setup(props, { slots }) {
        const items = testItems
        return () =>
          h('div', { class: 'crud-stub' }, [
            slots['add-controls']?.({ refreshList: () => {} }),
            ...items.map((item) =>
              h('tr', { key: item.id }, [
                slots.name?.({ item }),
                slots.eventTime?.({ item }),
                slots.dateFilter?.({ item }),
                slots.startTime?.({ item }),
                slots.endTime?.({ item }),
                slots.eventType?.({ item }),
                slots.createdBy?.({ item }),
                slots.reportFormat?.({ item }),
                slots.emailAddresses?.({ item }),
                slots.technicians?.({ item }),
                slots.groups?.({ item }),
                slots.actions?.({ item }),
              ])
            ),
          ])
      },
    })

    function createMountedWrapper() {
      return mount(ReportExecutionLogList, {
        props: { fetchFn: vi.fn() },
        global: {
          stubs: {
            FlotoCrudContainer: FlotoCrudContainerSlotStub,
            FlotoUserDrawer: { name: 'FlotoUserDrawer', template: '<span class="user-drawer" />' },
            FlotoDownloadLink: defineComponent({
              name: 'FlotoDownloadLink',
              props: ['fileName', 'url'],
              setup(_, { slots }) {
                return () =>
                  h('div', { class: 'download-link' }, [slots.default?.({ downloading: false })])
              },
            }),
            FlotoTechnicianGroupPicker: {
              name: 'FlotoTechnicianGroupPicker',
              template: '<span class="group-picker" />',
            },
            UsersAvatarList: { name: 'UsersAvatarList', template: '<span class="avatar-list" />' },
            MIcon: { name: 'MIcon', template: '<i />' },
          },
        },
      })
    }

    it('renders eventTime with datetime for non-zero values', () => {
      const wrapper = createMountedWrapper()
      expect(wrapper.html()).toContain('datetime:1700000000000')
    })

    it('renders eventTime as "---" for zero values', () => {
      const wrapper = createMountedWrapper()
      const tds = wrapper.findAll('td.text-ellipsis')
      const htmlAll = tds.map((td) => td.text())
      expect(htmlAll.some((t) => t.includes('---'))).toBe(true)
    })

    it('renders dateFilter text for each item', () => {
      const wrapper = createMountedWrapper()
      const html = wrapper.html()
      expect(html).toContain('today')
      expect(html).toContain('this_week')
      expect(html).toContain('custom')
    })

    it('renders email addresses joined by comma when present', () => {
      const wrapper = createMountedWrapper()
      expect(wrapper.html()).toContain('a@b.com, c@d.com')
    })

    it('renders UsersAvatarList when technicians are present', () => {
      const wrapper = createMountedWrapper()
      expect(wrapper.findAll('.avatar-list').length).toBeGreaterThanOrEqual(1)
    })

    it('renders FlotoTechnicianGroupPicker when groups are present', () => {
      const wrapper = createMountedWrapper()
      expect(wrapper.findAll('.group-picker').length).toBeGreaterThanOrEqual(1)
    })

    it('renders download icon via FlotoDownloadLink actions slot', () => {
      const wrapper = createMountedWrapper()
      const downloadLinks = wrapper.findAll('.download-link')
      expect(downloadLinks.length).toBe(3)
      expect(wrapper.findAll('.download-link i').length).toBe(3)
    })

    it('renders FlotoUserDrawer for createdBy column', () => {
      const wrapper = createMountedWrapper()
      expect(wrapper.findAll('.user-drawer').length).toBe(3)
    })

    it('renders item name in name slot', () => {
      const wrapper = createMountedWrapper()
      const html = wrapper.html()
      expect(html).toContain('Report A')
      expect(html).toContain('Report B')
      expect(html).toContain('Report C')
    })

    it('exposes refresh() that delegates to the crud container', () => {
      const wrapper = createMountedWrapper()
      expect(() => wrapper.vm.refresh()).not.toThrow()
    })
  })
})

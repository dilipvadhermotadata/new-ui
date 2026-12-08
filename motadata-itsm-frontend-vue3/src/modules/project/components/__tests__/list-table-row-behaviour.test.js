import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {} from 'vue'
import { mount } from '@vue/test-utils'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return { portal: ref(false), requester: ref(false) }
})
const mockGetModuleRoute = vi.fn((mod, route, opts) => ({ name: `${mod}-${route}`, ...opts }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ctl.portal }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ctl.requester }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mockGetModuleRoute(...a) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (ts) => `dt:${ts}` }))

const { named } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    named: (name, props = []) =>
      defineComponent({ name, props, setup: () => () => h('div', { class: `s-${name}` }) }),
  }
})
vi.mock('@components/data-picker/company-picker.vue', () => ({
  __esModule: true,
  default: named('CompanyPicker'),
}))
vi.mock('@components/data-picker/project-risk-type-picker.vue', () => ({
  __esModule: true,
  default: named('ProjectRiskTypePicker'),
}))
vi.mock('@components/data-picker/project-source-picker.vue', () => ({
  __esModule: true,
  default: named('ProjectSourcePicker'),
}))
vi.mock('@components/data-picker/project-status-picker.vue', () => ({
  __esModule: true,
  default: named('ProjectStatusPicker'),
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  __esModule: true,
  default: named('ResourceListTitle', ['name', 'subject', 'link']),
}))
vi.mock('@components/table/list-table-custom-field-value.vue', () => ({
  __esModule: true,
  default: named('ListTableCustomFieldValue', ['column', 'item']),
}))

import Row from '../list-table-row.vue'

const item = {
  id: 1,
  name: 'P-1',
  displayName: 'Alpha',
  projectStatus: 'open',
  archived: false,
  endDate: 5000,
  tags: ['a', 'b'],
}
const wrappers = []
const props = {
  toggleSelectItem: vi.fn(),
  onRowClick: vi.fn(),
  update: vi.fn(),
}

function mountRow(over = {}, cols = []) {
  const wrapper = mount(Row, {
    props: {
      item,
      index: 0,
      columns: cols,
      selectedItemIds: [],
      moduleName: 'project',
      ...props,
      ...over,
    },
    global: { provide: { activeTechniciansContext: { activeTechnicians: [3] } } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const cell = (key, over) => mountRow(over, [{ key }]).findAll('td')[1]

describe('ProjectListTableRow behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ctl.portal.value = false
    ctl.requester.value = false
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('row chrome', () => {
    it('marks the row active for a selected id or the active item', () => {
      expect(
        mountRow({ selectedItemIds: [1] })
          .find('tr')
          .classes()
      ).toContain('active-item')
      expect(
        mountRow({ activeItem: { id: 1 } })
          .find('tr')
          .classes()
      ).toContain('active-item')
      expect(
        mountRow({ activeItem: { id: 2 } })
          .find('tr')
          .classes()
      ).not.toContain('active-item')
    })

    it('checkbox change toggles selection without triggering the row click', async () => {
      const wrapper = mountRow()
      const box = wrapper.findComponent({ name: 'MCheckbox' })
      await box.trigger('click')
      expect(props.onRowClick).not.toHaveBeenCalled()
      box.vm.$emit('change')
      expect(props.toggleSelectItem).toHaveBeenCalledWith(item)
    })

    it('applies column class, align and measured width', () => {
      const wrapper = mountRow({ columnWidths: [120] }, [
        { key: 'name', class: 'c-x', align: 'right' },
        { key: 'displayName' },
      ])
      const [, first, second] = wrapper.findAll('td')
      expect(first.classes()).toContain('c-x')
      expect(first.attributes('align')).toBe('right')
      expect(first.attributes('style')).toContain('width: 120px')
      expect(second.attributes('style') || '').not.toContain('width')
    })
  })

  describe('name link', () => {
    it.each([
      [false, false, { name: 'project-view', params: { id: 1 } }],
      [true, false, { name: 'support-portal-view-project', params: { id: 1 } }],
      [false, true, undefined],
    ])('portal=%s archived=%s', (portal, archived, link) => {
      ctl.portal.value = portal
      const title = mountRow({ item: { ...item, archived } }, [{ key: 'name' }]).findComponent({
        name: 'ResourceListTitle',
      })
      expect(title.props('link')).toEqual(link)
      expect(title.props('subject')).toBe('Alpha')
    })
  })

  describe('text and date cells', () => {
    it.each([
      ['displayName', {}, 'Alpha'],
      ['completedTask', { completedTask: 4 }, '4'],
      ['completedMilestone', { completedMilestone: 2 }, '2'],
      ['completedProject', { completedProject: 7 }, '7'],
      ['startDate', { startDate: 0 }, '---'],
      ['startDate', { startDate: 99 }, 'dt:99'],
      ['endDate', { endDate: 0 }, '---'],
      ['endDate', { endDate: 98 }, 'dt:98'],
      ['createdTime', { createdAt: 0 }, '---'],
      ['createdTime', { createdAt: 97 }, 'dt:97'],
      ['planningStartDate', { planningStartDate: 0 }, '---'],
      ['planningStartDate', { planningStartDate: 96 }, 'dt:96'],
      ['implementationStartDate', { implementationStartDate: 0 }, '---'],
      ['implementationStartDate', { implementationStartDate: 95 }, 'dt:95'],
      ['closeDate', { closedTime: 0 }, '---'],
      ['closeDate', { closedTime: 94 }, 'dt:94'],
      ['updatedTime', { updatedTime: 0 }, '---'],
      ['updatedTime', { updatedTime: 93 }, 'dt:93'],
      ['unknownKey', { unknownKey: 'raw value' }, 'raw value'],
    ])('%s with %j renders %s', (key, extra, text) => {
      expect(cell(key, { item: { ...item, ...extra } }).text()).toBe(text)
    })

    it.each([
      [['a', 'b'], 'a, b'],
      [[], '---'],
      [undefined, '---'],
    ])('tags %j renders %s', (tags, text) => {
      expect(cell('tags', { item: { ...item, tags } }).text()).toBe(text)
    })

    it('shows the due-date picker only when an end date exists', () => {
      expect(cell('dueBy').findComponent({ name: 'FlotoDueDatePicker' }).exists()).toBe(true)
      const none = cell('dueBy', { item: { ...item, endDate: 0 } })
      expect(none.findComponent({ name: 'FlotoDueDatePicker' }).exists()).toBe(false)
      expect(none.text()).toBe('---')
    })
  })

  describe('editable pickers', () => {
    it.each([
      ['projectStatus', { name: 'ProjectStatusPicker' }, 'open', 'closed'],
      ['priorityId', { name: 'FlotoPriorityPicker' }, undefined, 4],
      ['projectTypeId', { name: 'FlotoProjectTypePicker' }, undefined, 6],
      ['riskTypeId', { name: 'ProjectRiskTypePicker' }, undefined, 8],
      ['projectSource', { name: 'ProjectSourcePicker' }, undefined, 'web'],
      ['locationId', { name: 'FlotoLocationPicker' }, undefined, 10],
      ['companyId', { name: 'CompanyPicker' }, undefined, 12],
    ])('%s picker writes back through update()', (key, query, _initial, value) => {
      const wrapper = mountRow({}, [{ key }])
      wrapper.findComponent(query).vm.$emit('update:model-value', value)
      expect(props.update).toHaveBeenCalledWith({ id: 1, [key]: value })
    })

    it.each([
      [{ archived: false, projectStatus: 'open' }, false],
      [{ archived: true, projectStatus: 'open' }, true],
      [{ archived: false, projectStatus: 'closed' }, true],
      [{ archived: false, projectStatus: 'cancelled' }, true],
    ])('item %j gives disabled=%s on an editable picker', (extra, disabled) => {
      const picker = cell('priorityId', { item: { ...item, ...extra } }).findComponent({
        name: 'FlotoPriorityPicker',
      })
      expect(picker.attributes('disabled')).toBe(String(disabled))
    })

    it('adds a "none" option to the project-type picker', () => {
      const picker = cell('projectTypeId').findComponent({ name: 'FlotoProjectTypePicker' })
      expect(picker.vm.$attrs['additional-options']).toEqual([
        { key: 0, id: 0, value: 0, label: 'tc:none', text: 'tc:none', archived: false },
      ])
    })

    it('technician column picks the requester picker with the licence', () => {
      ctl.requester.value = true
      const wrapper = mountRow({}, [{ key: 'technicianId' }])
      const picker = wrapper.findComponent({ name: 'FlotoRequesterPicker' })
      picker.vm.$emit('update:model-value', 9)
      expect(props.update).toHaveBeenCalledWith({ id: 1, technicianId: 9 })
    })
  })

  describe('user and custom-field cells', () => {
    it.each([
      ['createdById', false],
      ['updatedById', true],
    ])('%s user drawer is disabled on the portal only', (key, _) => {
      expect(cell(key).findComponent({ name: 'FlotoUserDrawer' }).attributes('disabled')).toBe(
        'false'
      )
      ctl.portal.value = true
      expect(cell(key).findComponent({ name: 'FlotoUserDrawer' }).attributes('disabled')).toBe(
        'true'
      )
    })

    it('numeric keys and customField columns render the custom-field value', () => {
      const numeric = mountRow({}, [{ key: '123' }]).findComponent({
        name: 'ListTableCustomFieldValue',
      })
      expect(numeric.props('column')).toEqual({ key: '123' })
      expect(numeric.props('item')).toEqual(item)

      const custom = mountRow({}, [{ key: 'cf_x', customField: true }]).findComponent({
        name: 'ListTableCustomFieldValue',
      })
      expect(custom.props('column')).toEqual({ key: 'cf_x', customField: true })
    })
  })
})

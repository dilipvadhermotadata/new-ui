import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({}))
const mocks = vi.hoisted(() => ({
  resolve: vi.fn(),
  getRoute: vi.fn(),
  detailLink: vi.fn(),
  canAssign: vi.fn(),
  canStatus: vi.fn(),
  canPriority: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: mocks.resolve }) }))
vi.mock('@composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal }), useAuthMethods: () => ({}) }
})
vi.mock('@state/license/helpers', async () => {
  const { ref } = await import('vue')
  ctl.licence = ref(false)
  return {
    useLicenseComputed: () => ({
      hasProjectRequesterLicense: ctl.licence,
      availableModules: ref([]),
    }),
    useLicenseMethods: () => ({}),
  }
})
vi.mock('@state/location/helpers', async () => {
  const { ref } = await import('vue')
  ctl.locations = ref([])
  return {
    useLocationComputed: () => ({ locations: ctl.locations }),
    useLocationMethods: () => ({}),
  }
})
vi.mock('@state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({ myAllowedModules: ref([]) }),
    usePreferenceMethods: () => ({}),
  }
})
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getRoute(...a) }),
}))
vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canAssignTask: mocks.canAssign,
    canUpdateTaskStatus: mocks.canStatus,
    canUpdateTaskPriority: mocks.canPriority,
  }),
}))
vi.mock('@filters/datetime', () => ({ default: (v) => `date:${v}` }))
vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: (...a) => mocks.detailLink(...a),
}))
vi.mock('@components/resource/resource-list-title.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ResourceListTitle',
      props: ['userId', 'subject', 'view', 'externalLink'],
      setup: (p) => () => hh('span', { class: 'title' }, p.subject),
    }),
  }
})
vi.mock('@components/table/list-table-custom-field-value.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ListTableCustomFieldValue',
      props: ['moduleName', 'column', 'item'],
      setup: () => () => hh('span', { class: 'cf' }),
    }),
  }
})
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    TASK: 'task',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))

import ListTableRow from '../list-table-row.vue'

const picker = (name, props) =>
  defineComponent({
    name,
    props,
    emits: ['update:modelValue'],
    setup: () => () => h('div', { class: `p-${name}` }),
  })

const stubs = {
  FlotoLink: slotStub('FlotoLink'),
  FlotoTaskDrawer: defineComponent({
    name: 'FlotoTaskDrawer',
    props: ['defaultTask', 'detailsDisabled', 'isResourceArchived'],
    emits: ['remove', 'update'],
    setup:
      (_, { slots }) =>
      () =>
        h('div', slots.trigger?.({ open: () => {} })),
  }),
  FlotoTaskTypePicker: picker('FlotoTaskTypePicker', ['modelValue', 'disabled']),
  FlotoTechnicianPicker: picker('FlotoTechnicianPicker', [
    'modelValue',
    'disabled',
    'groupId',
    'activeTechnicians',
  ]),
  FlotoStatusPicker: picker('FlotoStatusPicker', [
    'modelValue',
    'disabled',
    'moduleName',
    'allowedStatus',
  ]),
  FlotoPriorityPicker: picker('FlotoPriorityPicker', ['modelValue', 'disabled']),
  FlotoDueDatePicker: picker('FlotoDueDatePicker', [
    'modelValue',
    'calculatedDiff',
    'statusId',
    'moduleName',
  ]),
  FlotoUserDrawer: picker('FlotoUserDrawer', ['userId', 'disabled']),
  FlotoUserGroupPicker: picker('FlotoUserGroupPicker', ['modelValue', 'disabled']),
  FlotoTechnicianGroupPicker: picker('FlotoTechnicianGroupPicker', ['modelValue', 'disabled']),
}

const baseItem = () => ({
  id: 1,
  name: 'TSK-1',
  subject: 'Fix it',
  owner: 100,
  statusId: 2,
  priorityId: 3,
  taskTypeId: 4,
  technicianId: 5,
  groupId: 6,
  parentId: 10,
  reference: 'REQ-10',
  moduleName: 'request',
  timeRange: { endTime: 2_000_000 },
  closedAt: null,
})

describe('ListTableRow behaviour', () => {
  const wrappers = []
  const mountRow = (props = {}, column = 'subject', slots = {}) => {
    const w = mount(ListTableRow, {
      props: {
        index: 0,
        columnWidths: [],
        moduleName: 'task',
        item: baseItem(),
        selectedItemIds: [],
        onRowClick: vi.fn(),
        toggleSelectItem: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
        columns: [{ key: column }],
        isProjectMilestoneTask: () => false,
        isDisabledUserToReopenClosedTasks: () => false,
        ...props,
      },
      slots,
      attachTo: document.body.appendChild(document.createElement('table')),
      global: {
        provide: { activeTechniciansContext: { activeTechnicians: [{ id: 5 }] } },
        stubs,
      },
    })
    wrappers.push(w)
    return w
  }
  const cmp = (w, name) => w.findComponent({ name })

  beforeEach(() => {
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getRoute.mockImplementation((m, a, o) => ({ name: `${m}.${a}`, ...o }))
    mocks.resolve.mockImplementation((r) => ({ href: `/${r.name}/${r.params?.id}` }))
    mocks.detailLink.mockReturnValue({ link: { name: 'asset.view', params: { id: 10 } } })
    mocks.canAssign.mockReturnValue(true)
    mocks.canStatus.mockReturnValue(true)
    mocks.canPriority.mockReturnValue(true)
    ctl.portal.value = false
    ctl.licence.value = false
    ctl.locations.value = []
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    document.body.innerHTML = ''
  })

  describe('row chrome', () => {
    it('marks the row active by selection or by active item', () => {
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
        mountRow({ selectedItemIds: [2], activeItem: { id: 2 } })
          .find('tr')
          .classes()
      ).not.toContain('active-item')
    })

    it('selectable rows toggle selection without triggering the row click', async () => {
      const toggleSelectItem = vi.fn()
      const onRowClick = vi.fn()
      const w = mountRow({ selectable: true, selectedItemIds: [1], toggleSelectItem, onRowClick })
      const box = cmp(w, 'MCheckbox')
      expect(box.attributes('checked')).toBeDefined()
      await box.vm.$emit('change')
      expect(toggleSelectItem).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
      await box.trigger('click')
      expect(onRowClick).not.toHaveBeenCalled()
    })

    it('applies column width only when one is known', () => {
      const w = mountRow({
        columns: [{ key: 'subject' }, { key: 'reference' }],
        columnWidths: [120],
      })
      const tds = w.findAll('td')
      expect(tds[0].attributes('style')).toContain('width: 120px')
      expect(tds[1].attributes('style') || '').not.toContain('width')
    })

    it('renders the actions slot with the item unless actions are off', () => {
      const slot = { actions: '<td class="act">act</td>' }
      expect(mountRow({}, 'subject', slot).find('.act').exists()).toBe(true)
      expect(mountRow({ hasActions: false }, 'subject', slot).find('.act').exists()).toBe(false)
    })

    it('flags an unknown column key', () => {
      expect(mountRow({}, 'mystery').text()).toContain('Column Slot Missing!')
    })

    it('numeric keys render the custom field value', () => {
      const w = mountRow({}, '1042')
      expect(cmp(w, 'ListTableCustomFieldValue').props()).toMatchObject({
        moduleName: 'task',
        column: { key: '1042' },
      })
    })
  })

  describe('subject column', () => {
    it('editable: opens the drawer, forwards update/remove, flags archived references', async () => {
      const update = vi.fn()
      const remove = vi.fn()
      const w = mountRow({ update, remove, isFormRuleQualifiedForEditOnLoad: true })
      const drawer = cmp(w, 'FlotoTaskDrawer')
      expect(drawer.props('detailsDisabled')).toBe(true)
      await drawer.vm.$emit('update', { id: 1 })
      await drawer.vm.$emit('remove')
      expect(update).toHaveBeenCalledWith({ id: 1 })
      expect(remove).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
      expect(cmp(w, 'ResourceListTitle').props('externalLink')).toBe(false)
    })

    it.each([
      ['archived parent', { referenceArchived: true, reference: 'R' }, true],
      ['missing reference', { reference: '' }, true],
      ['live reference', { referenceArchived: false }, false],
    ])('drawer resource-archived flag: %s', (_, over, expected) => {
      const w = mountRow({ item: { ...baseItem(), ...over } })
      expect(cmp(w, 'FlotoTaskDrawer').props('isResourceArchived')).toBe(expected)
    })

    it('disabled: plain list title and no drawer', () => {
      const w = mountRow({ disabled: true })
      expect(cmp(w, 'FlotoTaskDrawer').exists()).toBe(false)
      expect(cmp(w, 'ResourceListTitle').props()).toMatchObject({ subject: 'Fix it', view: 'list' })
    })

    it.each([
      [false, { name: 'my-tasks.view', params: { id: 1 } }],
      [true, { name: 'support-portal.view-task', params: { id: 1 } }],
    ])('ID pill route when portal=%s', (portal, route) => {
      ctl.portal.value = portal
      mountRow()
      expect(mocks.getRoute).toHaveBeenCalledWith(
        route.name.split('.')[0],
        route.name.split('.')[1],
        { params: route.params }
      )
    })
  })

  describe('reference column', () => {
    const refItem = (over) => ({ ...baseItem(), ...over })
    const render = (over, props = {}) => mountRow({ item: refItem(over), ...props }, 'reference')

    it.each([
      ['no parent', { parentId: 0 }],
      ['no reference', { reference: '' }],
    ])('shows --- for %s', (_, over) => {
      expect(render(over).find('td').text()).toBe('---')
    })

    it.each(['request', 'problem', 'change', 'release'])(
      '%s links to the ticket detail',
      (moduleName) => {
        const w = render({ moduleName })
        expect(mocks.getRoute).toHaveBeenCalledWith('ticket', 'view', {
          params: { id: 10, ticketType: moduleName },
        })
        expect(w.find('a').attributes()).toMatchObject({
          href: '/ticket.view/10',
          target: '_blank',
        })
      }
    )

    it.each([
      [false, 'project', 'view'],
      [true, 'support-portal', 'view-project'],
    ])('project link with portal=%s', (portal, mod, action) => {
      ctl.portal.value = portal
      render({ moduleName: 'project' })
      expect(mocks.getRoute).toHaveBeenCalledWith(mod, action, { params: { id: 10 } })
    })

    it.each(['asset_hardware', 'asset_non_it', 'asset_consumable', 'cmdb'])(
      '%s uses the shared detail-link util',
      (moduleName) => {
        const w = render({ moduleName })
        expect(mocks.detailLink).toHaveBeenCalledWith(moduleName, 10, expect.anything())
        expect(w.find('a').attributes('href')).toBe('/asset.view/10')
      }
    )

    it('unlinkable modules render plain text', () => {
      const w = render({ moduleName: 'knowledge' })
      expect(w.find('a').exists()).toBe(false)
      expect(w.find('span').text()).toBe('REQ-10')
    })

    it.each([
      ['disabled list', { item: refItem({}) }, { disabled: true }],
      ['archived parent', { referenceArchived: true }, {}],
      ['parent in stage', { referenceInStage: true }, {}],
    ])('%s renders text, not a link', (_, over, props) => {
      const w = render(over.item ? {} : over, props)
      expect(w.find('a').exists()).toBe(false)
    })

    it('archived label carries the archived suffix', () => {
      expect(render({ referenceArchived: true }).find('span').text()).toBe('REQ-10 (archived)')
    })
  })

  describe('editable pickers and permissions', () => {
    it('task type: editable, disabled by list, milestone or form rule', async () => {
      const update = vi.fn()
      const w = mountRow({ update }, 'taskTypeId')
      expect(cmp(w, 'FlotoTaskTypePicker').props('disabled')).toBe(false)
      await emitModel(w, 'FlotoTaskTypePicker', 9)
      expect(update).toHaveBeenCalledWith({ id: 1, taskTypeId: 9 })
      expect(
        mountRow({ disabled: true }, 'taskTypeId')
          .findComponent({ name: 'FlotoTaskTypePicker' })
          .props('disabled')
      ).toBe(true)
      expect(
        mountRow({ isProjectMilestoneTask: () => true }, 'taskTypeId')
          .findComponent({ name: 'FlotoTaskTypePicker' })
          .props('disabled')
      ).toBe(true)
      expect(
        mountRow({ isFormRuleQualifiedForEditOnLoad: true }, 'taskTypeId')
          .findComponent({ name: 'FlotoTaskTypePicker' })
          .props('disabled')
      ).toBe(true)
    })

    it.each([
      ['assignable', {}, true, false],
      ['no assign permission', {}, false, true],
      ['form rule', { isFormRuleQualifiedForEditOnLoad: true }, true, true],
      ['disabled row', { disabled: true }, true, true],
    ])('technician picker (%s) disabled=%s', async (_, props, can, disabled) => {
      mocks.canAssign.mockReturnValue(can)
      const update = vi.fn()
      const w = mountRow({ update, ...props }, 'technicianId')
      const p = cmp(w, 'FlotoTechnicianPicker')
      expect(p.props()).toMatchObject({
        disabled,
        modelValue: 5,
        groupId: 6,
        activeTechnicians: [{ id: 5 }],
      })
      if (!props.disabled && !props.isFormRuleQualifiedForEditOnLoad) {
        expect(mocks.canAssign).toHaveBeenCalledWith('request')
      }
      await emitModel(w, 'FlotoTechnicianPicker', 8)
      expect(update).toHaveBeenCalledWith({ id: 1, technicianId: 8 })
    })

    it.each([
      ['plain', {}, true, false, false],
      ['cannot change status', {}, false, true, false],
      ['reopen guard', { isDisabledUserToReopenClosedTasks: () => true }, true, true, false],
      ['disabled row', { disabled: true }, true, true, false],
    ])('status picker (%s) disabled=%s', async (_, props, can, disabled) => {
      mocks.canStatus.mockReturnValue(can)
      const update = vi.fn()
      const w = mountRow({ update, ...props }, 'statusId')
      expect(cmp(w, 'FlotoStatusPicker').props()).toMatchObject({
        disabled,
        moduleName: 'task',
        allowedStatus: [],
      })
      await emitModel(w, 'FlotoStatusPicker', 7)
      expect(update).toHaveBeenCalledWith({ id: 1, statusId: 7 })
    })

    it('milestones only offer open and closed', () => {
      const w = mountRow({ isProjectMilestoneTask: () => true }, 'statusId')
      expect(cmp(w, 'FlotoStatusPicker').props('allowedStatus')).toEqual(['open', 'closed'])
    })

    it.each([
      ['plain', {}, true, false],
      ['no permission', {}, false, true],
      ['form rule', { isFormRuleQualifiedForEditOnLoad: true }, true, true],
      ['disabled row', { disabled: true }, true, true],
    ])('priority picker (%s) disabled=%s', async (_, props, can, disabled) => {
      mocks.canPriority.mockReturnValue(can)
      const update = vi.fn()
      const w = mountRow({ update, ...props }, 'priorityId')
      expect(cmp(w, 'FlotoPriorityPicker').props('disabled')).toBe(disabled)
      await emitModel(w, 'FlotoPriorityPicker', 2)
      expect(update).toHaveBeenCalledWith({ id: 1, priorityId: 2 })
    })

    it.each([
      ['project with licence', true, 'project', 'FlotoUserGroupPicker'],
      ['project without licence', false, 'project', 'FlotoTechnicianGroupPicker'],
      ['non-project with licence', true, 'request', 'FlotoTechnicianGroupPicker'],
    ])('group column (%s) uses %s', async (_, licence, moduleName, expected) => {
      ctl.licence.value = licence
      const update = vi.fn()
      const w = mountRow({ update, item: { ...baseItem(), moduleName } }, 'groupId')
      expect(cmp(w, expected).exists()).toBe(true)
      await emitModel(w, expected, 11)
      expect(update).toHaveBeenCalledWith({ id: 1, groupId: 11 })
    })

    it('group picker is read-only for disabled rows and form rules', () => {
      expect(
        cmp(mountRow({ disabled: true }, 'groupId'), 'FlotoTechnicianGroupPicker').props('disabled')
      ).toBe(true)
      expect(
        cmp(
          mountRow({ isFormRuleQualifiedForEditOnLoad: true }, 'groupId'),
          'FlotoTechnicianGroupPicker'
        ).props('disabled')
      ).toBe(true)
      expect(cmp(mountRow({}, 'groupId'), 'FlotoTechnicianGroupPicker').props('disabled')).toBe(
        false
      )
    })
  })

  describe('due date, dates and creator', () => {
    const due = (item, props = {}) =>
      mountRow({ item: { ...baseItem(), ...item }, ...props }, 'due_by')

    it('shows the due-date picker with the overdue diff and status', () => {
      const w = due({}, { getOverdueDiffFn: () => -500 })
      expect(cmp(w, 'FlotoDueDatePicker').props()).toMatchObject({
        modelValue: 2_000_000,
        calculatedDiff: -500,
        statusId: 2,
        moduleName: 'task',
      })
    })

    it('shows --- when closed before the due time', () => {
      const w = due({ closedAt: 1_000, statusId: 9 }, { getItemStatus: () => 'Closed' })
      expect(cmp(w, 'FlotoDueDatePicker').exists()).toBe(false)
      expect(w.find('td').text()).toBe('---')
    })

    it.each([
      ['closed late', { closedAt: 3_000_000 }, 'Closed'],
      ['closed but no closedAt', { closedAt: null }, 'Closed'],
      ['open', { closedAt: 1_000 }, 'In Progress'],
    ])('still shows the picker when %s', (_, over, status) => {
      const w = due(over, { getItemStatus: () => status })
      expect(cmp(w, 'FlotoDueDatePicker').exists()).toBe(true)
    })

    it('shows --- when there is no due time', () => {
      const w = due({ timeRange: {} })
      expect(cmp(w, 'FlotoDueDatePicker').exists()).toBe(false)
      expect(w.find('td').text()).toBe('---')
    })

    it.each(['startTime', 'endTime'])('%s is formatted or ---', (key) => {
      expect(
        mountRow({ item: { ...baseItem(), [key]: 777 } }, key)
          .find('td')
          .text()
      ).toBe('date:777')
      expect(
        mountRow({ item: { ...baseItem(), [key]: 0 } }, key)
          .find('td')
          .text()
      ).toBe('---')
    })

    it('creator drawer is read-only on the portal only', () => {
      expect(cmp(mountRow({}, 'createdById'), 'FlotoUserDrawer').props()).toMatchObject({
        userId: 100,
        disabled: false,
      })
      ctl.portal.value = true
      expect(cmp(mountRow({}, 'createdById'), 'FlotoUserDrawer').props('disabled')).toBe(true)
    })
  })

  describe('location name', () => {
    it.each([
      ['known', 4, [{ id: 4, name: 'HQ' }], 'HQ'],
      ['unknown id', 9, [{ id: 4, name: 'HQ' }], '---'],
      ['unset', null, [{ id: 4, name: 'HQ' }], '---'],
    ])('%s location -> %s', (_, location, locations, expected) => {
      ctl.locations.value = locations
      const w = mountRow({ item: { ...baseItem(), location } })
      expect(w.vm.$.setupState.locationName).toBe(expected)
    })

    it('tolerates a null locations list', () => {
      ctl.locations.value = null
      expect(mountRow({ item: { ...baseItem(), location: 4 } }).vm.$.setupState.locationName).toBe(
        '---'
      )
    })
  })

  it('clicking the row calls onRowClick with the item', async () => {
    const onRowClick = vi.fn()
    await mountRow({ onRowClick }).find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
  })
})

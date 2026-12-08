import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

const api = vi.hoisted(() => ({
  getLdapConfigurationsApi: vi.fn(),
  createLdapConfigurationsApi: vi.fn(),
  updateLdapConfigurationsApi: vi.fn(),
  deleteLdapConfigurationsApi: vi.fn(),
  getLdapImportUserApi: vi.fn(),
  testLdapConfigurationApi: vi.fn(),
  getLdapScheduleSearchByQualApi: vi.fn(),
  toggleLdapScheduleApi: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => `tc:${k}`,
    __t: (k) => k,
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('../../api/ldap-configurations-api', () => api)

import LdapConfigurationsList from '../ldap-configurations-list.vue'

const SLOTS = [
  'form-header',
  'form-items',
  'form-actions',
  'name',
  'urls',
  'frequency',
  'lastFiredTime',
  'nextFireTime',
  'executionStatus',
  'disabled',
  'actions',
]

const fns = {
  create: vi.fn(),
  edit: vi.fn(),
  remove: vi.fn(),
  refreshList: vi.fn(),
  submit: vi.fn(),
  cancel: vi.fn(),
  validate: vi.fn(),
  resetForm: vi.fn(),
}

const Container = defineComponent({
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'columns', 'defaultItem'],
  emits: ['form-hide'],
  setup(props, { slots, expose }) {
    expose({ refresh: Container.refresh })
    return () => {
      const p = {
        item: Container.row,
        processing: Container.processing,
        ...fns,
      }
      return h('div', [
        slots['add-controls']?.(p),
        ...SLOTS.map((n) => h('div', { class: `slot-${n}` }, slots[n]?.(p))),
      ])
    }
  },
})
Container.refresh = vi.fn()

const btn = defineComponent({
  name: 'MButton',
  props: ['loading', 'id', 'variant'],
  emits: ['click'],
  setup:
    (p, { slots, emit, attrs }) =>
    () =>
      h(
        'button',
        { id: p.id, 'data-loading': String(!!p.loading), onClick: () => emit('click') },
        slots.default?.()
      ),
})

const mk = (name, props = [], events = []) =>
  defineComponent({ name, props, emits: events, setup: () => () => h('div', { class: name }) })

const stubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoCrudContainer: Container,
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: btn,
  MIcon: true,
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MSwitch: mk('MSwitch', { checked: Boolean, disabled: Boolean }, ['change']),
  FlotoAnchorLink: defineComponent({
    name: 'FlotoAnchorLink',
    emits: ['click'],
    setup:
      (p, { slots, emit }) =>
      () =>
        h('a', { onClick: () => emit('click') }, slots.default?.()),
  }),
  FlotoDeleteBtn: mk('FlotoDeleteBtn', ['message'], ['confirm']),
  LdapConfigurationsForm: mk('LdapConfigurationsForm', ['formData', 'resetForm']),
  ScheduleDrawer: mk('ScheduleDrawer', ['item', 'resourceId'], ['refresh']),
  ImportLdapUser: mk('ImportLdapUser', [], ['done', 'refresh']),
  LdapHistoryDrawer: mk('LdapHistoryDrawer', ['resourceId']),
  SelfServiceSettingsDrawer: mk('SelfServiceSettingsDrawer'),
  SelectedItemPills: mk('SelectedItemPills', ['value']),
}

const mountList = (row = {}) => {
  Container.row = row
  return mount(LdapConfigurationsList, { global: { stubs } })
}

describe('LdapConfigurationsList branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getLdapConfigurationsApi.mockResolvedValue({ items: [], total: 0 })
    api.getLdapScheduleSearchByQualApi.mockResolvedValue({ items: [] })
    api.createLdapConfigurationsApi.mockResolvedValue({ id: 9 })
    api.updateLdapConfigurationsApi.mockResolvedValue({})
    api.deleteLdapConfigurationsApi.mockResolvedValue({})
    api.getLdapImportUserApi.mockResolvedValue({})
    api.testLdapConfigurationApi.mockResolvedValue({})
    api.toggleLdapScheduleApi.mockResolvedValue({})
    fns.validate.mockResolvedValue(true)
    Container.processing = false
  })

  describe('data fetching', () => {
    it('merges each configuration with its schedule by parentId, defaulting to empty', async () => {
      api.getLdapConfigurationsApi.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })
      api.getLdapScheduleSearchByQualApi.mockResolvedValue({
        items: [{ parentId: 2, frequency: 'daily' }],
      })
      const w = mountList()
      const res = await w.findComponent(Container).props('fetchFn')(10, 5)
      expect(api.getLdapConfigurationsApi).toHaveBeenCalledWith({}, 10, 5)
      expect(api.getLdapScheduleSearchByQualApi).toHaveBeenCalledWith({ ldapIds: [1, 2] })
      expect(res.total).toBe(2)
      expect(res.items[0].schedule).toEqual({})
      expect(res.items[1].schedule).toEqual({ parentId: 2, frequency: 'daily' })
    })

    it('tolerates a schedule response without items', async () => {
      api.getLdapConfigurationsApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
      api.getLdapScheduleSearchByQualApi.mockResolvedValue({})
      const res = await mountList().findComponent(Container).props('fetchFn')(1, 0)
      expect(res.items[0].schedule).toEqual({})
    })
  })

  describe('crud callbacks', () => {
    it('creates with enabled=true added to the payload', async () => {
      await mountList().findComponent(Container).props('createFn')({ name: 'X' })
      expect(api.createLdapConfigurationsApi).toHaveBeenCalledWith({ name: 'X', enabled: true })
    })

    it('refreshes the list after an update', async () => {
      await mountList().findComponent(Container).props('updateFn')({ id: 1 })
      expect(api.updateLdapConfigurationsApi).toHaveBeenCalledWith({ id: 1 })
      expect(Container.refresh).toHaveBeenCalled()
    })

    it('deletes by id', async () => {
      await mountList().findComponent(Container).props('deleteFn')({ id: 4, name: 'x' })
      expect(api.deleteLdapConfigurationsApi).toHaveBeenCalledWith(4)
    })

    it('offers a microsoft_ad default for new items', () => {
      expect(mountList().findComponent(Container).props('defaultItem')).toEqual({
        attributes: {},
        blockUnFoundUser: true,
        serverType: 'microsoft_ad',
      })
    })
  })

  describe('header and create', () => {
    it('triggers create from the toolbar button', async () => {
      const w = mountList()
      await w.findAll('button')[0].trigger('click')
      expect(fns.create).toHaveBeenCalled()
    })

    it.each([
      [{ id: 3 }, 'edit'],
      [{}, 'create'],
    ])('form header for %j uses %s', (row, verb) => {
      const w = mountList(row)
      expect(w.find('.slot-form-header').text()).toContain(`"value":"${verb}"`)
    })

    it('passes the item and resetForm to the form', () => {
      const row = { id: 1, name: 'n' }
      const w = mountList(row)
      const form = w.findComponent(stubs.LdapConfigurationsForm)
      expect(form.props('formData')).toEqual(row)
      expect(form.props('resetForm')).toBe(fns.resetForm)
    })
  })

  describe('form actions', () => {
    const buttons = (w) => ({
      test: w.find('#test-connection-btn'),
      save: w.find('#create-update-btn'),
      cancel: w.find('#cancel-btn'),
    })

    it.each([
      [{ id: 1 }, 'update'],
      [{}, 'create'],
    ])('save label for %j is %s', (row, label) => {
      expect(buttons(mountList(row)).save.text()).toBe(label)
    })

    it('submits and cancels', async () => {
      const b = buttons(mountList())
      await b.save.trigger('click')
      await b.cancel.trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      expect(fns.cancel).toHaveBeenCalled()
    })

    it('shows processing on the save button', () => {
      Container.processing = true
      expect(buttons(mountList()).save.attributes('data-loading')).toBe('true')
    })

    it('tests the connection only after validation passes, with spinner until done', async () => {
      let done
      api.testLdapConfigurationApi.mockReturnValue(new Promise((r) => (done = r)))
      const row = { id: 1, urls: ['ldap://x'] }
      const w = mountList(row)
      await buttons(w).test.trigger('click')
      await flushPromises()
      expect(api.testLdapConfigurationApi).toHaveBeenCalledWith(row)
      expect(buttons(w).test.attributes('data-loading')).toBe('true')
      done({})
      await flushPromises()
      expect(buttons(w).test.attributes('data-loading')).toBe('false')
    })

    it('does not test the connection when validation fails', async () => {
      fns.validate.mockResolvedValue(false)
      const w = mountList({})
      await buttons(w).test.trigger('click')
      await flushPromises()
      expect(api.testLdapConfigurationApi).not.toHaveBeenCalled()
    })

    it('clears the test spinner when the form is hidden', async () => {
      api.testLdapConfigurationApi.mockReturnValue(new Promise(() => {}))
      const w = mountList({})
      await buttons(w).test.trigger('click')
      await flushPromises()
      expect(buttons(w).test.attributes('data-loading')).toBe('true')
      w.findComponent(Container).vm.$emit('form-hide')
      await flushPromises()
      expect(buttons(w).test.attributes('data-loading')).toBe('false')
    })
  })

  describe('cells', () => {
    it('edits when the name is clicked', async () => {
      const w = mountList({ name: 'Corp AD' })
      const a = w.find('.slot-name a')
      expect(a.text()).toBe('Corp AD')
      await a.trigger('click')
      expect(fns.edit).toHaveBeenCalled()
    })

    it.each([
      [{ urls: ['a', { url: 'b' }] }, ['a', 'b']],
      [{ urls: [{ url: 'only' }] }, ['only']],
    ])('urls %j are shown as pills %j', (row, pills) => {
      const w = mountList(row)
      expect(w.findComponent(stubs.SelectedItemPills).props('value')).toEqual(pills)
    })

    it.each([[{}], [{ urls: [] }]])('row %j shows a dash for urls', (row) => {
      const w = mountList(row)
      expect(w.find('.slot-urls').text()).toBe('---')
      expect(w.findComponent(stubs.SelectedItemPills).exists()).toBe(false)
    })

    it.each([
      [{ schedule: { frequency: 'daily' } }, 'tc:daily'],
      [{ schedule: {} }, 'tc:not_scheduled'],
      [{}, 'tc:not_scheduled'],
    ])('frequency for %j renders %s', (row, text) => {
      expect(mountList(row).find('.slot-frequency').text()).toBe(text)
    })

    it.each([
      ['lastFiredTime', 5, 'dt:5'],
      ['lastFiredTime', 0, '---'],
      ['nextFireTime', 6, 'dt:6'],
      ['nextFireTime', undefined, '---'],
      ['executionStatus', 'Success', 'Success'],
      ['executionStatus', '', '---'],
    ])('%s=%s renders %s', (key, value, text) => {
      expect(
        mountList({ [key]: value })
          .find(`.slot-${key}`)
          .text()
      ).toBe(text)
    })
  })

  describe('schedule switch', () => {
    it.each([
      [{ schedule: { disabled: false } }, true],
      [{ schedule: { disabled: true } }, false],
      [{ schedule: {} }, false],
      [{}, false],
    ])('row %j checked=%s', (row, checked) => {
      expect(mountList(row).findComponent(stubs.MSwitch).props('checked')).toBe(checked)
    })

    it.each([
      [{ canEdit: true, schedule: { frequency: 'daily' } }, false],
      [{ canEdit: false, schedule: { frequency: 'daily' } }, true],
      [{ canEdit: true, schedule: {} }, true],
      [{ canEdit: true }, true],
    ])('row %j disabled=%s', (row, disabled) => {
      expect(mountList(row).findComponent(stubs.MSwitch).props('disabled')).toBe(disabled)
    })

    it.each([
      [true, false],
      [false, true],
    ])('switching to %s sends disabled=%s then refreshes', async (checked, disabled) => {
      const w = mountList({ id: 7, canEdit: true, schedule: { frequency: 'daily' } })
      w.findComponent(stubs.MSwitch).vm.$emit('change', checked)
      await flushPromises()
      expect(api.toggleLdapScheduleApi).toHaveBeenCalledWith({ id: 7, disabled })
      expect(Container.refresh).toHaveBeenCalled()
    })
  })

  describe('actions', () => {
    it('passes the id to history and schedule drawers and refreshes on schedule change', () => {
      const w = mountList({ id: 5 })
      expect(w.findComponent(stubs.LdapHistoryDrawer).props('resourceId')).toBe(5)
      const sched = w.findComponent(stubs.ScheduleDrawer)
      expect(sched.props('resourceId')).toBe(5)
      sched.vm.$emit('refresh')
      expect(fns.refreshList).toHaveBeenCalled()
    })

    it('imports users for the row then refreshes', async () => {
      const w = mountList({ id: 5 })
      w.findComponent(stubs.ImportLdapUser).vm.$emit('done')
      await flushPromises()
      expect(api.getLdapImportUserApi).toHaveBeenCalledWith(5)
      expect(Container.refresh).toHaveBeenCalled()
      w.findComponent(stubs.ImportLdapUser).vm.$emit('refresh')
      expect(fns.refreshList).toHaveBeenCalled()
    })

    it('edits through the pencil button', async () => {
      const w = mountList({ id: 5 })
      await w.findAll('.slot-actions button')[0].trigger('click')
      expect(fns.edit).toHaveBeenCalled()
    })

    it.each([
      [true, false],
      [false, true],
    ])('canDelete=%s hides the delete button=%s and confirms remove', (canDelete, hidden) => {
      const w = mountList({ id: 5, canDelete })
      const del = w.findComponent(stubs.FlotoDeleteBtn)
      expect(del.classes('invisible')).toBe(hidden)
      del.vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
    })
  })
})

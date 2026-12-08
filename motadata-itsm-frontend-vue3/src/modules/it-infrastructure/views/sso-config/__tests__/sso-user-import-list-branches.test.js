import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, reactive } from 'vue'

const api = vi.hoisted(() => ({
  searchSsoUserImportConfigurationsApi: vi.fn(),
  deleteSsoUserImportConfigurationsApi: vi.fn(),
  updateSsoUserImportConfigurationsApi: vi.fn(),
  createSsoUserImportConfigurationsApi: vi.fn(),
  getImportUserApi: vi.fn(),
  testSsoUserImportConfigurationApi: vi.fn(),
  toggleSsoUserImportConfigurationsApi: vi.fn(),
}))
const formState = vi.hoisted(() => ({ valid: true }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => `tc:${k}`,
    __t: (k) => k,
  }),
}))
vi.mock('@/modules/it-infrastructure/helpers/option-map.js', () => ({
  ssoProviderOption: () => [
    { text: 'Azure AD', key: 'azure_ad' },
    { text: 'Google Workspace', key: 'google_workspace' },
  ],
}))
vi.mock('../../../api/user-import-api', () => api)

import SsoUserImportList from '../sso-user-import-list.vue'

const SLOTS = [
  'form-header',
  'form-items',
  'form-actions',
  'name',
  'ssoProvider',
  'ssoConfigId',
  'frequency',
  'proxyConfigId',
  'executionStatus',
  'enabled',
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
  update: vi.fn(),
}

const Container = defineComponent({
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns', 'defaultItem'],
  emits: ['form-hide'],
  setup(props, { slots, expose }) {
    expose({ refresh: Container.refresh })
    return () => {
      const p = { item: Container.row, ...fns }
      return h('div', [
        slots['add-controls']?.(p),
        ...SLOTS.map((n) => h('div', { class: `slot-${n}` }, slots[n]?.(p))),
      ])
    }
  },
})
Container.refresh = vi.fn()

const mk = (name, props = [], events = []) =>
  defineComponent({ name, props, emits: events, setup: () => () => h('div', { class: name }) })

const stubs = {
  FlotoCrudContainer: Container,
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInput: defineComponent({
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue', 'change'],
    setup: () => () => h('input', { class: 'search' }),
  }),
  MIcon: true,
  MButton: defineComponent({
    name: 'MButton',
    props: ['id', 'loading'],
    emits: ['click'],
    setup:
      (p, { slots, emit }) =>
      () =>
        h(
          'button',
          { id: p.id, 'data-loading': String(!!p.loading), onClick: () => emit('click') },
          slots.default?.()
        ),
  }),
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MSwitch: mk('MSwitch', ['checked'], ['change']),
  FlotoAnchorLink: defineComponent({
    name: 'FlotoAnchorLink',
    emits: ['click'],
    setup:
      (p, { slots, emit }) =>
      () =>
        h('a', { onClick: () => emit('click') }, slots.default?.()),
  }),
  FlotoDeleteBtn: mk('FlotoDeleteBtn', ['message'], ['confirm']),
  SsoConfigPicker: mk('SsoConfigPicker', ['modelValue']),
  ProxyServerPicker: mk('ProxyServerPicker', ['modelValue']),
  UserImportConfigForm: defineComponent({
    name: 'UserImportConfigForm',
    props: ['formData', 'resetForm'],
    emits: ['update-default-data'],
    setup(p, { expose }) {
      expose({ isAllMappingFieldsValid: () => formState.valid })
      return () => h('div', { class: 'config-form' })
    },
  }),
  UserImportScheduleForm: mk('UserImportScheduleForm', ['formData']),
  ImportLdapUser: mk('ImportLdapUser', [], ['done']),
  UserImportHistoryDrawer: mk('UserImportHistoryDrawer', ['resourceId']),
}

const mountList = (row = {}) => {
  Container.row = row
  return mount(SsoUserImportList, { global: { stubs } })
}
const fnOf = (w, name) => w.findComponent(Container).props(name)

describe('SsoUserImportList branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    formState.valid = true
    fns.validate.mockResolvedValue(true)
    api.searchSsoUserImportConfigurationsApi.mockResolvedValue({ items: [], total: 0 })
    api.deleteSsoUserImportConfigurationsApi.mockResolvedValue({ id: 1 })
    api.updateSsoUserImportConfigurationsApi.mockResolvedValue({ id: 1 })
    api.createSsoUserImportConfigurationsApi.mockResolvedValue({ id: 2 })
    api.getImportUserApi.mockResolvedValue({})
    api.testSsoUserImportConfigurationApi.mockResolvedValue({})
    api.toggleSsoUserImportConfigurationsApi.mockResolvedValue({})
    window.$errorNotification = vi.fn()
    localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe('listing', () => {
    it('searches by the typed term', async () => {
      const w = mountList()
      w.findComponent(stubs.MInput).vm.$emit('update:modelValue', 'okta')
      await flushPromises()
      await fnOf(w, 'fetchFn')(10, 5)
      expect(api.searchSsoUserImportConfigurationsApi).toHaveBeenCalledWith({ name: 'okta' }, 10, 5)
    })

    it('refreshes the list when the search box changes', () => {
      const w = mountList()
      w.findComponent(stubs.MInput).vm.$emit('change')
      expect(fns.refreshList).toHaveBeenCalled()
    })

    it('creates through the toolbar button', async () => {
      await mountList().findAll('button')[0].trigger('click')
      expect(fns.create).toHaveBeenCalled()
    })

    it('deletes by id and returns the api result', async () => {
      const res = await fnOf(mountList(), 'deleteFn')({ id: 4 })
      expect(api.deleteSsoUserImportConfigurationsApi).toHaveBeenCalledWith(4)
      expect(res).toEqual({ id: 1 })
    })

    it('defaults new items to blocking unfound users', () => {
      expect(mountList().findComponent(Container).props('defaultItem')).toEqual({
        blockUnFoundUser: true,
      })
    })
  })

  describe('cells', () => {
    it.each([
      ['azure_ad', 'Azure AD'],
      ['unknown', '---'],
      [undefined, '---'],
    ])('provider %s renders %s', (ssoProvider, text) => {
      expect(mountList({ ssoProvider }).find('.slot-ssoProvider').text()).toBe(text)
    })

    it.each([
      [{ ssoConfigId: 4 }, true],
      [{}, false],
    ])('identity provider for %j picker=%s', (row, picker) => {
      const w = mountList(row)
      expect(w.findComponent(stubs.SsoConfigPicker).exists()).toBe(picker)
      if (!picker) expect(w.find('.slot-ssoConfigId').text()).toBe('---')
    })

    it.each([
      [{ proxyConfigId: 4 }, true],
      [{}, false],
    ])('proxy for %j picker=%s', (row, picker) => {
      const w = mountList(row)
      expect(w.findComponent(stubs.ProxyServerPicker).exists()).toBe(picker)
      if (!picker) expect(w.find('.slot-proxyConfigId').text()).toBe('---')
    })

    it.each([
      [{ frequency: 'interval' }, 'tc:hourly'],
      [{ frequency: 'daily' }, 'tc:daily'],
      [{}, 'tc:not_scheduled'],
    ])('frequency %j renders %s', (row, text) => {
      expect(mountList(row).find('.slot-frequency').text()).toBe(text)
    })

    it.each([
      ['Done', 'Done'],
      ['', '---'],
    ])('execution status %s renders %s', (executionStatus, text) => {
      expect(mountList({ executionStatus }).find('.slot-executionStatus').text()).toBe(text)
    })

    it('edits via the name link', async () => {
      const w = mountList({ name: 'Okta import' })
      await w.find('.slot-name a').trigger('click')
      expect(w.find('.slot-name').text()).toBe('Okta import')
      expect(fns.edit).toHaveBeenCalled()
    })
  })

  describe('enable switch and row actions', () => {
    it.each([
      [true, false],
      [false, true],
    ])('switch to %s toggles with disabled=%s then refreshes', async (checked, disabled) => {
      const w = mountList({ id: 6, enabled: !checked })
      expect(w.findComponent(stubs.MSwitch).props('checked')).toBe(!checked)
      w.findComponent(stubs.MSwitch).vm.$emit('change', checked)
      await flushPromises()
      expect(api.toggleSsoUserImportConfigurationsApi).toHaveBeenCalledWith(6, disabled)
      expect(Container.refresh).toHaveBeenCalled()
    })

    it.each([
      [{ enabled: true }, true],
      [{ enabled: false }, false],
    ])('import button for %j shown=%s', (row, shown) => {
      expect(
        mountList({ id: 1, ...row })
          .findComponent(stubs.ImportLdapUser)
          .exists()
      ).toBe(shown)
    })

    it('imports users with provider and id then refreshes', async () => {
      const w = mountList({ id: 3, enabled: true, ssoProvider: 'azure_ad' })
      w.findComponent(stubs.ImportLdapUser).vm.$emit('done')
      await flushPromises()
      expect(api.getImportUserApi).toHaveBeenCalledWith('azure_ad', 3)
      expect(Container.refresh).toHaveBeenCalled()
    })

    it('passes the id to the history drawer', () => {
      expect(
        mountList({ id: 8 }).findComponent(stubs.UserImportHistoryDrawer).props('resourceId')
      ).toBe(8)
    })

    it.each([
      [true, false],
      [false, true],
    ])('canDelete=%s -> invisible=%s and confirms removal', (canDelete, invisible) => {
      const w = mountList({ id: 1, canDelete })
      const del = w.findComponent(stubs.FlotoDeleteBtn)
      expect(del.classes('invisible')).toBe(invisible)
      del.vm.$emit('confirm')
      expect(fns.remove).toHaveBeenCalled()
    })
  })

  describe('scheduler editing mode', () => {
    it('switches the form to the scheduler and retitles it', async () => {
      const w = mountList({ id: 1 })
      expect(w.findComponent(stubs.UserImportConfigForm).exists()).toBe(true)
      expect(w.find('.slot-form-header').text()).toContain('"label":"tc:user_import"')
      await w.findAll('.slot-actions button')[0].trigger('click')
      expect(fns.edit).toHaveBeenCalled()
      expect(w.findComponent(stubs.UserImportScheduleForm).exists()).toBe(true)
      expect(w.findComponent(stubs.UserImportConfigForm).exists()).toBe(false)
      expect(w.find('.slot-form-header').text()).toContain('"label":"tc:scheduler"')
      expect(w.find('#test-connection-btn').exists()).toBe(false)
    })

    it('goes back to the config form when the form is hidden', async () => {
      const w = mountList({ id: 1 })
      await w.findAll('.slot-actions button')[0].trigger('click')
      w.findComponent(Container).vm.$emit('form-hide')
      await flushPromises()
      expect(w.findComponent(stubs.UserImportConfigForm).exists()).toBe(true)
    })

    it.each([
      [{ id: 1 }, 'edit_label'],
      [{}, 'add_label'],
    ])('header for %j uses %s', (row, key) => {
      expect(mountList(row).find('.slot-form-header').text()).toContain(key)
    })

    it('edits via the pencil button', async () => {
      const w = mountList({ id: 1 })
      await w.findAll('.slot-actions button')[1].trigger('click')
      expect(fns.edit).toHaveBeenCalled()
    })
  })

  describe('form actions', () => {
    it.each([
      [{ id: 1 }, 'update'],
      [{}, 'add'],
    ])('submit label for %j is %s', (row, label) => {
      expect(mountList(row).find('#update-add-btn').text()).toBe(label)
    })

    it('submits and cancels', async () => {
      const w = mountList({})
      await w.find('#update-add-btn').trigger('click')
      await w.find('#cancel-btn').trigger('click')
      expect(fns.submit).toHaveBeenCalled()
      expect(fns.cancel).toHaveBeenCalled()
    })

    it.each([
      ['non-google provider', { ssoProvider: 'azure_ad' }, true],
      ['google, new item', { ssoProvider: 'google_workspace' }, false],
      [
        'google, saved with unchanged credentials',
        { ssoProvider: 'google_workspace', id: 1 },
        true,
      ],
      [
        'google, saved with changed credentials',
        { ssoProvider: 'google_workspace', id: 1, clientId: 'new' },
        false,
      ],
    ])('test connection button for %s shown=%s', (_n, row, shown) => {
      expect(mountList(row).find('#test-connection-btn').exists()).toBe(shown)
    })

    it('hides test connection for credentials that differ from the loaded defaults', async () => {
      const row = reactive({
        ssoProvider: 'google_workspace',
        id: 1,
        clientId: 'a',
        clientSecret: 's',
      })
      const w = mountList(row)
      expect(w.find('#test-connection-btn').exists()).toBe(false)
      w.findComponent(stubs.UserImportConfigForm).vm.$emit('update-default-data', {
        clientId: 'a',
        clientSecret: 's',
      })
      await flushPromises()
      expect(w.find('#test-connection-btn').exists()).toBe(true)
    })

    it('tests the connection after validation with the spinner active until it settles', async () => {
      let done
      api.testSsoUserImportConfigurationApi.mockReturnValue(new Promise((r) => (done = r)))
      const row = { ssoProvider: 'azure_ad' }
      const w = mountList(row)
      await w.find('#test-connection-btn').trigger('click')
      await flushPromises()
      expect(api.testSsoUserImportConfigurationApi).toHaveBeenCalledWith('azure_ad', row)
      expect(w.find('#test-connection-btn').attributes('data-loading')).toBe('true')
      done({})
      await flushPromises()
      expect(w.find('#test-connection-btn').attributes('data-loading')).toBe('false')
    })

    it('does not test when validation fails', async () => {
      fns.validate.mockResolvedValue(false)
      const w = mountList({ ssoProvider: 'azure_ad' })
      await w.find('#test-connection-btn').trigger('click')
      await flushPromises()
      expect(api.testSsoUserImportConfigurationApi).not.toHaveBeenCalled()
    })
  })

  describe('create', () => {
    it('posts a plain provider as-is and resolves with the created item', async () => {
      const res = await fnOf(mountList(), 'createFn')({ name: 'x', ssoProvider: 'azure_ad' })
      expect(api.createSsoUserImportConfigurationsApi).toHaveBeenCalledWith({
        name: 'x',
        ssoProvider: 'azure_ad',
      })
      expect(res).toEqual({ id: 2 })
    })

    it('swallows a creation failure and returns undefined', async () => {
      api.createSsoUserImportConfigurationsApi.mockRejectedValue(new Error('boom'))
      await expect(
        fnOf(mountList(), 'createFn')({ ssoProvider: 'azure_ad' })
      ).resolves.toBeUndefined()
    })

    it('runs the Google OAuth consent flow and sends the returned code', async () => {
      vi.useFakeTimers()
      const popup = { close: vi.fn() }
      const open = vi.spyOn(window, 'open').mockReturnValue(popup)
      localStorage.setItem('app:oauth.code', 'stale')
      const w = mountList()
      const promise = fnOf(w, 'createFn')({ ssoProvider: 'google_workspace', clientId: 'cid' })
      expect(localStorage.getItem('app:oauth.code')).toBeNull()
      expect(open.mock.calls[0][0]).toContain('client_id=cid')
      expect(open.mock.calls[0][0]).toContain('response_type=code')
      await vi.advanceTimersByTimeAsync(2000)
      localStorage.setItem('app:oauth.code', 'CODE')
      await vi.advanceTimersByTimeAsync(2000)
      await promise
      expect(popup.close).toHaveBeenCalled()
      expect(api.createSsoUserImportConfigurationsApi).toHaveBeenCalledWith({
        ssoProvider: 'google_workspace',
        clientId: 'cid',
        code: 'CODE',
      })
    })

    it('resets processing after a Google creation failure', async () => {
      api.createSsoUserImportConfigurationsApi.mockRejectedValue(new Error('x'))
      vi.spyOn(window, 'open').mockReturnValue({ close: vi.fn() })
      localStorage.setItem('app:oauth.code', 'C')
      // code present only after removeItem, so seed it during the open call
      window.open.mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'C')
        return { close: vi.fn() }
      })
      await expect(
        fnOf(mountList(), 'createFn')({ ssoProvider: 'google_workspace' })
      ).resolves.toBeUndefined()
    })
  })

  describe('update', () => {
    it('updates a non-google config directly', async () => {
      const res = await fnOf(mountList(), 'updateFn')({ id: 1, ssoProvider: 'azure_ad' })
      expect(api.updateSsoUserImportConfigurationsApi).toHaveBeenCalledWith({
        id: 1,
        ssoProvider: 'azure_ad',
      })
      expect(res).toEqual({ id: 1 })
    })

    it('swallows an update failure', async () => {
      api.updateSsoUserImportConfigurationsApi.mockRejectedValue(new Error('x'))
      await expect(
        fnOf(mountList(), 'updateFn')({ id: 1, ssoProvider: 'azure_ad' })
      ).resolves.toBeUndefined()
    })

    it('blocks a google update when mappings are incomplete and notifies', async () => {
      formState.valid = false
      const w = mountList({ id: 1, ssoProvider: 'google_workspace' })
      const res = fnOf(w, 'updateFn')({ id: 1, ssoProvider: 'google_workspace' })
      expect(res).toBeUndefined()
      expect(window.$errorNotification).toHaveBeenCalledWith({
        message: 'error',
        description: 'mapping_fields_are_required',
      })
      expect(api.updateSsoUserImportConfigurationsApi).not.toHaveBeenCalled()
    })

    it('updates a google config with unchanged credentials without consent', async () => {
      const w = mountList({ id: 1, ssoProvider: 'google_workspace' })
      await fnOf(w, 'updateFn')({ id: 1, ssoProvider: 'google_workspace' })
      expect(api.updateSsoUserImportConfigurationsApi).toHaveBeenCalled()
    })

    it('blocks the oauth path when mappings are invalid for changed credentials', async () => {
      formState.valid = false
      const open = vi.spyOn(window, 'open')
      const w = mountList({ id: 1, ssoProvider: 'google_workspace' })
      const res = fnOf(w, 'updateFn')({ id: 1, ssoProvider: 'google_workspace', clientId: 'new' })
      expect(res).toBeUndefined()
      expect(open).not.toHaveBeenCalled()
      expect(window.$errorNotification).toHaveBeenCalled()
    })

    it('runs the oauth flow when credentials changed and mappings are valid', async () => {
      vi.useFakeTimers()
      const popup = { close: vi.fn() }
      vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'NEWCODE')
        return popup
      })
      const w = mountList({ id: 1, ssoProvider: 'google_workspace' })
      const res = await fnOf(
        w,
        'updateFn'
      )({ id: 1, ssoProvider: 'google_workspace', clientId: 'new' })
      expect(popup.close).toHaveBeenCalled()
      expect(api.updateSsoUserImportConfigurationsApi).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'NEWCODE', clientId: 'new' })
      )
      expect(res).toEqual({ id: 1 })
    })

    it('swallows an update failure in the oauth flow', async () => {
      api.updateSsoUserImportConfigurationsApi.mockRejectedValue(new Error('x'))
      vi.spyOn(window, 'open').mockImplementation(() => {
        localStorage.setItem('app:oauth.code', 'C')
        return { close: vi.fn() }
      })
      const w = mountList({ id: 1, ssoProvider: 'google_workspace' })
      await expect(
        fnOf(w, 'updateFn')({ id: 1, ssoProvider: 'google_workspace', clientId: 'new' })
      ).resolves.toBeUndefined()
    })

    it('does not use oauth when the scheduler is being edited', async () => {
      const open = vi.spyOn(window, 'open')
      const w = mountList({ id: 1, ssoProvider: 'google_workspace' })
      await w.findAll('.slot-actions button')[0].trigger('click')
      await fnOf(w, 'updateFn')({ id: 1, ssoProvider: 'google_workspace', clientId: 'new' })
      expect(open).not.toHaveBeenCalled()
      expect(api.updateSsoUserImportConfigurationsApi).toHaveBeenCalled()
    })
  })
})

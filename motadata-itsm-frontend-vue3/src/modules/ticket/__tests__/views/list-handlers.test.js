import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@data/form-rules'
import { transformSearchCriteriasForServer } from '@data/search'

// All mutable test inputs live here so vi.mock factories can reach them.
const ctl = vi.hoisted(() => ({
  route: { params: { ticketType: 'request' }, query: {}, meta: {} },
  pageProps: {},
  auth: { isPortalLogin: false },
  msp: { enableMsp: false },
  ai: { value: false },
  pref: {},
  form: { fields: [] },
  hidden: [],
  rules: {},
  statusIds: { closed: 10, resolved: 9 },
  bus: { on: vi.fn(), off: vi.fn() },
  layoutRefresh: vi.fn(),
  noteOpen: vi.fn(),
  noteClose: vi.fn(),
  dialogQualified: vi.fn(() => false),
  dialogShow: vi.fn(),
  dialogHide: vi.fn(),
  noteQualified: vi.fn(() => false),
  slotProps: { before: {}, sort: {} },
  openPanel: vi.fn(),
  selectSearch: vi.fn(),
  fetchForm: vi.fn(() => Promise.resolve()),
  fetchStatus: vi.fn(() => Promise.resolve()),
}))

const api = vi.hoisted(() => ({
  searchTicketsApi: vi.fn(() => Promise.resolve({})),
  updateApi: vi.fn((m, t) => Promise.resolve({ saved: t })),
  exportDataApi: vi.fn(() => Promise.resolve({})),
  downloadApi: vi.fn(() => Promise.resolve({})),
  getFormApi: vi.fn(() => Promise.resolve({ fields: ['sc-field'] })),
  scRules: vi.fn(() => Promise.resolve({})),
}))

vi.mock('vue-router', () => ({ useRoute: () => ctl.route }))
vi.mock('@utils/emitter', () => ({ default: ctl.bus }))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ openPanel: ctl.openPanel }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: ctl.ai }),
}))
vi.mock('@state/status/helpers', () => {
  const find = { value: (name) => ({ id: ctl.statusIds[name] }) }
  return {
    useStatusComputed: () => ({
      requestFindStatus: find,
      problemFindStatus: { value: () => null },
    }),
    useStatusMethods: () => ({ fetch: ctl.fetchStatus }),
  }
})
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: ctl.fetchForm }),
  useFormComputed: () => {
    const form = {
      get value() {
        return ctl.form
      },
    }
    const hidden = {
      get value() {
        return ctl.hidden
      },
    }
    return {
      requestForm: form,
      problemForm: form,
      requestHiddenFields: hidden,
      problemHiddenFields: hidden,
      feedbackForm: form,
      feedbackHiddenFields: hidden,
    }
  },
}))
vi.mock('@state/page/pageStore', () => ({
  usePageStore: () => ({
    getPageProperty: (m, key) => (key === 'searches' ? ctl.searches?.value : ctl.pageProps[key]),
    selectSearch: ctl.selectSearch,
  }),
}))
vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ctl.pref,
}))
vi.mock('@state/msp-config/mspConfigStore', () => ({ useMspConfigStore: () => ctl.msp }))
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => ctl.auth }))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'service_catalog'] } }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({ useCustomRulesComputed: () => ctl.rules }))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (p) => `enc(${p})` }))
vi.mock('@modules/form/form-api', () => ({ getFormApi: api.getFormApi }))
vi.mock('@modules/custom-rules/custom-rules-api', () => ({
  getServiceCatalogCustomRulesInfoApi: api.scRules,
}))
vi.mock('@modules/reports/reports-api', () => ({ downloadApi: api.downloadApi }))
vi.mock('../../ticket-api', () => api)
vi.mock('../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: (...a) => ctl.noteQualified(...a),
}))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { name: 'Subject', key: 'subject', sortable: true },
    { name: 'Status', key: 'statusId', sortable: true },
    { name: 'Company', key: 'companyId' },
    { name: 'Sentiment', key: 'sentiment' },
    { name: 'Hidden', key: 'secret' },
  ],
}))

const { comps } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const mk = (name, props = [], { emits = [], slots = [], scope = {}, expose } = {}) =>
    defineComponent({
      name,
      props,
      emits,
      setup(p, { slots: s, expose: ex }) {
        if (expose) ex(expose)
        return () =>
          h('div', { class: `c-${name}` }, [
            s.default?.(),
            ...slots.map((n) => s[n]?.(scope[n] || {})),
          ])
      },
    })
  const layout = defineComponent({
    name: 'ListWithPreviewLayout',
    props: [
      'columns',
      'view',
      'moduleName',
      'updateFn',
      'fetchFn',
      'hideSearchSelector',
      'fetchImmediate',
      'defaultQualifications',
      'dashboardModuleName',
      'searchTitle',
    ],
    emits: ['viewChange', 'navigate-to-item', 'pageChange'],
    setup(_, { slots, expose }) {
      expose({ refresh: ctl.layoutRefresh })
      return () =>
        h('div', [
          slots.title?.(),
          slots['search-selector']?.(),
          slots.search?.(),
          slots['grid-actions-before']?.(ctl.slotProps.before),
          slots['grid-actions-after']?.(),
          slots['bulk-update-error']?.(),
          slots['bulk-actions']?.({ selected: [] }),
          slots['sort-controls']?.(ctl.slotProps.sort),
          slots.row?.({ item: { id: 1 } }),
          slots.detail?.({ item: { id: 7 }, replaceItem: ctl.replaceItem }),
        ])
    },
  })
  return {
    comps: {
      layout,
      mk,
      dialog: mk('DialogRulesConfirmModal', ['moduleName'], {
        emits: ['confirm'],
        expose: {
          checkIsDialogRulesQualifide: (...a) => ctl.dialogQualified(...a),
          showIfQualified(...args) {
            const qualified = this.checkIsDialogRulesQualifide(...args)
            if (qualified) this.handleShow?.()
            return qualified
          },
          handleShow: () => ctl.dialogShow(),
          handleHide: () => ctl.dialogHide(),
        },
      }),
      note: mk('NoteRules', ['createFn'], {
        expose: { openForm: () => ctl.noteOpen(), closeForm: () => ctl.noteClose() },
      }),
    },
  }
})

vi.mock('../../components/list-with-preview/list-with-preview-layout.vue', () => ({
  default: comps.layout,
}))
vi.mock('@components/providers/auto-refresh-provider.vue', () => ({
  default: comps.mk('AutoRefreshProvider', ['moduleName'], { emits: ['timer-count-change'] }),
}))
vi.mock('@components/call-timer.vue', () => ({
  default: comps.mk('CallTimer', ['startTime', 'type']),
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  default: comps.mk('ExportDrawer', ['moduleName', 'defaultSelectedColumns', 'createFn'], {
    slots: ['trigger'],
    scope: { trigger: { open: () => ctl.exportOpen() } },
  }),
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: comps.mk('ExportButton', ['downloadFn', 'fileName'], { slots: ['trigger'] }),
}))
vi.mock('@components/note-rules/note-rules.vue', () => ({ default: comps.note }))
vi.mock('@components/dialog-rules/dialog-rules.vue', () => ({ default: comps.dialog }))
vi.mock('@components/crud/column-selector.vue', () => ({
  default: comps.mk('ColumnSelector', ['modelValue', 'availableColumns', 'columnOrder'], {
    emits: ['change', 'update:modelValue'],
  }),
}))
vi.mock('../../components/detail.vue', () => ({
  default: comps.mk('DetailView', ['moduleName', 'resourceId', 'onChange']),
}))
vi.mock('../../components/bulk-actions.vue', () => ({
  default: comps.mk('BulkActions', ['moduleName', 'mode'], { emits: ['bulk-update-error'] }),
}))
vi.mock('../../components/confirm-close-modal.vue', () => ({
  default: comps.mk('ConfirmCloseModal', ['moduleName'], {
    emits: ['confirm', 'cancel'],
    slots: ['message'],
  }),
}))
vi.mock('../../components/bulk-update-error-drawer.vue', () => ({
  default: comps.mk('BulkUpdateErrorDrawer', ['errors']),
}))
vi.mock('../../components/list-table-row.vue', () => ({
  default: comps.mk('TableRow', [
    'disabled',
    'moduleName',
    'closedStatusId',
    'resolvedStatusId',
    'isRequiredFn',
    'item',
  ]),
}))
vi.mock('../../components/ticket-form-edit-modal.vue', () => ({
  default: comps.mk('TicketFormEditModal', ['submitFn', 'resource'], { emits: ['cancel'] }),
}))
vi.mock('../../components/list-page-actions-menu.vue', () => ({
  default: comps.mk('ListPageActionMenu', ['moduleName']),
}))

import TicketList from '../../views/list.vue'

describe('ticket list view handlers', () => {
  const wrappers = []
  let formRulesContext

  const mountList = async (props = {}) => {
    const w = mount(TicketList, {
      props,
      global: {
        provide: { formRulesContext },
        stubs: { MTooltip: slotStub('MTooltip') },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }
  const layoutOf = (w) => w.findComponent({ name: 'ListWithPreviewLayout' })
  const updateFn = (w) => layoutOf(w).props('updateFn')
  const track = (p) => {
    const state = { settled: false, value: undefined }
    state.promise = p.then((v) => {
      state.settled = true
      state.value = v
      return v
    })
    return state
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ctl.route.params = { ticketType: 'request' }
    ctl.pageProps = {}
    ctl.searches = undefined
    ctl.auth.isPortalLogin = false
    ctl.msp.enableMsp = false
    ctl.ai.value = false
    ctl.hidden = []
    ctl.form = { fields: [] }
    ctl.statusIds = { closed: 10, resolved: 9 }
    ctl.slotProps = { before: {}, sort: {} }
    ctl.pref = {
      attachmentPassword: 'pref-pass',
      theme: 'light',
      defaultListingColumns: () => ['subject', 'statusId', 'companyId', 'sentiment', 'ghost'],
      defaultLayout: () => 'list',
      preferences: {},
      fetch: vi.fn(),
      updateModulePreference: vi.fn(() => Promise.resolve()),
    }
    ctl.rules = {
      getFields: vi.fn(() => []),
      getQualifiedFields: vi.fn(() => ({})),
      getDialogFields: vi.fn(() => []),
      getQualifiedDialogFields: vi.fn(() => ({})),
    }
    ctl.dialogQualified.mockReturnValue(false)
    ctl.noteQualified.mockReturnValue(false)
    ctl.exportOpen = vi.fn()
    ctl.replaceItem = vi.fn()
    api.scRules.mockResolvedValue({})
    formRulesContext = {
      showEditFormModal: false,
      updatedResource: null,
      unTouchedResource: null,
      allAvailableFormRules: [],
      handleHideEditFormModal: vi.fn(),
      applyFormRules: vi.fn(),
      isFormRuleQualified: vi.fn(() => false),
      fetchServiceCatalogFormRules: vi.fn(() => Promise.resolve()),
      getFormRules: vi.fn(() => Promise.resolve()),
      setServiceCatalogFormFieldsForDetails: vi.fn(),
    }
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    window.history.replaceState(null, '')
  })

  describe('updateItem', () => {
    it('saves straight through when nothing intercepts it', async () => {
      const w = await mountList()
      const ticket = { id: 1, subject: 's', statusId: 2 }
      await expect(updateFn(w)(ticket)).resolves.toEqual({ saved: ticket })
      expect(api.updateApi).toHaveBeenCalledWith('request', ticket)
      expect(formRulesContext.getFormRules).toHaveBeenCalled()
    })

    it('loads the service-catalog form and rules for catalog tickets', async () => {
      const w = await mountList()
      await updateFn(w)({ id: 1, serviceCatalogId: 5 })
      expect(api.getFormApi).toHaveBeenCalledWith('service_catalog', 5, { archived: true }, false)
      expect(formRulesContext.setServiceCatalogFormFieldsForDetails).toHaveBeenCalledWith([
        'sc-field',
      ])
      expect(formRulesContext.fetchServiceCatalogFormRules).toHaveBeenCalledWith(5)
      expect(formRulesContext.getFormRules).not.toHaveBeenCalled()
    })

    it('passes the portal flag when loading the catalog form', async () => {
      ctl.auth.isPortalLogin = true
      const w = await mountList()
      await updateFn(w)({ id: 1, serviceCatalogId: 5 })
      expect(api.getFormApi).toHaveBeenCalledWith('service_catalog', 5, { archived: true }, true)
    })

    it('hands a qualifying edit to the form rules and resolves when the edit modal submits', async () => {
      formRulesContext.isFormRuleQualified.mockReturnValue(true)
      formRulesContext.showEditFormModal = true
      formRulesContext.updatedResource = { id: 1 }
      const w = await mountList()
      const ticket = { id: 1, priorityId: 3 }
      const result = track(updateFn(w)(ticket))
      await flushPromises()

      const scope = {
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: [userTypeMap['all'], userTypeMap['technician'], userTypeMap['logged_in_user']],
        eventType: eventTypeMap['change'],
        triggerFields: ['id', 'priorityId'],
      }
      expect(formRulesContext.isFormRuleQualified).toHaveBeenCalledWith(scope)
      expect(formRulesContext.applyFormRules).toHaveBeenCalledWith(
        ticket,
        { externalApiQual: true },
        scope
      )
      expect(api.updateApi).not.toHaveBeenCalled()
      expect(result.settled).toBe(false)

      const modal = w.findComponent({ name: 'TicketFormEditModal' })
      await modal.props('submitFn')({ id: 1, priorityId: 4 })
      await result.promise
      expect(api.updateApi).toHaveBeenCalledWith('request', { id: 1, priorityId: 4 })
      expect(formRulesContext.handleHideEditFormModal).toHaveBeenCalled()
      expect(result.value).toEqual({ saved: { id: 1, priorityId: 4 } })
    })

    it('submits only the changed properties from the edit modal', async () => {
      formRulesContext.unTouchedResource = { id: 1, subject: 'a', priorityId: 3 }
      formRulesContext.showEditFormModal = true
      formRulesContext.updatedResource = { id: 1 }
      formRulesContext.isFormRuleQualified.mockReturnValue(true)
      const w = await mountList()
      track(updateFn(w)({ id: 1, priorityId: 4 }))
      await flushPromises()
      const submit = w.findComponent({ name: 'TicketFormEditModal' }).props('submitFn')
      await submit({ id: 1, subject: 'a', priorityId: 4 })
      const sent = api.updateApi.mock.calls[0][1]
      expect(sent).toMatchObject({ id: 1, priorityId: 4 })
      expect(sent).not.toHaveProperty('subject')
    })

    it('does not bypass form rules for the dialog confirm re-save', async () => {
      formRulesContext.isFormRuleQualified.mockReturnValue(true)
      const w = await mountList()
      await updateFn(w)({ id: 1, priorityId: 4 }, true, false)
      expect(formRulesContext.applyFormRules).not.toHaveBeenCalled()
      expect(api.updateApi).toHaveBeenCalled()
    })

    describe('note-required fields', () => {
      beforeEach(() => {
        ctl.rules.getFields.mockReturnValue(['priorityId'])
        ctl.noteQualified.mockReturnValue(true)
      })

      it('opens the note drawer, keeps the save pending, and saves with the note', async () => {
        const w = await mountList()
        const ticket = { id: 1, priorityId: 3 }
        const result = track(updateFn(w)(ticket))
        await flushPromises()

        expect(ctl.noteOpen).toHaveBeenCalled()
        expect(formRulesContext.handleHideEditFormModal).toHaveBeenCalled()
        expect(api.updateApi).not.toHaveBeenCalled()
        expect(result.settled).toBe(false)

        await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
        await result.promise
        expect(api.updateApi).toHaveBeenCalledWith('request', {
          note: 'why',
          id: 1,
          priorityId: 3,
        })
        expect(ctl.noteClose).toHaveBeenCalled()
        expect(result.value).toEqual({ saved: { note: 'why', id: 1, priorityId: 3 } })
      })

      it('prefers the form-rule updated resource as the pending change', async () => {
        formRulesContext.updatedResource = { id: 1, priorityId: 3, extra: 'x' }
        const w = await mountList()
        const result = track(updateFn(w)({ id: 1, priorityId: 3 }))
        await flushPromises()
        await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'n' })
        await result.promise
        expect(api.updateApi).toHaveBeenCalledWith('request', {
          note: 'n',
          id: 1,
          priorityId: 3,
          extra: 'x',
        })
      })

      it('skips the note when forceUpdate is set', async () => {
        const w = await mountList()
        await updateFn(w)({ id: 1, priorityId: 3 }, true)
        expect(ctl.noteOpen).not.toHaveBeenCalled()
        expect(api.updateApi).toHaveBeenCalled()
      })

      it('skips the note when the note field did not actually change', async () => {
        formRulesContext.unTouchedResource = { id: 1, priorityId: 3 }
        const w = await mountList()
        await updateFn(w)({ id: 1, priorityId: 3 })
        expect(ctl.noteOpen).not.toHaveBeenCalled()
        expect(api.updateApi).toHaveBeenCalled()
      })

      it('asks for the note when the note field changed against the untouched resource', async () => {
        formRulesContext.unTouchedResource = { id: 1, priorityId: 2 }
        const w = await mountList()
        track(updateFn(w)({ id: 1, priorityId: 3 }))
        await flushPromises()
        expect(ctl.noteOpen).toHaveBeenCalled()
      })

      it('does not show the dialog when the note rule still applies', async () => {
        formRulesContext.unTouchedResource = { id: 1, priorityId: 3 }
        ctl.dialogQualified.mockReturnValue(true)
        const w = await mountList()
        await updateFn(w)({ id: 1, priorityId: 3 })
        expect(ctl.dialogShow).not.toHaveBeenCalled()
        expect(api.updateApi).toHaveBeenCalled()
      })

      it('uses the per-catalog rules when they are loaded', async () => {
        api.scRules.mockResolvedValue({
          5: {
            noteRules: ['subject'],
            dialogRules: ['d'],
            qualifiedDialogRules: { q: 1 },
            qualifiedRequiredNoteRules: { r: 1 },
          },
        })
        const w = await mountList()
        track(updateFn(w)({ id: 1, serviceCatalogId: 5, subject: 'x' }))
        await flushPromises()
        expect(ctl.noteOpen).toHaveBeenCalled()
        expect(ctl.noteQualified.mock.calls.at(-1)[2]).toEqual({ r: 1 })
      })

      it('falls back to the global catalog rules for an unknown catalog item', async () => {
        ctl.rules.getFields.mockImplementation((m) =>
          m === 'service_catalog' ? ['subject'] : ['priorityId']
        )
        const w = await mountList()
        track(updateFn(w)({ id: 1, serviceCatalogId: 99, subject: 'x' }))
        await flushPromises()
        expect(ctl.rules.getFields).toHaveBeenCalledWith('service_catalog')
        expect(ctl.noteOpen).toHaveBeenCalled()
      })
    })

    describe('dialog rules', () => {
      beforeEach(() => ctl.dialogQualified.mockReturnValue(true))

      it('shows the confirm dialog, holds the save, and saves on confirm', async () => {
        const w = await mountList()
        const result = track(updateFn(w)({ id: 1, subject: 's' }))
        await flushPromises()
        expect(ctl.dialogShow).toHaveBeenCalled()
        expect(api.updateApi).not.toHaveBeenCalled()

        await w.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
        await result.promise
        expect(api.updateApi).toHaveBeenCalledWith('request', { id: 1, subject: 's' })
        expect(ctl.dialogHide).toHaveBeenCalled()
      })

      it('uses the form-rule updated resource as the pending change', async () => {
        formRulesContext.updatedResource = { id: 1, subject: 'rule' }
        const w = await mountList()
        const result = track(updateFn(w)({ id: 1, subject: 's' }))
        await flushPromises()
        await w.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
        await result.promise
        expect(api.updateApi).toHaveBeenCalledWith('request', { id: 1, subject: 'rule' })
      })

      it('skips the dialog on forceUpdate', async () => {
        const w = await mountList()
        await updateFn(w)({ id: 1 }, true)
        expect(ctl.dialogShow).not.toHaveBeenCalled()
      })

      it('passes catalog dialog rules to the qualification check', async () => {
        api.scRules.mockResolvedValue({
          5: { noteRules: [], dialogRules: ['d'], qualifiedDialogRules: { q: 1 } },
        })
        const w = await mountList()
        track(updateFn(w)({ id: 1, serviceCatalogId: 5 }))
        await flushPromises()
        expect(ctl.dialogQualified).toHaveBeenCalledWith({ id: 1, serviceCatalogId: 5 }, ['d'], {
          q: 1,
        })
      })
    })

    describe('closed status', () => {
      it('opens the confirm-close modal and keeps the save pending', async () => {
        const w = await mountList()
        const result = track(updateFn(w)({ id: 4, statusId: 10 }))
        await flushPromises()
        expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(true)
        expect(api.updateApi).not.toHaveBeenCalled()
        expect(result.settled).toBe(false)
      })

      it('shows the related-tickets message only for tickets with secondary tickets', async () => {
        const w = await mountList()
        track(updateFn(w)({ id: 4, statusId: 10, hasSecondaryTickets: true }))
        await flushPromises()
        expect(w.find('.c-ConfirmCloseModal').text()).toContain('confirm_close_related')
      })

      it('omits the related-tickets message otherwise', async () => {
        const w = await mountList()
        track(updateFn(w)({ id: 4, statusId: 10 }))
        await flushPromises()
        expect(w.find('.c-ConfirmCloseModal').text()).not.toContain('confirm_close_related')
      })

      it('saves with force on confirm, resolves the original call and closes the modal', async () => {
        const w = await mountList()
        const result = track(updateFn(w)({ id: 4, statusId: 10 }))
        await flushPromises()
        await w.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('confirm', { note: 'bye' })
        await flushPromises()
        expect(api.updateApi).toHaveBeenCalledWith('request', { note: 'bye', id: 4 })
        expect(result.settled).toBe(true)
        expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
      })

      it('closes the modal on cancel without saving', async () => {
        const w = await mountList()
        track(updateFn(w)({ id: 4, statusId: 10 }))
        await flushPromises()
        await w.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('cancel')
        expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
        expect(api.updateApi).not.toHaveBeenCalled()
      })

      it('saves a closed status directly when forced or when form rules are off', async () => {
        const w = await mountList()
        await updateFn(w)({ id: 4, statusId: 10 }, true)
        await updateFn(w)({ id: 4, statusId: 10 }, false, false)
        expect(api.updateApi).toHaveBeenCalledTimes(2)
        expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
      })

      it('does not treat another status as closed', async () => {
        const w = await mountList()
        await updateFn(w)({ id: 4, statusId: 3 })
        expect(api.updateApi).toHaveBeenCalled()
      })
    })
  })

  describe('export and download', () => {
    const exportData = {
      exportFormat: 'csv',
      enabled: true,
      columns: ['subject', 'statusId'],
      protectedPassword: 'secret',
    }
    const criteria = [{ valueType: 'keyword', value: 'printer' }]

    beforeEach(() => {
      ctl.slotProps.before = { refreshList: vi.fn(), itemsLength: 3, sortedColumn: '-createdTime' }
      ctl.pageProps = { searchCriterias: criteria }
    })

    it('posts the model, ordered columns and computed qualification', async () => {
      const w = await mountList()
      await w.findComponent({ name: 'ExportDrawer' }).props('createFn')(exportData)
      expect(api.exportDataApi).toHaveBeenCalledWith(
        {
          model: 'request',
          exportFormat: 'csv',
          enabled: true,
          attachmentPassword: 'enc(secret)',
          columns: [
            { propKey: 'subject', orderNumber: 1 },
            { propKey: 'statusId', orderNumber: 2 },
          ],
          qualification: transformSearchCriteriasForServer('request', criteria),
        },
        undefined,
        '-createdTime'
      )
    })

    it('encrypts the preference password when none is typed', async () => {
      const w = await mountList()
      await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({
        ...exportData,
        protectedPassword: '',
      })
      expect(api.exportDataApi.mock.calls[0][0].attachmentPassword).toBe('enc(pref-pass)')
    })

    it('sends no password when protection is disabled', async () => {
      const w = await mountList()
      await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({
        ...exportData,
        enabled: false,
      })
      expect(api.exportDataApi.mock.calls[0][0].attachmentPassword).toBe('')
    })

    it('lets defaultQualifications override the computed qualification', async () => {
      const qual = { custom: true }
      const w = await mountList({ defaultQualifications: qual })
      await w.findComponent({ name: 'ExportDrawer' }).props('createFn')(exportData)
      expect(api.exportDataApi.mock.calls[0][0].qualification).toEqual(qual)
    })

    it('downloads the currently selected columns', async () => {
      const w = await mountList()
      await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({
        exportFormat: 'excel',
        enabled: false,
      })
      expect(api.downloadApi).toHaveBeenCalledWith(
        'request',
        {
          model: 'request',
          exportFormat: 'excel',
          enabled: false,
          attachmentPassword: '',
          qualification: transformSearchCriteriasForServer('request', criteria),
          columns: [
            { propKey: 'subject', orderNumber: 1 },
            { propKey: 'statusId', orderNumber: 2 },
          ],
        },
        '-createdTime'
      )
    })

    it('lets defaultQualifications override the download qualification', async () => {
      const qual = { custom: true }
      const w = await mountList({ defaultQualifications: qual })
      await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({ enabled: true })
      expect(api.downloadApi.mock.calls[0][1].qualification).toEqual(qual)
    })

    it('hides export and download when the list is empty', async () => {
      ctl.slotProps.before = { refreshList: vi.fn(), itemsLength: 0, sortedColumn: null }
      const w = await mountList()
      expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
    })

    it('opens the export drawer from its trigger button', async () => {
      const w = await mountList()
      await w.find('[aria-label="export"]').trigger('click')
      expect(ctl.exportOpen).toHaveBeenCalled()
    })
  })

  describe('isRequiredFn', () => {
    beforeEach(() => {
      ctl.form = {
        fields: [
          { paramName: 'subject', required: true, requesterRequired: false },
          { paramName: 'category', required: false, requesterRequired: true },
        ],
      }
    })

    it.each([
      [false, 'subject', true],
      [false, 'category', false],
      [true, 'subject', false],
      [true, 'category', true],
      [false, 'unknown', undefined],
      [true, 'unknown', undefined],
    ])('portal=%s field=%s -> %s', async (portal, field, expected) => {
      ctl.auth.isPortalLogin = portal
      const w = await mountList()
      expect(w.findComponent({ name: 'TableRow' }).props('isRequiredFn')(field)).toBe(expected)
    })

    it('treats a form without fields as not required', async () => {
      ctl.form = {}
      const w = await mountList()
      expect(w.findComponent({ name: 'TableRow' }).props('isRequiredFn')('subject')).toBeUndefined()
    })
  })

  describe('bulk actions mode', () => {
    it.each([
      ['spam', [{ paramName: 'spam' }]],
      ['archive', [{ paramName: 'removed' }]],
      [undefined, [{ paramName: 'subject' }]],
      [undefined, undefined],
    ])('passes %s to BulkActions', async (mode, qualifications) => {
      ctl.pageProps = { selectedSearch: qualifications ? { qualifications } : undefined }
      const w = await mountList()
      expect(w.findComponent({ name: 'BulkActions' }).props('mode')).toBe(mode)
    })

    it('shows the bulk error banner and clears it on page change', async () => {
      const w = await mountList()
      expect(w.find('.bulk-update-alert').exists()).toBe(false)
      await w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
      expect(w.find('.bulk-update-alert').text()).toContain('bulk_update_error')
      expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual([
        { id: 1 },
      ])
      await layoutOf(w).vm.$emit('pageChange')
      expect(w.find('.bulk-update-alert').exists()).toBe(false)
    })
  })

  describe('layout wiring', () => {
    it('switches to the subject-only column set in split view', async () => {
      const w = await mountList()
      expect(
        layoutOf(w)
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['subject', 'statusId'])
      await layoutOf(w).vm.$emit('viewChange', 'split')
      expect(layoutOf(w).props('view')).toBe('split')
      expect(layoutOf(w).props('columns')).toHaveLength(1)
      expect(w.findComponent({ name: 'ColumnSelector' }).exists()).toBe(false)
    })

    it('starts in the preferred layout', async () => {
      ctl.pref.defaultLayout = () => 'split'
      const w = await mountList()
      expect(layoutOf(w).props('view')).toBe('split')
    })

    it('opens a panel for the navigated item', async () => {
      const w = await mountList()
      await layoutOf(w).vm.$emit('navigate-to-item', { id: 8, name: 'REQ-8' })
      expect(ctl.openPanel).toHaveBeenCalledWith(8, 'request', 'REQ-8')
    })

    it('drops hidden, msp and ai-gated columns', async () => {
      ctl.hidden = ['statusId']
      const w = await mountList()
      expect(
        w
          .findComponent({ name: 'ColumnSelector' })
          .props('availableColumns')
          .map((c) => c.key)
      ).toEqual(['subject', 'secret'])
    })

    it('keeps company and sentiment columns when msp and ai are licensed', async () => {
      ctl.msp.enableMsp = true
      ctl.ai.value = true
      const w = await mountList()
      const keys = w
        .findComponent({ name: 'ColumnSelector' })
        .props('availableColumns')
        .map((c) => c.key)
      expect(keys).toContain('companyId')
      expect(keys).toContain('sentiment')
    })

    it('skips column preparation for modules without a configurable form', async () => {
      ctl.route.params = { ticketType: 'feedback' }
      ctl.form = { fields: [] }
      const w = await mountList()
      expect(w.findComponent({ name: 'ColumnSelector' }).props('availableColumns')).toEqual([])
    })

    it('saves column choices then refreshes the list', async () => {
      const refreshList = vi.fn()
      ctl.slotProps.before = { refreshList, itemsLength: 0, sortedColumn: null }
      const w = await mountList()
      await w.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [{ key: 'subject' }])
      await flushPromises()
      expect(ctl.pref.updateModulePreference).toHaveBeenCalledWith({
        moduleName: 'request',
        columns: ['subject'],
      })
      expect(refreshList).toHaveBeenCalled()
    })

    it('refreshes from the toolbar button', async () => {
      const refreshList = vi.fn()
      ctl.slotProps.before = { refreshList, itemsLength: 0, sortedColumn: null }
      const w = await mountList()
      await w.find('[aria-label="refresh"]').trigger('click')
      expect(refreshList).toHaveBeenCalled()
    })

    it('applies the chosen sort column, with the direction icon', async () => {
      const applySort = vi.fn()
      ctl.slotProps.sort = { applySort, sortedColumn: '-statusId' }
      const w = await mountList()
      await emitModel(w, 'FlotoDropdownPicker', 'subject')
      expect(applySort).toHaveBeenCalledWith('subject')
      expect(w.find('[name="sort-amount-up"]').exists()).toBe(true)
      await w.find('.sort-button').trigger('click')
      expect(applySort).toHaveBeenLastCalledWith('statusId')
    })

    it('handles a missing sorted column', async () => {
      const applySort = vi.fn()
      ctl.slotProps.sort = { applySort, sortedColumn: null }
      const w = await mountList()
      expect(w.find('[name="sort-amount-down"]').exists()).toBe(true)
      await w.find('.sort-button').trigger('click')
      expect(applySort).toHaveBeenCalledWith('')
    })

    it('feeds status ids and form-rule lock to each row', async () => {
      formRulesContext.allAvailableFormRules = [{ id: 1 }]
      const w = await mountList()
      const row = w.findComponent({ name: 'TableRow' })
      expect(row.props()).toMatchObject({
        disabled: true,
        closedStatusId: 10,
        resolvedStatusId: 9,
        moduleName: 'request',
      })
    })

    it('leaves rows editable and ids null when no status or rules are loaded', async () => {
      ctl.route.params = { ticketType: 'problem' }
      const w = await mountList()
      const row = w.findComponent({ name: 'TableRow' })
      expect(row.props('disabled')).toBe(false)
      expect(row.props('closedStatusId')).toBeNull()
    })

    it('renders the detail view for the previewed item', async () => {
      const w = await mountList()
      const detail = w.findComponent({ name: 'DetailView' })
      expect(detail.props('resourceId')).toBe(7)
      expect(detail.props('onChange')).toBe(ctl.replaceItem)
    })

    it('uses the dashboard module, search title and hides the selector', async () => {
      const w = await mountList({ dashboardModuleName: 'problem', searchTitle: 'My title' })
      expect(layoutOf(w).props()).toMatchObject({
        moduleName: 'problem',
        fetchImmediate: true,
        hideSearchSelector: true,
      })
      expect(w.text()).toContain('My title')
    })

    it('fetches with the default qualifications when provided', async () => {
      const qual = { fixed: 1 }
      const w = await mountList({ defaultQualifications: qual })
      layoutOf(w).props('fetchFn')([{ a: 1 }], 20, 40, 'subject')
      expect(api.searchTicketsApi).toHaveBeenCalledWith('request', qual, 20, 40, 'subject')
      const plain = await mountList()
      layoutOf(plain).props('fetchFn')([{ a: 1 }], 20, 40, 'subject')
      expect(api.searchTicketsApi).toHaveBeenLastCalledWith(
        'request',
        [{ a: 1 }],
        20,
        40,
        'subject'
      )
    })
  })

  describe('lifecycle', () => {
    it('shows the auto refresh countdown and refreshes on the bus event', async () => {
      const w = await mountList()
      expect(w.findComponent({ name: 'CallTimer' }).exists()).toBe(false)
      await w.findComponent({ name: 'AutoRefreshProvider' }).vm.$emit('timer-count-change', 30)
      expect(w.findComponent({ name: 'CallTimer' }).props('startTime')).toBe(30)

      const [event, handler] = ctl.bus.on.mock.calls.find((c) => c[0].includes('list:refresh'))
      expect(event).toBe('app:request:list:refresh')
      handler()
      expect(ctl.layoutRefresh).toHaveBeenCalled()
    })

    it('detaches the bus handler on unmount', async () => {
      const w = await mountList()
      const handler = ctl.bus.on.mock.calls.find((c) => c[0].includes('list:refresh'))[1]
      w.unmount()
      wrappers.pop()
      expect(ctl.bus.off).toHaveBeenCalledWith('app:request:list:refresh', handler)
    })

    it('loads catalog custom rules for requests only', async () => {
      await mountList()
      expect(api.scRules).toHaveBeenCalledWith([])
      api.scRules.mockClear()
      ctl.route.params = { ticketType: 'problem' }
      await mountList()
      expect(api.scRules).not.toHaveBeenCalled()
    })

    it('survives a failing catalog custom rules request', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      api.scRules.mockRejectedValue(new Error('boom'))
      const w = await mountList()
      expect(spy).toHaveBeenCalled()
      await updateFn(w)({ id: 1, serviceCatalogId: 5 })
      expect(api.updateApi).toHaveBeenCalled()
      spy.mockRestore()
    })

    it('selects the saved search named in history state once searches load, then stops watching', async () => {
      window.history.replaceState({ qualification: 'MY_OPEN' }, '')
      ctl.searches = ref([])
      await mountList()
      expect(ctl.selectSearch).not.toHaveBeenCalled()
      const search = { id: 3, systemName: 'my_open' }
      ctl.searches.value = [{ id: 1, systemName: 'other' }, search, { id: 2 }]
      await flushPromises()
      expect(ctl.selectSearch).toHaveBeenCalledWith('request', search)
      ctl.searches.value = [search, { id: 4, systemName: 'my_open' }]
      await flushPromises()
      expect(ctl.selectSearch).toHaveBeenCalledTimes(1)
    })

    it('does not select anything when no saved search matches', async () => {
      window.history.replaceState({ qualification: 'nope' }, '')
      ctl.searches = ref([{ id: 1, systemName: 'other' }])
      await mountList()
      expect(ctl.selectSearch).not.toHaveBeenCalled()
    })

    it('fetches the form, status and preferences for the module', async () => {
      await mountList()
      expect(ctl.fetchForm).toHaveBeenCalledWith('request')
      expect(ctl.fetchStatus).toHaveBeenCalledWith('request')
      expect(ctl.pref.fetch).toHaveBeenCalled()
    })
  })
})

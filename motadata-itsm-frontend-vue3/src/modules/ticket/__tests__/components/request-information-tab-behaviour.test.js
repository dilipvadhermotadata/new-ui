import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { ctl, spies, Stubs } = await vi.hoisted(async () => {
  const { defineComponent, h, ref } = await import('vue')
  const { vi } = await import('vitest')
  const ctl = {
    portal: ref(false),
    categories: ref([]),
    qualified: false,
    flat: [],
    service: {},
    form: { id: 1, fields: [{ id: 'f1' }, { id: 'f2' }] },
    rulesInfo: {},
  }
  const spies = {
    updateApi: vi.fn(),
    portalApi: vi.fn(),
    detailApi: vi.fn(),
    formApi: vi.fn(),
    rulesApi: vi.fn(),
    fetchCats: vi.fn(),
    openForm: vi.fn(),
    closeForm: vi.fn(),
    show: vi.fn(),
    hide: vi.fn(),
    qualify: vi.fn(),
    access: vi.fn((f) => f),
    busOn: vi.fn(),
    busOff: vi.fn(),
  }
  const Stubs = {
    NoteRules: defineComponent({
      name: 'NoteRules',
      props: ['createFn'],
      setup(_, { expose }) {
        expose({ openForm: spies.openForm, closeForm: spies.closeForm })
        return () => h('div', { class: 'note-rules' })
      },
    }),
    Dialog: defineComponent({
      name: 'DialogRulesConfirmModal',
      emits: ['confirm'],
      setup(_, { expose }) {
        expose({
          handleShow: spies.show,
          handleHide: spies.hide,
          checkIsDialogRulesQualifide: (...a) => {
            spies.qualify(...a)
            return ctl.qualified
          },
        })
        return () => h('div', { class: 'dialog-rules' })
      },
    }),
    Consumer: defineComponent({
      name: 'FormConsumer',
      props: ['disabled', 'formFields', 'modelValue'],
      emits: ['submit'],
      setup: () => () => h('div', { class: 'consumer' }),
    }),
    Helper: defineComponent({
      name: 'FormHelperProvider',
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }),
    Rules: defineComponent({
      name: 'FormRulesProvider',
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }),
  }
  return { ctl, spies, Stubs }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: ctl.portal }),
}))
vi.mock('@/state/category', () => ({
  useCategoryComputed: () => ({ getCategoriesByModule: { value: () => ctl.categories.value } }),
}))
vi.mock('@/state/category/categoryStore', () => ({
  useCategoryStore: () => ({ fetch: (...a) => spies.fetchCats(...a) }),
}))
vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: (...a) => spies.portalApi(...a),
  getServiceCatalogDetailApi: (...a) => spies.detailApi(...a),
}))
vi.mock('@/modules/form/form-api', () => ({ getFormApi: (...a) => spies.formApi(...a) }))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...a) => spies.access(...a),
}))
vi.mock('@/modules/custom-rules/custom-rules-api', () => ({
  getServiceCatalogCustomRulesInfoApi: (...a) => spies.rulesApi(...a),
}))
vi.mock('../../ticket-api', () => ({ updateApi: (...a) => spies.updateApi(...a) }))
vi.mock('@/utils/emitter', () => ({
  default: { on: (...a) => spies.busOn(...a), off: (...a) => spies.busOff(...a) },
}))
vi.mock('@data/form-rules', async () => {
  const c = (await import('@/constants')).default
  return { formRulesSupportedModules: [c.SERVICE_CATALOG] }
})
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (a, c, f) => `${a}-${c}-${f}` }),
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({ default: Stubs.NoteRules }))
vi.mock('@/components/dialog-rules/dialog-rules.vue', () => ({ default: Stubs.Dialog }))
vi.mock('@/components/form-consumer.vue', () => ({ default: Stubs.Consumer }))
vi.mock('@/components/form-helper/form-helper-provider.vue', () => ({ default: Stubs.Helper }))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: Stubs.Rules,
}))

import constants from '@/constants'
import Tab from '../../components/request-information-tab.vue'

const wrappers = []
const mountTab = async ({ props = {}, rules = false } = {}) => {
  const w = mount(Tab, {
    props: { resource: { id: 7, serviceCatalogId: 10, f1: 'old', tags: ['a'] }, ...props },
    global: {
      provide: { formRulesContext: { hasServiceCatalogFormRules: rules } },
      stubs: { MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' } },
    },
  })
  wrappers.push(w)
  await flushPromises()
  return w
}
const consumer = (w) => w.findComponent({ name: 'FormConsumer' })

describe('RequestInformationTab behaviour', () => {
  beforeEach(() => {
    ctl.portal.value = false
    ctl.categories.value = []
    ctl.qualified = false
    ctl.service = {
      id: 3,
      name: 'VPN',
      serviceDescription: 'a\nb',
      categoryId: 2,
      amount: 5,
      currencyId: 9,
    }
    ctl.form = {
      id: 1,
      fields: [
        { id: 'f1' },
        { id: 'f2' },
        { id: 's', isSystemField: true },
        { id: 'a', inputType: 'api' },
      ],
    }
    ctl.rulesInfo = { 10: { noteRules: ['f1', 'tags'], dialogRules: ['f2'] } }
    Object.values(spies).forEach((s) => s.mockClear())
    spies.access.mockImplementation((f) => f)
    spies.detailApi.mockImplementation(() => Promise.resolve(ctl.service))
    spies.portalApi.mockImplementation(() => Promise.resolve(ctl.service))
    spies.formApi.mockImplementation(() => Promise.resolve(ctl.form))
    spies.rulesApi.mockImplementation(() => Promise.resolve(ctl.rulesInfo))
    spies.updateApi.mockImplementation(() => Promise.resolve())
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('loading the service', () => {
    it('technician uses the detail endpoint and shows name, cost and description', async () => {
      const w = await mountTab()
      expect(spies.detailApi).toHaveBeenCalledWith(10, { archived: true })
      expect(spies.portalApi).not.toHaveBeenCalled()
      expect(spies.fetchCats).toHaveBeenCalledWith(constants.SERVICE_CATALOG)
      expect(w.text()).toContain('VPN')
      expect(w.text()).toContain('5-9-code')
      expect(w.find('.text-ellipsis [innerHTML], div[title]').html()).toContain('a<br>b')
    })

    it('portal login uses the portal endpoint and hides cost unless the service shows it', async () => {
      ctl.portal.value = true
      const w = await mountTab()
      expect(spies.portalApi).toHaveBeenCalledWith(10, { archived: true, skipValidate: true }, true)
      expect(w.text()).not.toContain('5-9-code')
      expect(spies.formApi.mock.calls[0][3]).toBe(true)
    })

    it('portal shows the cost when showInCustomerPortalAmount is set', async () => {
      ctl.portal.value = true
      ctl.service.showInCustomerPortalAmount = true
      const w = await mountTab()
      expect(w.text()).toContain('5-9-code')
    })

    it('hides the cost for a technician when the amount is zero', async () => {
      ctl.service.amount = 0
      const w = await mountTab()
      expect(w.text()).not.toContain('-code')
    })

    it('shows the category name when found, archived marker, and edit button state', async () => {
      ctl.categories.value = [{ id: 2, name: 'Network' }]
      ctl.service.archived = true
      const w = await mountTab()
      expect(w.text()).toContain('Network')
      expect(w.text()).toContain('(archived)')
    })

    it('uses the provided service catalog form instead of fetching one', async () => {
      const w = await mountTab({ props: { serviceCatalogForm: ctl.form } })
      expect(spies.formApi).not.toHaveBeenCalled()
      expect(consumer(w).exists()).toBe(true)
    })

    it('stores note and dialog rules, and clears note rules when the service has none', async () => {
      const w = await mountTab()
      expect(w.vm.$.setupState.serviceCatalogNoteRequiredFields).toEqual(['f1', 'tags'])
      spies.rulesApi.mockImplementation(() => Promise.resolve({}))
      const w2 = await mountTab()
      expect(w2.vm.$.setupState.serviceCatalogNoteRequiredFields).toEqual([])
    })

    it('skips the rules request when the resource has no service catalog', async () => {
      await mountTab({ props: { resource: { id: 7 } } })
      expect(spies.rulesApi).not.toHaveBeenCalled()
    })

    it('collapse and expand bus events toggle the loader and are removed on unmount', async () => {
      const w = await mountTab()
      const on = Object.fromEntries(spies.busOn.mock.calls.map(([e, f]) => [e, f]))
      on['app:collapse:additional:info']()
      expect(w.vm.$.setupState.loading).toBe(true)
      on['app:expand:additional:info']()
      expect(w.vm.$.setupState.loading).toBe(false)
      w.unmount()
      wrappers.pop()
      expect(spies.busOff).toHaveBeenCalledWith(
        'app:collapse:additional:info',
        expect.any(Function)
      )
      expect(spies.busOff).toHaveBeenCalledWith('app:expand:additional:info', expect.any(Function))
    })
  })

  describe('form fields', () => {
    it('technician sees all non-system, non-api fields', async () => {
      const w = await mountTab()
      expect(
        consumer(w)
          .props('formFields')
          .map((f) => f.id)
      ).toEqual(['f1', 'f2'])
    })

    it('portal approval keeps only portal fields, without requester access filtering', async () => {
      ctl.portal.value = true
      ctl.form.fields = [{ id: 'p', useOnPortal: true }, { id: 'q' }]
      const w = await mountTab({ props: { isApproval: true } })
      expect(
        consumer(w)
          .props('formFields')
          .map((f) => f.id)
      ).toEqual(['p'])
      expect(spies.access).not.toHaveBeenCalled()
    })

    it('portal requester fields go through the requester access filter', async () => {
      ctl.portal.value = true
      ctl.form.fields = [{ id: 'p', useOnPortal: true }, { id: 'q' }]
      spies.access.mockImplementation(() => [{ id: 'only' }])
      const w = await mountTab()
      expect(spies.access).toHaveBeenCalledWith([{ id: 'p', useOnPortal: true }], { id: 1 })
      expect(consumer(w).props('formFields')).toEqual([{ id: 'only' }])
    })

    it('renders no consumer when the form has no fields', async () => {
      ctl.form.fields = []
      const w = await mountTab()
      expect(consumer(w).exists()).toBe(false)
    })
  })

  describe('disabled and external-edit states', () => {
    it('form rules active: consumer is disabled and the external edit button emits', async () => {
      const w = await mountTab({ rules: true })
      expect(consumer(w).props('disabled')).toBe(true)
      w.vm.handleEditCustomField()
      expect(w.emitted('edit-request-info-tab')).toHaveLength(1)
      expect(w.find('.bg-neutral-lightest').exists()).toBe(true)
    })

    it('props.disabled disables the form and blocks the external edit', async () => {
      const w = await mountTab({ props: { disabled: true }, rules: true })
      expect(consumer(w).props('disabled')).toBe(true)
      expect(w.find('.bg-neutral-lightest').exists()).toBe(false)
    })

    it('archived service disables the form and blocks the external edit', async () => {
      ctl.service.archived = true
      const w = await mountTab({ rules: true })
      expect(consumer(w).props('disabled')).toBe(true)
      w.vm.handleEditCustomField()
      expect(w.emitted('edit-request-info-tab')).toBeUndefined()
    })

    it('editable without rules', async () => {
      const w = await mountTab()
      expect(consumer(w).props('disabled')).toBe(false)
    })
  })

  describe('submitting', () => {
    const submit = (w, data) => consumer(w).vm.$emit('submit', data)

    it('updates the request with only the form fields and refreshes', async () => {
      const w = await mountTab()
      submit(w, { f2: 'x', stranger: 1 })
      await flushPromises()
      expect(spies.updateApi).toHaveBeenCalledWith('request', { id: 7, f2: 'x' }, false)
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(w.vm.$.setupState.processing).toBe(false)
    })

    it('passes the portal flag to the update call', async () => {
      ctl.portal.value = true
      ctl.form.fields = [{ id: 'f2', useOnPortal: true }]
      const w = await mountTab()
      submit(w, { f2: 'x' })
      await flushPromises()
      expect(spies.updateApi.mock.calls[0][2]).toBe(true)
    })

    it('resets the processing flag when the update fails', async () => {
      spies.updateApi.mockImplementation(() => Promise.reject(new Error('boom')))
      const w = await mountTab()
      const p = w.vm.$.setupState.handleFormSubmitted({ f2: 'x' })
      await expect(p).rejects.toThrow('boom')
      expect(w.vm.$.setupState.processing).toBe(false)
      expect(w.emitted('refresh')).toBeUndefined()
    })

    it.each([
      ['scalar changed', { f1: 'new' }, true],
      ['scalar unchanged', { f1: 'old' }, false],
      ['array changed', { tags: ['a', 'b'] }, true],
      ['array unchanged', { tags: ['a'] }, false],
    ])('note-required field, %s -> note drawer %s', async (_, update, opens) => {
      const w = await mountTab()
      submit(w, update)
      await flushPromises()
      expect(spies.openForm).toHaveBeenCalledTimes(opens ? 1 : 0)
      expect(spies.updateApi).toHaveBeenCalledTimes(opens ? 0 : 1)
    })

    it('ignores note rules for fields that are not in the update', async () => {
      const w = await mountTab()
      submit(w, { f2: 'z' })
      await flushPromises()
      expect(spies.openForm).not.toHaveBeenCalled()
      expect(spies.updateApi).toHaveBeenCalled()
    })

    it('saves the note together with the pending changes, closes the drawer and refreshes', async () => {
      const w = await mountTab()
      submit(w, { f1: 'new', f2: 'x' })
      await flushPromises()
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
      expect(spies.updateApi).toHaveBeenCalledWith(
        'request',
        { id: 7, note: 'why', f1: 'new', f2: 'x' },
        false
      )
      expect(spies.closeForm).toHaveBeenCalled()
      expect(w.emitted('refresh')).toBeTruthy()
    })

    it('qualified dialog rule shows the dialog and holds the update', async () => {
      ctl.qualified = true
      const w = await mountTab()
      submit(w, { f2: 'x' })
      await flushPromises()
      expect(spies.qualify).toHaveBeenCalledWith(
        { f2: 'x' },
        ['f2'],
        undefined,
        expect.objectContaining({ id: 7 })
      )
      expect(spies.show).toHaveBeenCalled()
      expect(spies.updateApi).not.toHaveBeenCalled()
    })

    it('confirming the dialog saves the pending changes and hides it', async () => {
      ctl.qualified = true
      const w = await mountTab()
      submit(w, { f2: 'x' })
      await flushPromises()
      w.findComponent({ name: 'DialogRulesConfirmModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(spies.updateApi).toHaveBeenCalledWith('request', { id: 7, f2: 'x' }, false)
      expect(spies.hide).toHaveBeenCalled()
    })

    it('a qualified dialog is skipped when the update is forced', async () => {
      ctl.qualified = true
      const w = await mountTab()
      await w.vm.$.setupState.handleFormSubmitted({ f2: 'x' }, true)
      expect(spies.show).not.toHaveBeenCalled()
      expect(spies.updateApi).toHaveBeenCalled()
    })

    it('ignoreDialog hides the dialog and proceeds with the update', async () => {
      ctl.qualified = true
      const w = await mountTab()
      await w.vm.$.setupState.handleFormSubmitted({ f2: 'x' }, false, true)
      expect(spies.hide).toHaveBeenCalled()
      expect(spies.show).not.toHaveBeenCalled()
      expect(spies.updateApi).toHaveBeenCalled()
    })
  })
})

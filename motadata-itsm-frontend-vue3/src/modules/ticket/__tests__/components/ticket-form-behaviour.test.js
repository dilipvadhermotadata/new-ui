import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { ctl, spies, FormConsumerStub, LinkDrawerStub } = await vi.hoisted(async () => {
  const { defineComponent, h, ref } = await import('vue')
  const { vi } = await import('vitest')
  const ctl = {
    loading: ref(false),
    prefs: ref({}),
    modules: ref(['asset', 'cmdb']),
    rules: {},
    requestFields: null,
    initReject: false,
    consumer: null,
  }
  const spies = {
    requestFields: vi.fn(),
    changeFields: vi.fn(() => []),
    problemFields: vi.fn(() => []),
    otherFields: vi.fn(() => []),
    error: vi.fn(),
    init: vi.fn(),
    consumerSubmit: vi.fn(),
  }
  const FormConsumerStub = defineComponent({
    name: 'FormConsumer',
    props: [
      'formFields',
      'moduleName',
      'modelValue',
      'withSubmit',
      'applyFormRules',
      'searchQuery',
    ],
    emits: [
      'submit',
      'change',
      'form-consumer-mounted',
      'templateSelected',
      'subject-blur',
      'description-blur',
      'startDate-update',
      'endDate-update',
      'reset-form',
      'requester-details',
      'field-blur-with-data',
    ],
    setup(_, { slots, emit, expose }) {
      expose({ submit: spies.consumerSubmit })
      return () =>
        h('div', { class: 'consumer' }, [
          slots['additional-fields']?.({ fieldRulesState: ctl.rules }),
          h('button', { class: 'mount', onClick: () => emit('form-consumer-mounted') }),
        ])
    },
  })
  const LinkDrawerStub = defineComponent({
    name: 'LinkAssetDrawer',
    props: ['moduleName', 'defaultSelectedAssets', 'isDisabled'],
    emits: ['change'],
    setup: () => () => h('div', { class: 'link-drawer' }),
  })
  return { ctl, spies, FormConsumerStub, LinkDrawerStub }
})

vi.mock('@ui', () => ({ errorNotification: (...a) => spies.error(...a) }))
vi.mock('@/components/form-consumer.vue', () => ({ default: FormConsumerStub }))
vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div class="helper"><slot /></div>' },
}))
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({ default: LinkDrawerStub }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.field}` : k), tc: (k) => k }),
}))
vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({
    requestLoading: { loading: ctl.loading },
    requestForm: { value: { fields: [] } },
    changeForm: { value: {} },
    releaseForm: { value: {} },
    problemForm: { value: {} },
    taskForm: { value: {} },
    requestFields: ctl.requestFields === 'none' ? undefined : (...a) => spies.requestFields(...a),
    changeFields: (...a) => spies.changeFields(...a),
    releaseFields: (...a) => spies.changeFields(...a),
    problemFields: (...a) => spies.problemFields(...a),
    taskFields: (...a) => spies.otherFields(...a),
  }),
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.modules }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences: ctl.prefs }),
}))
vi.mock('@data/form-rules', () => ({ formRulesSupportedModules: ['request'] }))
vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => (m) => {
    spies.init(m)
    return ctl.initReject ? Promise.reject(new Error('x')) : Promise.resolve()
  },
}))

import TicketForm from '../../components/ticket-form.vue'

const wrappers = []
const mountForm = (props = {}) => {
  const w = mount(TicketForm, {
    props: { moduleName: 'request', withSubmit: true, ...props },
    global: { stubs: { FlotoContentLoader: { template: '<i class="loader" />' } } },
  })
  wrappers.push(w)
  return w
}
const consumer = (w) => w.findComponent({ name: 'FormConsumer' })
const excluded = () => spies.requestFields.mock.calls.at(-1)[0].exclude

describe('TicketForm behaviour', () => {
  beforeEach(() => {
    ctl.loading.value = false
    ctl.prefs.value = {}
    ctl.modules.value = ['asset', 'cmdb']
    ctl.rules = {}
    ctl.requestFields = null
    ctl.initReject = false
    Object.values(spies).forEach((s) => s.mockClear())
    spies.requestFields.mockImplementation(() => [])
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('request field selection', () => {
    it('excludes nothing when every optional section is used', async () => {
      mountForm()
      await flushPromises()
      expect(excluded()).toEqual([])
    })

    it.each([
      ['useTemplate', 'template'],
      ['useCcEmail', 'ccemail'],
      ['useRequester', 'requester'],
      ['useApiField', 'api'],
      ['useTransitionModel', 'transition_model'],
    ])('excludes %s when switched off', async (prop, field) => {
      mountForm({ [prop]: false })
      await flushPromises()
      expect(excluded()).toContain(field)
    })

    it('adds priority to the exclusions only when the priority matrix is on and considered', async () => {
      ctl.prefs.value = { EnablePriorityMatrix: { value: true } }
      mountForm()
      await flushPromises()
      expect(excluded()).toEqual(['priority'])
      mountForm({ considerPriorityMatrix: false })
      await flushPromises()
      expect(excluded()).toEqual([])
    })

    it('does not exclude priority when the matrix preference is falsy', async () => {
      ctl.prefs.value = { EnablePriorityMatrix: { value: false } }
      mountForm()
      await flushPromises()
      expect(excluded()).toEqual([])
    })

    it('disables the requester field when cc email is not used', async () => {
      spies.requestFields.mockImplementation(() => [
        { paramName: 'subject' },
        { paramName: 'requester', attributes: { a: 1 } },
        { paramName: 'x' },
      ])
      const w = mountForm({ useCcEmail: false })
      await flushPromises()
      const fields = consumer(w).props('formFields')
      expect(fields[1]).toEqual({ paramName: 'requester', attributes: { a: 1, disabled: true } })
      expect(fields).toHaveLength(3)
    })

    it('adds a disabled attribute when the requester field has no attributes', async () => {
      spies.requestFields.mockImplementation(() => [{ paramName: 'requester' }])
      const w = mountForm({ useCcEmail: false })
      await flushPromises()
      expect(consumer(w).props('formFields')[0].attributes).toEqual({ disabled: true })
    })

    it('leaves fields alone when there is no requester field', async () => {
      spies.requestFields.mockImplementation(() => [{ paramName: 'subject' }])
      const w = mountForm({ useCcEmail: false })
      await flushPromises()
      expect(consumer(w).props('formFields')).toEqual([{ paramName: 'subject' }])
    })

    it('falls back to subject and description when requestFields is unavailable', async () => {
      ctl.requestFields = 'none'
      const w = mountForm()
      await flushPromises()
      expect(
        consumer(w)
          .props('formFields')
          .map((f) => f.paramName)
      ).toEqual(['subject', 'description'])
    })
  })

  describe('other modules', () => {
    it.each(['change', 'release'])('%s requests all stages and respects exclusions', async (m) => {
      mountForm({
        moduleName: m,
        useTemplate: false,
        useRequester: false,
        useTransitionModel: false,
      })
      await flushPromises()
      expect(spies.changeFields).toHaveBeenCalledWith({
        exclude: ['template', 'requesterid', 'transition_model'],
        stages: ['all'],
      })
    })

    it('problem excludes requester, template and transition model when unused', async () => {
      mountForm({
        moduleName: 'problem',
        useTemplate: false,
        useRequester: false,
        useTransitionModel: false,
      })
      await flushPromises()
      expect(spies.problemFields).toHaveBeenCalledWith({
        exclude: ['requesterid', 'template', 'transition_model'],
      })
    })

    it('problem with everything used excludes nothing', async () => {
      mountForm({ moduleName: 'problem' })
      await flushPromises()
      expect(spies.problemFields).toHaveBeenCalledWith({ exclude: [] })
    })

    it('change with everything used excludes nothing', async () => {
      mountForm({ moduleName: 'change' })
      await flushPromises()
      expect(spies.changeFields).toHaveBeenCalledWith({ exclude: [], stages: ['all'] })
    })

    it('any other module only filters template and transition model', async () => {
      mountForm({ moduleName: 'task', useTemplate: false, useTransitionModel: false })
      await flushPromises()
      expect(spies.otherFields).toHaveBeenCalledWith({ exclude: ['template', 'transition_model'] })
    })

    it('other module with all used excludes nothing', async () => {
      mountForm({ moduleName: 'task' })
      await flushPromises()
      expect(spies.otherFields).toHaveBeenCalledWith({ exclude: [] })
    })

    it('form rules apply only to supported modules', async () => {
      const req = mountForm()
      const task = mountForm({ moduleName: 'task' })
      await flushPromises()
      expect(consumer(req).props('applyFormRules')).toBe(true)
      expect(consumer(task).props('applyFormRules')).toBe(false)
    })
  })

  describe('field list', () => {
    it('merges additional fields sorted by order and counts leaf fields', async () => {
      spies.requestFields.mockImplementation(() => [
        { paramName: 'a', order: 3 },
        { paramName: 'b', order: 1 },
      ])
      const w = mountForm({ additionalCustomFormFields: [{ paramName: 'c', order: 2 }] })
      await flushPromises()
      expect(
        consumer(w)
          .props('formFields')
          .map((f) => f.paramName)
      ).toEqual(['b', 'c', 'a'])
      expect(w.vm.totalFieldCount).toBe(3)
    })

    it('visibleFieldCount narrows by the search query', async () => {
      spies.requestFields.mockImplementation(() => [
        { paramName: 'a', title: 'Alpha' },
        { paramName: 'b', title: 'Beta' },
      ])
      const w = mountForm({ searchQuery: 'alp' })
      await flushPromises()
      expect(w.vm.totalFieldCount).toBe(2)
      expect(w.vm.visibleFieldCount).toBe(1)
    })
  })

  describe('loading', () => {
    it('hides the consumer and emits data-fetching while the store is loading', async () => {
      ctl.loading.value = true
      const w = mountForm()
      await flushPromises()
      expect(consumer(w).exists()).toBe(false)
      expect(w.find('.loader').exists()).toBe(true)
      ctl.loading.value = false
      await flushPromises()
      expect(w.emitted('data-fetching').map((e) => e[0])).toContain(true)
      expect(consumer(w).exists()).toBe(true)
    })

    it('keeps the skeleton until the form consumer reports mounted, and relays the event', async () => {
      const w = mountForm()
      await flushPromises()
      expect(w.find('.loader').exists()).toBe(true)
      await w.find('.mount').trigger('click')
      expect(w.find('.loader').exists()).toBe(false)
      expect(w.emitted('form-consumer-mounted')).toHaveLength(1)
    })

    it('initialises the module stores on mount and survives a failure', async () => {
      const errors = []
      ctl.initReject = true
      const w = mount(TicketForm, {
        props: { moduleName: 'request', withSubmit: true },
        global: { config: { errorHandler: (e) => errors.push(e) } },
      })
      wrappers.push(w)
      await flushPromises()
      expect(spies.init).toHaveBeenCalledWith('request')
      expect(errors).toEqual([])
      expect(consumer(w).exists()).toBe(true)
    })
  })

  it('relays child events and submit() delegates to the consumer', async () => {
    const w = mountForm()
    await flushPromises()
    const c = consumer(w)
    c.vm.$emit('templateSelected', 1)
    c.vm.$emit('subject-blur', 2)
    c.vm.$emit('change', { a: 1 })
    c.vm.$emit('requester-details', { id: 5 })
    expect(w.emitted('templateSelected')[0]).toEqual([1])
    expect(w.emitted('subject-blur')[0]).toEqual([2])
    expect(w.emitted('change')[0]).toEqual([{ a: 1 }])
    expect(w.emitted('requester-details')[0]).toEqual([{ id: 5 }])
    w.vm.submit()
    expect(spies.consumerSubmit).toHaveBeenCalled()
  })

  describe('link asset / CI', () => {
    const drawers = (w) => w.findAllComponents({ name: 'LinkAssetDrawer' })

    it('renders drawers for licensed modules only', async () => {
      const w = mountForm()
      await flushPromises()
      expect(drawers(w).map((d) => d.props('moduleName'))).toEqual(['asset', 'cmdb'])
      ctl.modules.value = []
      const w2 = mountForm()
      await flushPromises()
      expect(drawers(w2)).toHaveLength(0)
    })

    it('skips drawers when linking is switched off', async () => {
      const w = mountForm({ useLinkAsset: false, useLinkCi: false })
      await flushPromises()
      expect(drawers(w)).toHaveLength(0)
    })

    it('hides and disables each drawer from field rules', async () => {
      ctl.rules = { linkAssetIds: { hide: true }, linkCiIds: { disable: true } }
      const w = mountForm()
      await flushPromises()
      const found = drawers(w)
      expect(found).toHaveLength(1)
      expect(found[0].props('moduleName')).toBe('cmdb')
      expect(found[0].props('isDisabled')).toBe(true)
    })

    it('without submit button, selection changes emit change with the linked ids', async () => {
      const w = mountForm({ withSubmit: false, value: { subject: 's' } })
      await flushPromises()
      drawers(w)[0].vm.$emit('change', [{ id: 1, model: 'asset' }])
      drawers(w)[1].vm.$emit('change', [{ id: 2, model: 'ci' }])
      expect(w.emitted('change')[0]).toEqual([{ subject: 's', linkAssetIds: ['1:asset'] }])
      expect(w.emitted('change')[1]).toEqual([{ subject: 's', linkCiIds: ['2:ci'] }])
    })

    it('with submit button, selection changes are held back until submit', async () => {
      const w = mountForm()
      await flushPromises()
      drawers(w)[0].vm.$emit('change', [{ id: 1, model: 'asset' }])
      drawers(w)[1].vm.$emit('change', [{ id: 2, model: 'ci' }])
      expect(w.emitted('change')).toBeUndefined()
      consumer(w).vm.$emit('submit', { subject: 's' }, {})
      expect(w.emitted('submit')[0]).toEqual([
        { subject: 's', linkAssetIds: ['1:asset'], linkCiIds: ['2:ci'] },
      ])
    })

    it('seeds the selection from defaults and follows later changes', async () => {
      const w = mountForm({ defaultSelectedAssets: [{ id: 9, model: 'asset' }] })
      await flushPromises()
      expect(drawers(w)[0].props('defaultSelectedAssets')).toEqual([{ id: 9, model: 'asset' }])
      await w.setProps({
        defaultSelectedAssets: [{ id: 10, model: 'asset' }],
        defaultSelectedCi: [{ id: 3, model: 'ci' }],
      })
      expect(drawers(w)[0].props('defaultSelectedAssets')).toEqual([{ id: 10, model: 'asset' }])
      expect(drawers(w)[1].props('defaultSelectedAssets')).toEqual([{ id: 3, model: 'ci' }])
    })

    it('blocks submit with a notification when mandatory assets are missing', async () => {
      const w = mountForm()
      await flushPromises()
      consumer(w).vm.$emit('submit', {}, { linkAssetIds: { mandatory: true } })
      expect(w.emitted('submit')).toBeUndefined()
      expect(spies.error).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'veevalidaion_messages.required:link_assets' })
      )
    })

    it('blocks submit when mandatory CIs are missing, passes once chosen', async () => {
      const w = mountForm()
      await flushPromises()
      consumer(w).vm.$emit('submit', {}, { linkCiIds: { mandatory: true } })
      expect(spies.error).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'veevalidaion_messages.required:link_cis' })
      )
      drawers(w)[1].vm.$emit('change', [{ id: 2, model: 'ci' }])
      consumer(w).vm.$emit('submit', {}, { linkCiIds: { mandatory: true } })
      expect(w.emitted('submit')).toHaveLength(1)
    })

    it('ignores mandatory rules when the module is unlicensed or linking is off', async () => {
      ctl.modules.value = []
      const w = mountForm()
      await flushPromises()
      consumer(w).vm.$emit(
        'submit',
        {},
        { linkAssetIds: { mandatory: true }, linkCiIds: { mandatory: true } }
      )
      expect(spies.error).not.toHaveBeenCalled()
      expect(w.emitted('submit')).toHaveLength(1)
    })
  })
})

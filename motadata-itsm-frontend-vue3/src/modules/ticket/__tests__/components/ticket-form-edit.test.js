import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockSubmitFn = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 1 }))
const mockExecuteFormRules = vi.hoisted(() => vi.fn())
const mockGetChangedProperties = vi.hoisted(() => vi.fn((a, b) => b))
const mockScriptEvaluator = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ user: { id: 1 }, loggedIn: true, isPortalLogin: false }),
}))
vi.mock('@/state/status', () => ({
  useStatusComputed: () => ({
    changeFindStatusFromId: { value: vi.fn(() => ({ stage: 'planning' })) },
    releaseFindStatusFromId: { value: vi.fn(() => ({ stage: 'build' })) },
    requestFindStatusFromId: { value: vi.fn(() => ({ stage: 'open' })) },
  }),
}))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    changeFields: vi.fn(() => [{ name: 'cf1' }]),
    releaseFields: vi.fn(() => [{ name: 'rlf1' }]),
    requestFields: vi.fn(() => [{ name: 'rf1' }]),
  }),
}))
vi.mock('@/utils/script-evaluator', () => ({ default: mockScriptEvaluator }))
vi.mock('@/data/form-rules', () => ({
  executionTypeMap: { create: 'create', edit: 'edit', create_and_edit: 'create_and_edit' },
  userTypeMap: {
    all: 'all',
    technician: 'technician',
    requester: 'requester',
    logged_in_user: 'logged_in_user',
  },
  eventTypeMap: { submit: 'submit', load: 'load' },
}))
vi.mock('@/utils/object-difference', () => ({ getChangedProperties: mockGetChangedProperties }))
vi.mock('@/data/qualification-execution', () => ({
  fieldValueParamName: ['someParam'],
  ReferencedSystemFieldValue: vi.fn(() => 'refValue'),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))
vi.mock('@data/resolve-requester-set-value', () => ({
  applyRequesterSetValueOverride: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: true },
  }),
}))
vi.mock('@/modules/ticket/components/ticket-form.vue', () => ({
  default: { name: 'TicketForm', template: '<div />' },
}))
vi.mock('@/modules/support-portal/components/support-portal-ticket-form.vue', () => ({
  default: { name: 'SupportPortalTicketForm', template: '<div />' },
}))

import TicketFormEdit from '../../components/ticket-form-edit.vue'

describe('ticket-form-edit.vue', () => {
  const defaultProps = {
    open: false,
    submitFn: mockSubmitFn,
    resource: { id: 1, name: 'REQ-1', subject: 'Test' },
  }

  const mount = (props = {}, providers = {}) =>
    shallowMount(TicketFormEdit, {
      props: { ...defaultProps, ...props },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => false,
            executeFormRules: mockExecuteFormRules,
            updatedResource: {},
            fieldRulesState: {},
            hasServiceCatalogFormRules: false,
            serviceCatalogFormFields: [],
            handleRemoveExecutedScript: vi.fn(),
            ...((providers && providers.formRulesContext) || {}),
          },
          formScriptContext: { form: null, ...((providers && providers.formScriptContext) || {}) },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockSubmitFn.mockResolvedValue({ id: 1 })
  })

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes formData from resource prop', () => {
    const wrapper = mount()
    expect(wrapper.vm.formData.id).toBe(1)
    expect(wrapper.vm.formData.subject).toBe('Test')
  })

  it('calls submitFn on handleSubmit when form rules not qualified', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockSubmitFn).toHaveBeenCalled()
  })

  it('handleChange updates formData', () => {
    const wrapper = mount()
    wrapper.vm.handleChange({ subject: 'updated' })
    expect(wrapper.vm.formData.subject).toBe('updated')
  })

  it('handleChange merges into existing formData', () => {
    const wrapper = mount()
    wrapper.vm.formData = { id: 1, subject: 'A' }
    wrapper.vm.handleChange({ priorityId: 5 })
    expect(wrapper.vm.formData.priorityId).toBe(5)
    expect(wrapper.vm.formData.id).toBe(1)
  })

  it('handleSubmit with form rule qualified executes rules', async () => {
    const wrapper = mount(
      {},
      {
        formRulesContext: {
          isFormRuleQualified: () => true,
          executeFormRules: mockExecuteFormRules,
          updatedResource: { subject: 'updated' },
          fieldRulesState: {},
          hasServiceCatalogFormRules: false,
          serviceCatalogFormFields: [],
          handleRemoveExecutedScript: vi.fn(),
        },
      }
    )
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockExecuteFormRules).toHaveBeenCalled()
    expect(mockSubmitFn).toHaveBeenCalled()
  })

  it('handleSubmit with fieldRulesState applies setValue', async () => {
    const wrapper = mount(
      {},
      {
        formRulesContext: {
          isFormRuleQualified: () => true,
          executeFormRules: mockExecuteFormRules,
          updatedResource: { fieldA: 'fromRules' },
          fieldRulesState: {
            statusId: { setValue: 5 },
            fieldA: { setValue: 'fieldA' },
          },
          hasServiceCatalogFormRules: false,
          serviceCatalogFormFields: [],
          handleRemoveExecutedScript: vi.fn(),
        },
      }
    )
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockSubmitFn).toHaveBeenCalled()
  })

  it('handleSubmit with clearValue clears field', async () => {
    const wrapper = mount(
      {},
      {
        formRulesContext: {
          isFormRuleQualified: () => true,
          executeFormRules: mockExecuteFormRules,
          updatedResource: {},
          fieldRulesState: {
            statusId: { clearValue: null },
          },
          hasServiceCatalogFormRules: false,
          serviceCatalogFormFields: [],
          handleRemoveExecutedScript: vi.fn(),
        },
      }
    )
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockSubmitFn).toHaveBeenCalled()
  })

  it('handleSubmit uses unTouchedResource via getChangedProperties', async () => {
    const wrapper = mount({
      unTouchedResource: { id: 1, name: 'old' },
    })
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockGetChangedProperties).toHaveBeenCalled()
  })

  it('handleSubmit executes custom scripts when present', async () => {
    const wrapper = mount(
      {},
      {
        formRulesContext: {
          isFormRuleQualified: () => true,
          executeFormRules: mockExecuteFormRules,
          updatedResource: {},
          fieldRulesState: {
            executableCustomScripts: ['script1', 'script2'],
          },
          hasServiceCatalogFormRules: false,
          serviceCatalogFormFields: [],
          handleRemoveExecutedScript: vi.fn(),
        },
        formScriptContext: {
          form: {
            canSubmit: () => true,
            getAbortMessage: () => '',
            resetAbort: vi.fn(),
            getExcludedPayloadKeys: () => [],
          },
        },
      }
    )
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(mockScriptEvaluator).toHaveBeenCalled()
  })

  it('handleSubmit aborts when form.canSubmit is false', async () => {
    const wrapper = mount(
      {},
      {
        formRulesContext: {
          isFormRuleQualified: () => true,
          executeFormRules: mockExecuteFormRules,
          updatedResource: {},
          fieldRulesState: { executableCustomScripts: ['script1'] },
          hasServiceCatalogFormRules: false,
          serviceCatalogFormFields: [],
          handleRemoveExecutedScript: vi.fn(),
        },
        formScriptContext: {
          form: {
            canSubmit: () => false,
            getAbortMessage: () => 'failed',
            resetAbort: vi.fn(),
            getExcludedPayloadKeys: () => [],
          },
        },
      }
    )
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('additionalCustomFormFields returns fields for CHANGE module', () => {
    const wrapper = mount({
      moduleName: 'change',
      resource: { id: 1, statusId: 5 },
    })
    const fields = wrapper.vm.additionalCustomFormFields
    expect(Array.isArray(fields)).toBe(true)
  })

  it('additionalCustomFormFields returns serviceCatalogFormFields when hasServiceCatalogFormRules', () => {
    const wrapper = mount(
      {},
      {
        formRulesContext: {
          isFormRuleQualified: () => false,
          executeFormRules: vi.fn(),
          updatedResource: {},
          fieldRulesState: {},
          hasServiceCatalogFormRules: true,
          serviceCatalogFormFields: [{ name: 'sf1' }],
          handleRemoveExecutedScript: vi.fn(),
        },
      }
    )
    expect(wrapper.vm.additionalCustomFormFields).toEqual([{ name: 'sf1' }])
  })

  it('mounts with open=true and showForm becomes true after delay', async () => {
    vi.useFakeTimers()
    const wrapper = mount({ open: true })
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(wrapper.vm.showForm).toBe(true)
    vi.useRealTimers()
  })

  it('formRulesUserTypeFilter returns technician when loggedIn and not portal', () => {
    const wrapper = mount()
    expect(wrapper.vm.formRulesUserTypeFilter).toContain('technician')
  })
})

// Detail page: the same form and submit in the shared searchable popover.
describe('ticket-form-edit.vue — popover mode', () => {
  const formSubmit = vi.fn()
  const stubs = {
    FieldsFormModal: {
      name: 'FieldsFormModal',
      props: [
        'open',
        'title',
        'search',
        'updating',
        'submitDisabled',
        'visibleCount',
        'totalCount',
      ],
      emits: ['update:open', 'update:search', 'submit'],
      template: '<div class="fields-modal"><slot /></div>',
    },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      methods: { submit: formSubmit },
      template: '<form><slot /><slot name="submit" /></form>',
    },
    FlotoDrawerForm: {
      name: 'FlotoDrawerForm',
      emits: ['cancel', 'submit'],
      template: '<div class="drawer"><slot /></div>',
    },
  }
  const mountPopover = (props = {}) =>
    shallowMount(TicketFormEdit, {
      props: {
        open: true,
        popover: true,
        submitFn: mockSubmitFn,
        resource: { id: 1, name: 'REQ-1', subject: 'Test' },
        ...props,
      },
      global: {
        stubs,
        provide: {
          formRulesContext: {
            isFormRuleQualified: () => false,
            executeFormRules: vi.fn(),
            updatedResource: {},
            fieldRulesState: {},
            hasServiceCatalogFormRules: false,
            serviceCatalogFormFields: [],
            handleRemoveExecutedScript: vi.fn(),
          },
          formScriptContext: { form: null },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockSubmitFn.mockResolvedValue({ id: 1 })
  })

  it('renders the popover and no drawer', () => {
    const wrapper = mountPopover()
    const modal = wrapper.findComponent({ name: 'FieldsFormModal' })
    expect(modal.exists()).toBe(true)
    expect(modal.props('title')).toBe('edit_title_with_name')
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(false)
  })

  it('keeps the drawer when popover is off', () => {
    const wrapper = mountPopover({ popover: false })
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FieldsFormModal' }).exists()).toBe(false)
  })

  it('passes the popover search down to the ticket form', async () => {
    vi.useFakeTimers()
    const wrapper = mountPopover()
    vi.advanceTimersByTime(400)
    await nextTick()
    wrapper.findComponent({ name: 'FieldsFormModal' }).vm.$emit('update:search', 'cat')
    await nextTick()
    const form = wrapper.findComponent({ name: 'TicketForm' })
    expect(form.attributes('search-query')).toBe('cat')
    expect(form.vm.$attrs.useRequester).toBe(true)
    vi.useRealTimers()
  })

  it('Update keeps the search and submits the popover form', async () => {
    const wrapper = mountPopover()
    const modal = wrapper.findComponent({ name: 'FieldsFormModal' })
    modal.vm.$emit('update:search', 'cat')
    await nextTick()
    modal.vm.$emit('submit')
    await flushPromises()
    expect(modal.props('search')).toBe('cat')
    expect(formSubmit).toHaveBeenCalledTimes(1)
  })

  it('a valid form submits through the shared handleSubmit', async () => {
    const wrapper = mountPopover()
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(mockSubmitFn).toHaveBeenCalledTimes(1)
  })

  it('closing the popover emits cancel', () => {
    const wrapper = mountPopover()
    wrapper.findComponent({ name: 'FieldsFormModal' }).vm.$emit('update:open', false)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('disables Update while the form is still fetching', () => {
    const wrapper = mountPopover()
    expect(wrapper.findComponent({ name: 'FieldsFormModal' }).props('submitDisabled')).toBe(true)
  })

  it("leaves the list drawer's Release form as it was, without stage fields", () => {
    const wrapper = mountPopover({
      popover: false,
      moduleName: 'release',
      resource: { id: 1, name: 'REL-1', statusId: 5 },
    })
    expect(wrapper.vm.additionalCustomFormFields).toEqual([])
  })

  it('includes the current stage fields for Release, as for Change', () => {
    const wrapper = mountPopover({
      moduleName: 'release',
      resource: { id: 1, name: 'REL-1', statusId: 5 },
    })
    expect(wrapper.vm.additionalCustomFormFields).toEqual([{ name: 'rlf1' }])
  })

  it('replaces the form footer with an empty submit slot', () => {
    const wrapper = mountPopover()
    expect(wrapper.find('form > span').exists()).toBe(true)
  })

  it('cancelling the drawer emits cancel', () => {
    const wrapper = mountPopover({ popover: false })
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  describe('ticket form events', () => {
    const mountWithForm = async () => {
      vi.useFakeTimers()
      const wrapper = mountPopover()
      vi.advanceTimersByTime(400)
      await nextTick()
      vi.useRealTimers()
      return wrapper
    }

    it('merges form changes into the working copy handed back down', async () => {
      const wrapper = await mountWithForm()
      wrapper.findComponent({ name: 'TicketForm' }).vm.$emit('change', { subject: 'New' })
      await nextTick()
      expect(wrapper.findComponent({ name: 'TicketForm' }).vm.$attrs.value).toMatchObject({
        id: 1,
        subject: 'New',
      })
    })

    it('re-enables Update once the form stops fetching', async () => {
      const wrapper = await mountWithForm()
      const modal = wrapper.findComponent({ name: 'FieldsFormModal' })
      wrapper.findComponent({ name: 'TicketForm' }).vm.$emit('data-fetching', true)
      await nextTick()
      expect(modal.props('submitDisabled')).toBe(true)
      wrapper.findComponent({ name: 'TicketForm' }).vm.$emit('data-fetching', false)
      await nextTick()
      expect(modal.props('submitDisabled')).toBe(false)
    })

    it('tracks requester details and the consumer-mounted flag', async () => {
      const wrapper = await mountWithForm()
      const form = wrapper.findComponent({ name: 'TicketForm' })
      form.vm.$emit('requester-details', { id: 9 })
      form.vm.$emit('form-consumer-mounted')
      await nextTick()
      expect(wrapper.vm.requesterDetails).toEqual({ id: 9 })
      expect(wrapper.vm.formConsumerLoaded).toBe(true)
    })
  })
})

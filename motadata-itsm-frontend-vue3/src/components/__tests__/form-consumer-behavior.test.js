import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, h as vh } from 'vue'
import { userTypeMap, eventTypeMap, executionTypeMap } from '@data/form-rules'

const h = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    auth: {
      isPortalLogin: ref(false),
      loggedIn: ref(true),
      user: ref({ id: 1, name: 'Admin' }),
      isRtl: ref(false),
    },
    fieldMapping: { value: { mapping: [] } },
    locationOptions: { value: [] },
    departmentOptions: { value: [] },
    errorNotification: vi.fn(),
  }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => h.auth }))
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: true },
  }),
}))
vi.mock('@/state/field-mapping/helpers', () => ({
  useFieldMappingComputed: () => ({ requestFieldMapping: h.fieldMapping }),
}))
vi.mock('@/state/status/helpers', () => ({ useStatusComputed: () => ({}) }))
vi.mock('@/state/priority/helpers', () => ({ usePriorityComputed: () => ({}) }))
vi.mock('@/state/impact/helpers', () => ({ useImpactComputed: () => ({}) }))
vi.mock('@/state/urgency/helpers', () => ({ useUrgencyComputed: () => ({}) }))
vi.mock('@/state/location', () => ({
  useLocationComputed: () => ({ locationOptions: h.locationOptions }),
}))
vi.mock('@/state/department', () => ({
  useDepartmentComputed: () => ({ departmentOptions: h.departmentOptions }),
}))
vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: h.errorNotification }),
}))
vi.mock('@data/ticket', () => ({ transformTicketForServer: (v) => v }))
vi.mock('@data/qualification-execution', () => ({
  fieldValueParamName: ['$ref'],
  ReferencedSystemFieldValue: vi.fn(() => 'resolved'),
}))
vi.mock('@data/resolve-requester-set-value', () => ({
  applyRequesterSetValueOverride: vi.fn(() => Promise.resolve()),
}))
vi.mock('@modules/ticket/ticket-api', () => ({ getRequestDataFromAPIFieldApi: vi.fn() }))
vi.mock('@modules/users/users-api', () => ({ getGlobalUserApi: vi.fn() }))
vi.mock('@api', () => ({ default: { get: vi.fn() } }))
vi.mock('@utils/emitter', () => ({ default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() } }))
vi.mock('@utils/script-evaluator', () => ({ default: vi.fn(() => Promise.resolve()) }))
vi.mock('@motadata/ui', () => ({ successToast: vi.fn(), errorToast: vi.fn() }))
vi.mock('@/modules/form/components/fields/field.vue', () => ({
  default: {
    name: 'Field',
    props: ['field', 'modelValue', 'searchHidden', 'apiFieldUpdateFn', 'dynamicFieldOptions'],
    render() {
      return vh('div', { class: 'stub-field' }, this.$slots.default?.())
    },
  },
}))

import FormConsumer from '@components/form-consumer.vue'
import Bus from '@utils/emitter'
import api from '@api'
import scriptEvaluator from '@utils/script-evaluator'
import { successToast, errorToast } from '@motadata/ui'
import { getRequestDataFromAPIFieldApi } from '@modules/ticket/ticket-api'
import { getGlobalUserApi } from '@modules/users/users-api'
import { ReferencedSystemFieldValue } from '@data/qualification-execution'
import constants from '@/constants'

const subject = { id: 101, paramName: 'subject', isSystemField: true, type: 'text', guid: 'g101' }
const custom = { id: 501, isSystemField: false, type: 'text', inputType: 'text', guid: 'g501' }
const rich = {
  id: 102,
  paramName: 'description',
  isSystemField: true,
  type: 'richtextarea',
  guid: 'g102',
}
const section = {
  id: 900,
  type: 'section',
  guid: 'g900',
  fields: [{ ...custom, id: 502, guid: 'g502' }],
}
const catalog = { ...custom, id: 601, guid: 'g601' }

const FlotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit', 'reset'],
  render() {
    const slotProps = { submit: () => this.$emit('submit'), reset: () => this.$emit('reset') }
    return vh('form', {}, [this.$slots.default?.(), this.$slots.submit?.(slotProps)])
  },
}

const makeCtx = (over = {}) => ({
  fieldRulesState: {},
  updatedResource: {},
  executeFormRules: vi.fn().mockResolvedValue(undefined),
  isFormRuleQualified: vi.fn(() => false),
  handleRemoveExecutedScript: vi.fn(),
  handleRemoveValueProperyFieldRulesState: vi.fn(),
  ...over,
})

const mountFC = ({
  props = {},
  ctx = makeCtx(),
  form = null,
  flotoForm = null,
  attrs = {},
  slots,
} = {}) => {
  const wrapper = mount(FormConsumer, {
    props: { formFields: [subject], moduleName: 'request', ...props },
    attrs,
    slots,
    attachTo: document.body,
    global: {
      stubs: {
        FlotoForm: FlotoFormStub,
        FlotoContentLoader: {
          render() {
            return vh('div', this.$slots.default?.())
          },
        },
        FlotoNoData: {
          render() {
            return vh('p', 'none')
          },
        },
        MButton: {
          render() {
            return vh('button', this.$slots.default?.())
          },
        },
      },
      provide: {
        formRulesContext: ctx,
        formScriptContext: { form },
        flotoFormContext: { form: flotoForm },
      },
    },
  })
  return { wrapper, ctx }
}

const fieldById = (wrapper, id) =>
  wrapper.findAllComponents({ name: 'Field' }).find((f) => f.props('field').id === id)

const loadCalls = (ctx) =>
  ctx.executeFormRules.mock.calls.filter(([, o]) => o.eventType === eventTypeMap.load)

let wrappers
beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  h.auth.isPortalLogin.value = false
  h.auth.loggedIn.value = true
  h.auth.isRtl.value = false
  h.fieldMapping.value = { mapping: [] }
  h.locationOptions.value = []
  h.departmentOptions.value = []
  wrappers = []
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  vi.useRealTimers()
})
const track = (r) => {
  wrappers.push(r.wrapper)
  return r
}

describe('FormConsumer field event wiring', () => {
  const locations = [
    ['regular field', {}, subject],
    [
      'additional catalog field',
      { additionalCustomFormFields: [catalog], formFields: [subject, catalog] },
      catalog,
    ],
    ['section child', { formFields: [section] }, section.fields[0]],
  ]

  it.each(locations)(
    '%s: update-value and update:model-value write to the form',
    (_n, props, target) => {
      const { wrapper } = track(mountFC({ props }))
      const key = target.isSystemField ? target.paramName : target.id
      fieldById(wrapper, target.id).vm.$emit('update:model-value', 'a')
      expect(wrapper.vm.formValue[key]).toBe('a')
      fieldById(wrapper, target.id).vm.$emit('update-value', 'b')
      expect(wrapper.vm.formValue[key]).toBe('b')
    }
  )

  it.each(locations)(
    '%s: field-blur runs change rules for that field only',
    (_n, props, target) => {
      const { wrapper, ctx } = track(mountFC({ props: { ...props, applyFormRules: true } }))
      const key = target.isSystemField ? target.paramName : target.id
      fieldById(wrapper, target.id).vm.$emit('field-blur')
      const [, opts] = ctx.executeFormRules.mock.calls.at(-1)
      expect(opts.eventType).toBe(eventTypeMap.change)
      expect(opts.triggerFields).toEqual([String(key)])
    }
  )

  it.each(locations)('%s: set-default-value fills the field', (_n, props, target) => {
    const { wrapper } = track(mountFC({ props }))
    fieldById(wrapper, target.id).vm.$emit('set-default-value', 'dflt')
    expect(wrapper.vm.formValue[target.paramName]).toBe('dflt')
  })

  it.each([
    ['richtext falsy becomes empty string', rich, null, ''],
    ['richtext value kept', rich, '<b>x</b>', '<b>x</b>'],
    ['non-richtext falsy is kept as is', subject, null, null],
  ])('%s', (_n, field, emitted, expected) => {
    const { wrapper } = track(mountFC({ props: { formFields: [field] } }))
    fieldById(wrapper, field.id).vm.$emit('update:model-value', emitted)
    expect(wrapper.vm.formValue[field.paramName]).toBe(expected)
  })

  it('re-emits blur and reset events, forwards script removal to the rules context', () => {
    const { wrapper, ctx } = track(mountFC())
    const f = fieldById(wrapper, 101)
    f.vm.$emit('subject-blur', 's')
    f.vm.$emit('description-blur', 'd')
    f.vm.$emit('name-blur', 'n', 2)
    f.vm.$emit('reset-form', 'r')
    f.vm.$emit('remove-executed-script', 'script-1')
    expect(wrapper.emitted('subject-blur')[0]).toEqual(['s'])
    expect(wrapper.emitted('description-blur')[0]).toEqual(['d'])
    expect(wrapper.emitted('name-blur')[0]).toEqual(['n', 2])
    expect(wrapper.emitted('reset-form')[0]).toEqual(['r'])
    expect(ctx.handleRemoveExecutedScript).toHaveBeenCalledWith('script-1')
  })

  it('custom-script set-value runs change rules with the changed keys', () => {
    const { wrapper, ctx } = track(mountFC({ props: { applyFormRules: true } }))
    fieldById(wrapper, 101).vm.$emit('custom-sript-set-value-executed', { subject: 'x', 7: 1 })
    expect(ctx.executeFormRules.mock.calls.at(-1)[1].triggerFields).toEqual(['7', 'subject'])
  })

  it('forwards the catalog and disabled attrs to matching fields', () => {
    const { wrapper } = track(
      mountFC({
        props: { formFields: [custom] },
        attrs: { 'service-catalog-id': 9, text_disabled: true },
      })
    )
    const attrs = fieldById(wrapper, 501).attributes()
    expect(attrs['service-catalog-id']).toBe('9')
    expect(attrs['text_disabled']).toBe('true')
  })
})

describe('FormConsumer rendering', () => {
  it.each([
    ['no-fields slot', { formFields: [], showNoData: true }, 'custom-empty', 'custom-empty'],
    ['default no-data', { formFields: [], showNoData: true }, null, 'none'],
  ])('shows %s when there are no fields', (_n, props, slot, text) => {
    const { wrapper } = track(
      mountFC({ props, slots: slot ? { 'no-fields': `<i>${slot}</i>` } : undefined })
    )
    expect(wrapper.text()).toContain(text)
    expect(wrapper.findAll('.stub-field')).toHaveLength(0)
  })

  it.each([
    ['enabled shows create and cancel', false, true],
    ['disabled hides the actions', true, false],
  ])('submit bar: %s', (_n, disabled, visible) => {
    const { wrapper } = track(mountFC({ props: { disabled } }))
    expect(wrapper.find('#create-btn').exists()).toBe(visible)
    expect(wrapper.text().includes('cancel')).toBe(visible)
  })

  it.each([
    [false, 'text-right'],
    [true, 'text-left'],
  ])('rtl=%s aligns the actions with %s', (rtl, cls) => {
    h.auth.isRtl.value = rtl
    const { wrapper } = track(mountFC())
    expect(wrapper.find(`.${cls}`).exists()).toBe(true)
  })

  it('submitting the form emits the current values', async () => {
    const { wrapper } = track(mountFC({ props: { modelValue: { subject: 'hi' } } }))
    await wrapper.findComponent(FlotoFormStub).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ subject: 'hi' })
  })

  it.each([
    ['withSubmit', true],
    ['without submit', false],
  ])('renders the additional-fields slot (%s)', (_n, withSubmit) => {
    const { wrapper } = track(
      mountFC({ props: { withSubmit }, slots: { 'additional-fields': '<b class="extra">x</b>' } })
    )
    expect(wrapper.find('.extra').exists()).toBe(true)
    expect(wrapper.find('form').exists()).toBe(withSubmit)
  })

  it('hands the form to the script context when the form renders', async () => {
    const form = { setForm: vi.fn() }
    track(mountFC({ form }))
    await flushPromises()
    expect(form.setForm).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['standalone (no submit) uses the floto form', { withSubmit: false }, true],
    ['disabled does not register the form', { withSubmit: false, disabled: true }, false],
  ])('%s', (_n, props, called) => {
    const form = { setForm: vi.fn() }
    track(mountFC({ props, form, flotoForm: 'floto-form' }))
    expect(form.setForm.mock.calls.length > 0).toBe(called)
    if (called) expect(form.setForm).toHaveBeenCalledWith('floto-form')
  })
})

describe('FormConsumer default values', () => {
  it('computes defaults per input type and keeps existing values', () => {
    const fields = [
      {
        id: 1,
        paramName: 'title',
        isSystemField: true,
        type: 'text',
        defaultValue: 'def',
        guid: 'a',
      },
      {
        id: 2,
        type: 'text',
        inputType: 'datetime',
        defaultValue: constants.CURRENT_DATE_VALUE,
        guid: 'b',
      },
      {
        id: 3,
        paramName: 'body',
        isSystemField: true,
        inputType: 'richtextarea',
        defaultValue: '<p>d</p>',
        guid: 'c',
      },
      { id: 4, paramName: 'knownError', isSystemField: true, inputType: 'known_error', guid: 'd' },
      { id: 5, type: 'slider', inputType: 'slider', minValue: 5, guid: 'e' },
      { id: 6, paramName: 'kept', isSystemField: true, type: 'text', defaultValue: 'x', guid: 'f' },
    ]
    const { wrapper } = track(
      mountFC({ props: { formFields: fields, modelValue: { kept: 'mine' } } })
    )
    return nextTick().then(() => {
      const v = wrapper.vm.formValue
      expect(v.title).toBe('def')
      expect(typeof v[2]).toBe('number')
      expect(v.body).toBe('<p>d</p>')
      expect(v.knownError).toBe('false')
      expect(v[5]).toBe(5)
      expect(v.kept).toBe('mine')
      expect(Bus.emit).toHaveBeenCalledWith('app:form:richtextarea:rerender', 'body')
    })
  })

  it('skips defaults when avoidDefaultValue is set, and reloads rules when fields arrive late', async () => {
    const { wrapper, ctx } = track(
      mountFC({
        props: {
          formFields: [],
          avoidDefaultValue: true,
          applyFormRules: true,
          modelValue: { id: 3 },
        },
      })
    )
    await wrapper.setProps({ formFields: [{ ...subject, defaultValue: 'd' }] })
    await nextTick()
    await nextTick()
    expect(wrapper.vm.formValue.subject).toBeUndefined()
    expect(loadCalls(ctx).length).toBeGreaterThan(0)
  })

  it('rebuilds defaults for fields that arrive later', async () => {
    const { wrapper } = track(mountFC({ props: { formFields: [] } }))
    await wrapper.setProps({ formFields: [{ ...subject, defaultValue: 'late' }] })
    await nextTick()
    expect(wrapper.vm.formValue.subject).toBe('late')
  })
})

describe('FormConsumer delayed updates', () => {
  it('applies a rule-driven value after 200ms and clears the rule state', () => {
    const { wrapper, ctx } = track(mountFC())
    fieldById(wrapper, 101).vm.$emit('update:model-value', 'rule', true)
    expect(wrapper.vm.formValue.subject).toBeUndefined()
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.formValue.subject).toBe('rule')
    expect(ctx.handleRemoveValueProperyFieldRulesState).toHaveBeenCalledWith('subject')
    expect(Bus.emit).toHaveBeenCalledWith('app:form:richtextarea:rerender', 'subject')
  })

  it('resolves referenced system values and notifies requester email on blur', () => {
    const requester = {
      id: 103,
      paramName: 'requester',
      isSystemField: true,
      type: 'text',
      guid: 'g',
    }
    const { wrapper } = track(mountFC({ props: { formFields: [requester] } }))
    fieldById(wrapper, 103).vm.$emit('update:model-value', '$ref', true)
    vi.advanceTimersByTime(200)
    expect(ReferencedSystemFieldValue).toHaveBeenCalled()
    expect(wrapper.vm.formValue.requester).toBe('resolved')
    expect(Bus.emit).toHaveBeenCalledWith('app:form:reqeusteremail:blur', 'requester')
  })

  it('ignores field input while disabled with form rules on', () => {
    const { wrapper } = track(mountFC({ props: { disabled: true, applyFormRules: true } }))
    fieldById(wrapper, 101).vm.$emit('update:model-value', 'nope')
    expect(wrapper.vm.formValue.subject).toBeUndefined()
  })

  it('stand-alone mode propagates changes to the parent', () => {
    const { wrapper } = track(mountFC({ props: { withSubmit: false } }))
    fieldById(wrapper, 101).vm.$emit('update:model-value', 'p')
    expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual({ subject: 'p' })
    expect(wrapper.emitted('change').at(-1)[0]).toEqual({ subject: 'p' })
  })
})

describe('FormConsumer requester loading and form-load rules', () => {
  const run = () => vi.advanceTimersByTime(1)

  it('uses the signed-in portal user without calling the API when the requester is them', () => {
    h.auth.isPortalLogin.value = true
    const { wrapper } = track(
      mountFC({ props: { avoidDefaultValue: true, modelValue: { requester: 'Admin' } } })
    )
    run()
    expect(api.get).not.toHaveBeenCalled()
    expect(wrapper.emitted('requester-details')[0][0]).toEqual(h.auth.user.value)
    expect(wrapper.emitted('requesterSelected')[0][0]).toEqual(h.auth.user.value)
  })

  it('looks up another portal requester by email', async () => {
    h.auth.isPortalLogin.value = true
    api.get.mockResolvedValue({ id: 9, name: 'Other' })
    const { wrapper } = track(
      mountFC({ props: { avoidDefaultValue: true, modelValue: { requester: 'o@x.com' } } })
    )
    run()
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/cportal/requester/byemail/o@x.com', { notify: false })
    expect(wrapper.emitted('requester-details')[0][0]).toEqual({ id: 9, name: 'Other' })
  })

  it('loads an existing requester by id including archived users', async () => {
    getGlobalUserApi.mockResolvedValue({ id: 5, name: 'Old' })
    const { wrapper } = track(
      mountFC({ props: { avoidDefaultValue: true, modelValue: { requesterId: 5 } } })
    )
    run()
    await flushPromises()
    expect(getGlobalUserApi).toHaveBeenCalledWith(5, { archived: true })
    expect(wrapper.emitted('requesterSelected')[0][0]).toEqual({ id: 5, name: 'Old' })
  })

  it.each([
    ['anonymous', { loggedIn: false }, [userTypeMap.all, userTypeMap.requester]],
    [
      'portal user',
      { isPortalLogin: true },
      [userTypeMap.all, userTypeMap.requester, userTypeMap.logged_in_user],
    ],
    ['technician', {}, [userTypeMap.all, userTypeMap.technician, userTypeMap.logged_in_user]],
  ])('form-load rules target %s user types', (_n, auth, expected) => {
    if ('loggedIn' in auth) h.auth.loggedIn.value = auth.loggedIn
    if ('isPortalLogin' in auth) h.auth.isPortalLogin.value = auth.isPortalLogin
    const { ctx } = track(
      mountFC({
        props: { avoidDefaultValue: true, applyFormRules: true, modelValue: { subject: 's' } },
      })
    )
    run()
    expect(loadCalls(ctx)[0][1].userTypes).toEqual(expected)
  })

  it.each([
    ['new record', { subject: 's' }, 'create'],
    ['existing record', { id: 4 }, 'edit'],
  ])('form-load rules use the %s execution type', (_n, modelValue, type) => {
    const { ctx } = track(
      mountFC({ props: { avoidDefaultValue: true, applyFormRules: true, modelValue } })
    )
    run()
    const types = loadCalls(ctx)[0][1].executionTypes
    const other = type === 'create' ? 'edit' : 'create'
    expect(types).toContain(executionTypeMap[type])
    expect(types).not.toContain(executionTypeMap[other])
  })

  it.each([
    ['logged-in request with no data', true, 0],
    ['anonymous request with no data', false, 1],
  ])('skips form-load rules for %s -> %i calls', (_n, loggedIn, calls) => {
    h.auth.loggedIn.value = loggedIn
    const { ctx } = track(
      mountFC({ props: { avoidDefaultValue: true, applyFormRules: true, modelValue: {} } })
    )
    run()
    expect(loadCalls(ctx)).toHaveLength(calls)
  })

  it('applies the rule result to the form after load rules finish', async () => {
    const ctx = makeCtx({ updatedResource: { subject: 'from-rule' } })
    const { wrapper } = track(
      mountFC({
        ctx,
        props: { avoidDefaultValue: true, applyFormRules: true, modelValue: { id: 1 } },
      })
    )
    run()
    await flushPromises()
    expect(wrapper.vm.formValue.subject).toBe('from-rule')
  })

  it('re-runs load rules once all mandatory system fields have defaults', () => {
    const prio = {
      id: 7,
      paramName: 'priorityId',
      isSystemField: true,
      type: 'dropdown',
      guid: 'p',
    }
    const { wrapper, ctx } = track(
      mountFC({
        props: {
          formFields: [prio],
          avoidDefaultValue: true,
          applyFormRules: true,
          modelValue: { id: 2 },
        },
      })
    )
    run()
    const before = loadCalls(ctx).length
    fieldById(wrapper, 7).vm.$emit('set-default-value', 3)
    fieldById(wrapper, 7).vm.$emit('set-default-value', 3)
    vi.advanceTimersByTime(100)
    expect(wrapper.vm.formValue.priorityId).toBe(3)
    expect(loadCalls(ctx).length).toBe(before + 2)
  })

  it('selecting a requester with the load flag re-runs load rules', async () => {
    const { wrapper, ctx } = track(
      mountFC({ props: { avoidDefaultValue: true, applyFormRules: true, modelValue: { id: 2 } } })
    )
    run()
    const before = loadCalls(ctx).length
    wrapper.vm.handleRequesterSelected({ id: 8, name: 'R' }, true)
    await nextTick()
    expect(loadCalls(ctx).length).toBeGreaterThan(before)
    expect(wrapper.vm.formValue).toMatchObject({ requesterId: 8, requester: 'R' })
  })
})

describe('FormConsumer requester field mapping', () => {
  const requester = {
    id: 5,
    name: 'Bob',
    locationId: 10,
    departmentId: 20,
    companyId: [4, 5],
    managerId: 'Mgr',
    managerName: 'Mgr',
    fieldValueDetails: { 77: 'note' },
  }
  const mapping = [
    { key: 'locationId', value: 'locationId' },
    { key: 'departmentId', value: 'departmentId' },
    { key: 'companyId', value: 'companyId' },
    { key: '77', value: '501' },
  ]
  const fields = [subject, { ...custom, id: 501 }]
  const mapProps = { formFields: fields, allowFieldMapping: true, applyFormRules: true }

  const select = async (wrapper, data = requester) => {
    fieldById(wrapper, 101).vm.$emit('requesterIdSelected', data)
    await nextTick()
    await nextTick()
  }

  beforeEach(() => {
    h.fieldMapping.value = { mapping }
    h.locationOptions.value = [{ id: 10, archived: false }]
    h.departmentOptions.value = [{ id: 20, archived: true }]
  })

  it('maps requester data into the form, dropping archived hierarchy values', async () => {
    const { wrapper } = track(mountFC({ props: mapProps }))
    await select(wrapper)
    const v = wrapper.vm.formValue
    expect(v).toMatchObject({
      locationId: 10,
      companyId: 4,
      501: 'note',
      requesterId: 5,
      requester: 'Bob',
    })
    expect(v.departmentId).toBeUndefined()
    expect(v.fieldValueDetails).toEqual({ 501: 'note' })
  })

  it('re-runs change rules for the mapped fields when a rule qualifies', async () => {
    const ctx = makeCtx({ isFormRuleQualified: vi.fn(() => true) })
    const { wrapper } = track(mountFC({ ctx, props: mapProps }))
    await select(wrapper)
    vi.advanceTimersByTime(1000)
    const change = ctx.executeFormRules.mock.calls.filter(
      ([, o]) => o.eventType === eventTypeMap.change
    )
    expect(change.at(-1)[1].triggerFields).toEqual(['501', 'locationId', 'companyId'])
  })

  it('does not re-run rules when none qualify', async () => {
    const { wrapper, ctx } = track(mountFC({ props: mapProps }))
    await select(wrapper)
    vi.advanceTimersByTime(1000)
    expect(
      ctx.executeFormRules.mock.calls.some(([, o]) => o.eventType === eventTypeMap.change)
    ).toBe(false)
  })

  it('maps a requester-reference custom field to the manager id', async () => {
    h.fieldMapping.value = { mapping: [{ key: 'managerId', value: '502' }] }
    const ref = { ...custom, id: 502, fieldReferenceType: 'requester', guid: 'g502' }
    const { wrapper } = track(mountFC({ props: { ...mapProps, formFields: [subject, ref] } }))
    await select(wrapper)
    expect(wrapper.vm.formValue[502]).toBe('Mgr')
  })

  it('uses the catalog mapping prop for service catalog forms', async () => {
    h.fieldMapping.value = { mapping: [] }
    const { wrapper } = track(
      mountFC({
        props: {
          ...mapProps,
          moduleName: 'service_catalog',
          serviceCatalogFieldMapping: { mapping: [{ key: 'locationId', value: 'locationId' }] },
        },
      })
    )
    await select(wrapper)
    expect(wrapper.vm.formValue.locationId).toBe(10)
  })

  it.each([
    ['allowFieldMapping off', { allowFieldMapping: false }],
    ['unsupported module', { moduleName: 'change' }],
  ])('does not map anything with %s', async (_n, over) => {
    const { wrapper } = track(mountFC({ props: { ...mapProps, ...over } }))
    await select(wrapper)
    expect(wrapper.vm.formValue.locationId).toBeUndefined()
  })
})

describe('FormConsumer API-driven fields', () => {
  const dyn = { id: 700, type: 'dynamic', inputType: 'dynamic', guid: 'g700' }
  const props = { formFields: [subject, custom, dyn] }

  it('merges API results into the form and shows the success message', async () => {
    getRequestDataFromAPIFieldApi.mockResolvedValue({
      subject: 'X',
      501: 'cv',
      999: 'foreign',
      700: [{ id: 1 }],
      apiSuccess: true,
      apiResponseMessage: 'done',
    })
    const { wrapper } = track(mountFC({ props, attrs: { 'external-data': { extra: 1 } } }))
    await fieldById(wrapper, 101).props('apiFieldUpdateFn')({ id: 501 })
    await nextTick()
    const v = wrapper.vm.formValue
    expect(getRequestDataFromAPIFieldApi.mock.calls[0][0]).toMatchObject({ extra: 1 })
    expect(getRequestDataFromAPIFieldApi.mock.calls[0][1]).toBe(501)
    expect(v).toMatchObject({ subject: 'X', 501: 'cv' })
    expect(v[999]).toBeUndefined()
    expect(fieldById(wrapper, 700).props('dynamicFieldOptions')).toEqual([{ id: 1 }])
    expect(successToast).toHaveBeenCalledWith('done')
  })

  it.each([
    ['server message', { apiSuccess: false, apiResponseMessage: 'bad' }, 'bad'],
    ['default message', { apiSuccess: false }, 'operation_fail'],
  ])('shows an error toast with the %s on failure', async (_n, data, msg) => {
    getRequestDataFromAPIFieldApi.mockResolvedValue(data)
    const { wrapper } = track(mountFC({ props }))
    await fieldById(wrapper, 101).props('apiFieldUpdateFn')({ id: 501 })
    expect(errorToast).toHaveBeenCalledWith(msg)
  })

  it('falls back to a generic error when the request rejects', async () => {
    getRequestDataFromAPIFieldApi.mockRejectedValue(new Error('net'))
    const { wrapper } = track(mountFC({ props }))
    await fieldById(wrapper, 101).props('apiFieldUpdateFn')({ id: 501 })
    expect(errorToast).toHaveBeenCalledWith('operation_fail')
  })
})

describe('FormConsumer submit with form rules', () => {
  const submitWith = async (
    fieldRulesState,
    updatedResource = {},
    { form = null, props = {} } = {}
  ) => {
    const ctx = makeCtx({
      fieldRulesState,
      updatedResource,
      isFormRuleQualified: vi.fn(() => true),
    })
    const { wrapper } = track(mountFC({ ctx, form, props: { applyFormRules: true, ...props } }))
    await wrapper.vm.handleSubmit()
    return { wrapper, ctx, payload: wrapper.emitted('submit')?.[0]?.[0] }
  }

  it('fills a system field from a referenced custom field value', async () => {
    const { payload } = await submitWith({ statusId: { setValue: '12' } }, { 12: 'abc' })
    expect(payload.statusId).toBe('abc')
  })

  it('resolves system-field references through the qualification helper', async () => {
    const { payload } = await submitWith({ subject: { setValue: '$ref' } })
    expect(payload.subject).toBe('resolved')
  })

  it('applies clearValue over the current value', async () => {
    const { payload } = await submitWith({ subject: { clearValue: '' } }, { subject: 'old' })
    expect(payload.subject).toBe('')
  })

  it.each([
    [
      'unions with existing tags',
      { tags: { setValue: ['b'], appendTags: true } },
      { tags: ['a'] },
      ['a', 'b'],
    ],
    ['dedupes', { tags: { setValue: ['a'], appendTags: true } }, { tags: ['a'] }, ['a']],
    ['treats missing tags as empty', { tags: { setValue: ['b'], appendTags: true } }, {}, ['b']],
    ['replaces without appendTags', { tags: { setValue: ['b'] } }, { tags: ['a'] }, ['b']],
  ])('tags: %s', async (_n, state, resource, expected) => {
    const { payload } = await submitWith(state, resource)
    expect(payload.tags).toEqual(expected)
  })

  it('emits plain form values when no submit rule qualifies', async () => {
    const { wrapper } = track(
      mountFC({ props: { applyFormRules: true, modelValue: { subject: 's' } } })
    )
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ subject: 's' })
  })

  describe('custom scripts', () => {
    const makeForm = (over = {}) => ({
      setForm: vi.fn(),
      canSubmit: vi.fn(() => true),
      getAbortMessage: vi.fn(() => 'blocked'),
      resetAbort: vi.fn(),
      getExcludedPayloadKeys: vi.fn(() => ['secret']),
      ...over,
    })
    const state = { executableCustomScripts: ['s1', null, 's2'] }

    it('runs every script, then emits the payload without excluded keys', async () => {
      const form = makeForm()
      const { ctx, payload } = await submitWith(state, { subject: 'a', secret: 'z' }, { form })
      expect(scriptEvaluator).toHaveBeenCalledTimes(2)
      expect(scriptEvaluator.mock.calls[0][0]).toBe('s1')
      expect(ctx.handleRemoveExecutedScript).toHaveBeenCalledWith('s2')
      expect(payload).toEqual({ subject: 'a' })
    })

    it.each([
      ['the abort message', 'blocked', 'blocked'],
      ['a default message', '', 'Failed to submit form'],
    ])('blocks submit and reports %s when a script aborts', async (_n, abort, shown) => {
      const form = makeForm({ canSubmit: vi.fn(() => false), getAbortMessage: vi.fn(() => abort) })
      const { wrapper } = await submitWith(state, {}, { form })
      expect(wrapper.emitted('submit')).toBeUndefined()
      expect(h.errorNotification).toHaveBeenCalledWith({ message: 'Error', description: shown })
      expect(form.resetAbort).toHaveBeenCalled()
    })

    it('does not run scripts on a disabled form', async () => {
      const { payload } = await submitWith(state, { subject: 'a' }, { props: { disabled: true } })
      expect(scriptEvaluator).not.toHaveBeenCalled()
      expect(payload.subject).toBe('a')
    })
  })
})

describe('FormConsumer focus broadcast', () => {
  it('re-broadcasts dropdown events and tracks focus on fields until unmounted', () => {
    const { wrapper } = mountFC({ props: { focusEventBrodcast: true } })
    const handlers = Object.fromEntries(Bus.on.mock.calls)
    handlers['app:single:dropdown:open']('x')
    handlers['app:single:dropdown:close']('y')
    expect(Bus.emit).toHaveBeenCalledWith('app:popover:broadcast:open', 'x')
    expect(Bus.emit).toHaveBeenCalledWith('app:popover:broadcast:close', 'y')

    Bus.emit.mockClear()
    const el = wrapper.find('[data-guid="g101"]').element
    el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(Bus.emit).toHaveBeenCalledWith('app:popover:broadcast:open', 'g101')

    wrapper.unmount()
    Bus.emit.mockClear()
    document.body.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(Bus.emit).not.toHaveBeenCalled()
  })
})

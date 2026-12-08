import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'
import { defaultTaskForWorkflow } from '@data/task'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const { mk, reRender } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const reRender = vi.fn()
  const PROPS = [
    'modelValue',
    'showLabels',
    'availableKeywords',
    'allowedKeyword',
    'moduleName',
    'subModuleName',
    'keywordPlacement',
    'useEmailContent',
    'takeEmails',
    'takeTechnicianGroup',
    'parentId',
    'fieldActionTypeMap',
    'fieldDetailsMap',
    'useCcEmail',
    'useSmsContent',
    'takeSms',
    'actionOptions',
    'isActionInput',
    'action',
    'appActionSupportedData',
    'hiddenColumns',
    'workflowModule',
  ]
  const mk = (name) =>
    defineComponent({
      name,
      props: PROPS,
      emits: ['update:modelValue', 'updateAppDescription', 'updateRelationDescription'],
      setup: () => ({ reRenderRichEditor: reRender }),
      render: () => h('div', { class: `child-${name}` }),
    })
  return { mk, reRender }
})

const CHILDREN = {
  'email-action-input.vue': 'EmailActionInput',
  'sms-action-input.vue': 'SmsActionInput',
  'watcher-action-input.vue': 'WatcherActionInput',
  'plugin-action-input.vue': 'PluginActionInput',
  'add-relation-input.vue': 'AddRelationInput',
  'add-task-action-input.vue': 'AddTaskActionInput',
  'smart-field-action.vue': 'SmartFieldAction',
  'announcement-action-input.vue': 'AnnouncementActionInput',
  'conversation-action-input.vue': 'ConversationActionInput',
  'ticket-work-action-input.vue': 'TicketWorkActionInput',
  'cross-module-actions/cross-module-action-input.vue': 'CrossModuelActionInput',
  'reply-to-requester-action.vue': 'ReplyToRequesterInput',
  'create-ticket-action-input.vue': 'CreateTicketActionInput',
  'app-action-input.vue': 'AppActionInput',
  'create-task-action-input.vue': 'CreateTaskActionInput',
  'note-action-input.vue': 'NoteActionInput',
  'integration-plugin-action-input.vue': 'IntegrationPluginActionInput',
}
vi.mock('../email-action-input.vue', () => ({ __esModule: true, default: mk('EmailActionInput') }))
vi.mock('../sms-action-input.vue', () => ({ __esModule: true, default: mk('SmsActionInput') }))
vi.mock('../watcher-action-input.vue', () => ({
  __esModule: true,
  default: mk('WatcherActionInput'),
}))
vi.mock('../plugin-action-input.vue', () => ({
  __esModule: true,
  default: mk('PluginActionInput'),
}))
vi.mock('../add-relation-input.vue', () => ({ __esModule: true, default: mk('AddRelationInput') }))
vi.mock('../add-task-action-input.vue', () => ({
  __esModule: true,
  default: mk('AddTaskActionInput'),
}))
vi.mock('../smart-field-action.vue', () => ({ __esModule: true, default: mk('SmartFieldAction') }))
vi.mock('../announcement-action-input.vue', () => ({
  __esModule: true,
  default: mk('AnnouncementActionInput'),
}))
vi.mock('../conversation-action-input.vue', () => ({
  __esModule: true,
  default: mk('ConversationActionInput'),
}))
vi.mock('../ticket-work-action-input.vue', () => ({
  __esModule: true,
  default: mk('TicketWorkActionInput'),
}))
vi.mock('../cross-module-actions/cross-module-action-input.vue', () => ({
  __esModule: true,
  default: mk('CrossModuelActionInput'),
}))
vi.mock('../reply-to-requester-action.vue', () => ({
  __esModule: true,
  default: mk('ReplyToRequesterInput'),
}))
vi.mock('../create-ticket-action-input.vue', () => ({
  __esModule: true,
  default: mk('CreateTicketActionInput'),
}))
vi.mock('../app-action-input.vue', () => ({ __esModule: true, default: mk('AppActionInput') }))
vi.mock('../create-task-action-input.vue', () => ({
  __esModule: true,
  default: mk('CreateTaskActionInput'),
}))
vi.mock('../note-action-input.vue', () => ({ __esModule: true, default: mk('NoteActionInput') }))
vi.mock('../integration-plugin-action-input.vue', () => ({
  __esModule: true,
  default: mk('IntegrationPluginActionInput'),
}))
vi.mock(
  '@modules/form/components/field-properties/api-field-details/api-field-details.vue',
  () => ({ __esModule: true, default: mk('APIFieldDetails') })
)
vi.mock('@modules/remote-deployment/components/form-components/remote-deployment-form.vue', () => ({
  __esModule: true,
  default: mk('PackageDeploymentForm'),
}))

const keywordApi = vi.hoisted(() => ({ getServiceCatalogKeywordsApi: vi.fn() }))
vi.mock('@state/keyword/api', () => keywordApi)

import ActionInput from '../action-input.vue'

const FormItem = defineComponent({
  name: 'FlotoFormItem',
  props: ['id', 'modelValue', 'rules', 'label'],
  emits: ['update:modelValue', 'change'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'form-item' }, slots.default?.()),
})
const ValueInput = defineComponent({
  name: 'FlotoValueInput',
  props: [
    'modelValue',
    'inputType',
    'valueType',
    'options',
    'additionalOptions',
    'multiple',
    'moduleName',
    'parentId',
  ],
  emits: ['update:modelValue', 'selected'],
  setup: () => () => h('div', { class: 'value-input' }),
})

let wrappers = []
let errors = []
const opt = (value, type, extra = {}) => ({
  value,
  label: `L-${value}`,
  type,
  inputType: 'text',
  ...extra,
})

const mountInput = (model, options, props = {}) => {
  const wrapper = mount(ActionInput, {
    props: {
      modelValue: model,
      actionOptions: options,
      moduleName: 'request',
      useDescription: false,
      showLabels: false,
      useEmailContent: true,
      useSmsContent: true,
      ...props,
    },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoFormItem: FormItem,
        FlotoValueInput: ValueInput,
        MTooltip: slotStub('MTooltip'),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const lastChange = (w) => w.emitted('change').at(-1)[0]
const picker = (w, i) => w.findAllComponents({ name: 'FlotoDropdownPicker' })[i]
const item = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

beforeEach(() => {
  vi.useFakeTimers()
  errors = []
  reRender.mockClear()
  keywordApi.getServiceCatalogKeywordsApi.mockReset().mockResolvedValue({ keywords: ['k1'] })
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
  expect(errors).toEqual([])
})

describe('action type routing', () => {
  const FULL = [
    ['email', 'EmailActionInput'],
    ['sms', 'SmsActionInput'],
    ['watcher', 'WatcherActionInput'],
    ['plugin', 'PluginActionInput'],
    ['api', 'APIFieldDetails'],
    ['task', 'CreateTaskActionInput'],
    ['addtask', 'AddTaskActionInput'],
    ['reply_to_requester', 'ReplyToRequesterInput'],
    ['announcement', 'AnnouncementActionInput'],
    ['deploye_package', 'PackageDeploymentForm'],
    ['app', 'AppActionInput'],
    ['create_ticket', 'CreateTicketActionInput'],
    ['conversation', 'ConversationActionInput'],
    ['ticket_work', 'TicketWorkActionInput'],
    ['cross_module', 'CrossModuelActionInput'],
    ['note', 'NoteActionInput'],
    ['module_relation', 'AddRelationInput'],
    ['integration_plugin', 'IntegrationPluginActionInput'],
  ]
  it.each(FULL)('%s renders %s in a full-width column', (type, name) => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', type)])
    expect(wrapper.findComponent({ name }).exists()).toBe(true)
    expect(wrapper.find('.value-input').exists()).toBe(false)
    const col = wrapper.findAll('.stub-MCol').find((c) => c.find(`.child-${name}`).exists())
    expect(col.attributes('style')).toContain('flex-basis: 100%')
  })

  it('smart_field renders SmartFieldAction in a normal-width column', () => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', 'smart_field')])
    expect(wrapper.findComponent({ name: 'SmartFieldAction' }).exists()).toBe(true)
  })

  it.each([
    'custom_field',
    'approval',
    'sync_rule',
    'generate_barcode',
    'approval_reminder',
    'relation',
    'priority_matrix',
    'user',
  ])('%s needs no value input', (type) => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', type)])
    expect(wrapper.find('.value-input').exists()).toBe(false)
    expect(wrapper.find('[class^="child-"]').exists()).toBe(false)
  })

  it('a plain field action gets the value input with its metadata', () => {
    const wrapper = mountInput({ action: 'a' }, [
      opt('a', 'setValue', { inputType: 'number', valueType: 'int', options: [1] }),
    ])
    expect(wrapper.findComponent(ValueInput).props()).toMatchObject({
      inputType: 'number',
      valueType: 'int',
      options: [1],
      moduleName: 'request',
    })
  })

  it('full width is also forced for rich text areas', () => {
    const wrapper = mountInput({ action: 'a' }, [
      opt('a', 'setValue', { inputType: 'richtextarea' }),
    ])
    expect(wrapper.find('.value-input').exists()).toBe(true)
    expect(
      wrapper.findAll('.stub-MCol').some((c) => (c.attributes('style') || '').includes('100%'))
    ).toBe(true)
  })

  it('passes sub-module only for asset, and the asset/admin keyword rules to children', () => {
    const asset = mountInput({ action: 'a' }, [opt('a', 'email')], {
      moduleName: 'asset',
      subModuleName: 'laptop',
    })
    expect(asset.findComponent({ name: 'EmailActionInput' }).props('subModuleName')).toBe('laptop')
    const req = mountInput({ action: 'a' }, [opt('a', 'email')], { subModuleName: 'laptop' })
    expect(req.findComponent({ name: 'EmailActionInput' }).props('subModuleName')).toBeUndefined()
    const admin = mountInput({ action: 'a' }, [opt('a', 'email')], { moduleName: 'admin' })
    expect(admin.findComponent({ name: 'EmailActionInput' }).props('allowedKeyword')).toBe(false)
  })

  it('send_an_email enables recipients and group; other email actions do not', () => {
    const on = mountInput({ action: 'send_an_email' }, [opt('send_an_email', 'email')])
    expect(on.findComponent({ name: 'EmailActionInput' }).props()).toMatchObject({
      takeEmails: true,
      takeTechnicianGroup: true,
    })
    const off = mountInput({ action: 'other' }, [opt('other', 'email')])
    expect(off.findComponent({ name: 'EmailActionInput' }).props()).toMatchObject({
      takeEmails: false,
      takeTechnicianGroup: false,
    })
    const sms = mountInput({ action: 'send_a_sms' }, [opt('send_a_sms', 'sms')])
    expect(sms.findComponent({ name: 'SmsActionInput' }).props()).toMatchObject({
      takeSms: true,
      takeTechnicianGroup: true,
    })
  })

  it('service catalog loads keywords for the children', async () => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', 'email')], {
      moduleName: 'service_catalog',
      parentId: 12,
    })
    await flushPromises()
    expect(keywordApi.getServiceCatalogKeywordsApi).toHaveBeenCalledWith(12)
    expect(wrapper.findComponent({ name: 'EmailActionInput' }).props('availableKeywords')).toEqual([
      'k1',
    ])
  })

  it('does not load keywords outside service catalog or without a parent', () => {
    mountInput({ action: 'a' }, [opt('a', 'email')], { moduleName: 'service_catalog' })
    mountInput({ action: 'a' }, [opt('a', 'email')], { parentId: 3 })
    expect(keywordApi.getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })
})

describe('child v-model updates are re-emitted as change', () => {
  const MODELS = [
    ['email', 'EmailActionInput'],
    ['sms', 'SmsActionInput'],
    ['watcher', 'WatcherActionInput'],
    ['plugin', 'PluginActionInput'],
    ['api', 'APIFieldDetails'],
    ['task', 'CreateTaskActionInput'],
    ['addtask', 'AddTaskActionInput'],
    ['smart_field', 'SmartFieldAction'],
    ['announcement', 'AnnouncementActionInput'],
    ['reply_to_requester', 'ReplyToRequesterInput'],
    ['app', 'AppActionInput'],
    ['create_ticket', 'CreateTicketActionInput'],
    ['conversation', 'ConversationActionInput'],
    ['ticket_work', 'TicketWorkActionInput'],
    ['cross_module', 'CrossModuelActionInput'],
    ['note', 'NoteActionInput'],
    ['module_relation', 'AddRelationInput'],
    ['integration_plugin', 'IntegrationPluginActionInput'],
  ]
  it.each(MODELS)('%s -> %s', async (type, name) => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', type)])
    await emitModel(wrapper, name, { action: 'a', fromChild: type })
    expect(lastChange(wrapper)).toMatchObject({ fromChild: type })
  })

  it('package deployment writes into packageDeploymentFormData only', async () => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', 'deploye_package')])
    await emitModel(wrapper, 'PackageDeploymentForm', { configType: 'x' })
    expect(lastChange(wrapper)).toMatchObject({
      action: 'a',
      packageDeploymentFormData: { configType: 'x' },
    })
  })

  it('value input writes formData.value', async () => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', 'setValue')])
    await emitModel(wrapper, 'FlotoValueInput', 42)
    expect(lastChange(wrapper)).toMatchObject({ value: 42 })
  })

  it('remove button emits remove', async () => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', 'setValue')])
    await wrapper.find('.remove-action').trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('actions slot is rendered beside the remove button', () => {
    const wrapper = mount(ActionInput, {
      props: {
        modelValue: { action: 'a' },
        actionOptions: [opt('a', 'setValue')],
        useDescription: false,
        showLabels: true,
        useEmailContent: true,
        useSmsContent: true,
      },
      slots: { actions: '<i class="extra" />' },
    })
    wrappers.push(wrapper)
    expect(wrapper.find('.extra').exists()).toBe(true)
  })
})

describe('changing the action resets the form data', () => {
  const swap = async (wrapper, next, options) => {
    await wrapper.setProps({ modelValue: { action: next }, actionOptions: options })
    await emitModel(wrapper, 'FlotoDropdownPicker', next)
    return lastChange(wrapper)
  }
  const base = [opt('old', 'setValue')]

  it.each([
    ['task', {}, defaultTaskForWorkflow],
    ['addtask', {}, defaultTaskForWorkflow],
    ['api', {}, { requestType: 'get', apiActionCredentialType: 'no_auth' }],
    ['announcement', {}, { durationUnit: 'hours' }],
    [
      'deploye_package',
      {},
      { packageDeploymentFormData: { configType: 'packages', action: 'install' } },
    ],
    ['conversation', {}, { conversationType: 'note' }],
    ['email', {}, { technicianGroups: [], emails: [], ccEmails: [], subject: '', content: '' }],
  ])('%s seeds its defaults', async (type, extra, expected) => {
    const wrapper = mountInput({ action: 'old' }, base)
    const data = await swap(wrapper, 'next', [...base, opt('next', type, extra)])
    expect(data).toMatchObject({ action: 'next', actionType: type, ...expected })
  })

  it.each([
    ['add_solution', 'solution'],
    ['add_diagnosis', 'diagnosis'],
  ])('ticket_work %s maps to conversationType %s', async (value, expected) => {
    const wrapper = mountInput({ action: 'old' }, base)
    const data = await swap(wrapper, value, [...base, opt(value, 'ticket_work')])
    expect(data.conversationType).toBe(expected)
  })

  it('notifyBeforeHours starts at 0 hours and booleans at false', async () => {
    const a = mountInput({ action: 'old', value: { value: 1, timeUnit: 'hours' } }, base)
    expect(
      (await swap(a, 'n', [...base, opt('n', 'setValue', { inputType: 'notifyBeforeHours' })]))
        .value
    ).toEqual({ value: 0, timeUnit: 'hours' })
    const b = mountInput({ action: 'old' }, base)
    expect(
      (await swap(b, 'b', [...base, opt('b', 'setValue', { inputType: 'boolean' })])).value
    ).toBe(false)
  })

  it('carries custom-field flag and value type, and drops old values', async () => {
    const wrapper = mountInput({ action: 'old', value: 'stale' }, base)
    const data = await swap(wrapper, 'cf', [
      ...base,
      opt('cf', 'setValue', { isCustomField: true, valueType: 'string' }),
    ])
    expect(data).toMatchObject({ isCustomField: true, valueType: 'string' })
    expect(data.value).toBeUndefined()
  })

  it('preselects the first field-action type', async () => {
    const wrapper = mountInput({ action: 'old' }, base)
    const data = await swap(wrapper, 'f', [
      ...base,
      opt('f', 'setValue', { fieldActionTypeOptions: [{ key: 'from' }, { key: 'to' }] }),
    ])
    expect(data.setFieldActionType).toBe('from')
  })

  it('re-renders the email editor after switching to an email action', async () => {
    const wrapper = mountInput({ action: 'old' }, base)
    await swap(wrapper, 'mail', [...base, opt('mail', 'email')])
    expect(reRender).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(reRender).toHaveBeenCalledTimes(1)
  })

  it('does not touch the editor for other action types', async () => {
    const wrapper = mountInput({ action: 'old' }, base)
    await swap(wrapper, 'x', [...base, opt('x', 'setValue')])
    vi.runAllTimers()
    expect(reRender).not.toHaveBeenCalled()
  })

  it('writes a description from the label and field-action type when enabled', async () => {
    const wrapper = mountInput({ action: 'old' }, base, { useDescription: true })
    await wrapper.setProps({
      modelValue: { action: 'f' },
      actionOptions: [...base, opt('f', 'setValue', { fieldActionTypeOptions: [{ key: 'from' }] })],
    })
    await emitModel(wrapper, 'FlotoDropdownPicker', 'f')
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toContain('L-f')
    expect(item(wrapper, 'description-input').props('modelValue')).toContain('from')
  })

  it('selecting an action through the picker clears the previous value', async () => {
    const wrapper = mountInput({ action: 'a', value: 'keep?' }, [opt('a', 'setValue')])
    picker(wrapper, 0).vm.$emit('select')
    await wrapper.vm.$nextTick()
    expect(lastChange(wrapper).value).toBeUndefined()
  })
})

describe('field action type', () => {
  const opts = [
    opt('a', 'setValue', {
      fieldActionTypeOptions: [{ key: 'to' }, { key: 'from' }, { key: 'same_as' }],
      fieldDetailsOptions: [{ id: 1, text: 'F1' }],
      associatedFromDetailsOptions: [{ id: 2, text: 'A1' }],
    }),
  ]

  it('shows a second picker only when the action has field-action types', () => {
    expect(
      mountInput({ action: 'a' }, opts).findAllComponents({ name: 'FlotoDropdownPicker' }).length
    ).toBeGreaterThanOrEqual(2)
    expect(
      mountInput({ action: 'a' }, [opt('a', 'setValue')]).findAllComponents({
        name: 'FlotoDropdownPicker',
      })
    ).toHaveLength(1)
  })

  it('disables the type picker when only one choice exists', () => {
    const one = mountInput({ action: 'a' }, [
      opt('a', 'setValue', { fieldActionTypeOptions: [{ key: 'to' }] }),
    ])
    expect(picker(one, 1).attributes('disabled')).toBe('true')
    const many = mountInput({ action: 'a' }, opts)
    expect(picker(many, 1).attributes('disabled')).toBe('false')
  })

  it('changing the type clears the value', async () => {
    const wrapper = mountInput({ action: 'a', value: 'v', setFieldActionType: 'to' }, opts)
    await emitModel(wrapper, 'FlotoDropdownPicker', 'from', { index: 1 })
    expect(lastChange(wrapper)).toMatchObject({ setFieldActionType: 'from' })
    expect(lastChange(wrapper).value).toBeUndefined()
  })

  it('type "to" restores the action value type', async () => {
    const wrapper = mountInput({ action: 'a', setFieldActionType: 'from' }, [
      { ...opts[0], valueType: 'string' },
    ])
    await emitModel(wrapper, 'FlotoDropdownPicker', 'to', { index: 1 })
    expect(lastChange(wrapper)).toMatchObject({ setFieldActionType: 'to', valueType: 'string' })
  })

  it.each([
    ['from', 'F1'],
    ['same_as', 'A1'],
  ])('%s offers its own option list instead of the value input', (type, text) => {
    const wrapper = mountInput({ action: 'a', setFieldActionType: type }, opts)
    expect(wrapper.find('.value-input').exists()).toBe(false)
    expect(picker(wrapper, 2).exists()).toBe(true)
    expect(JSON.stringify(picker(wrapper, 2).vm.$attrs)).toContain(text)
  })

  it('selected picker option flows into the description unless the user edited it', async () => {
    const wrapper = mountInput({ action: 'a', setFieldActionType: 'from' }, opts, {
      useDescription: true,
    })
    picker(wrapper, 2).vm.$emit('selected', { text: 'F1' })
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('L-a from F1')
    item(wrapper, 'description-input').vm.$emit('change')
    picker(wrapper, 2).vm.$emit('selected', { text: 'F2' })
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('L-a from F1')
  })
})

describe('description handling', () => {
  const base = [opt('a', 'setValue', { inputType: 'text' })]

  it('joins multiple selected options and falls back from text to name to label', async () => {
    const wrapper = mountInput({ action: 'a', setFieldActionType: 'to' }, base, {
      useDescription: true,
    })
    await wrapper
      .findComponent(ValueInput)
      .vm.$emit('selected', [{ text: 'T' }, { name: 'N' }, { label: 'L' }])
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('L-a to T, N, L')
  })

  it('ignores an empty selection and runs only when descriptions are enabled', async () => {
    const on = mountInput({ action: 'a', description: 'mine' }, base, { useDescription: true })
    on.findComponent(ValueInput).vm.$emit('selected', null)
    await on.vm.$nextTick()
    expect(item(on, 'description-input').props('modelValue')).toBe('mine')
    const off = mountInput({ action: 'a' }, base)
    off.findComponent(ValueInput).vm.$emit('selected', { text: 'x' })
    await off.vm.$nextTick()
    expect(item(off, 'description-input')).toBeUndefined()
  })

  it('editing the description emits change with the new text', async () => {
    const wrapper = mountInput({ action: 'a' }, base, { useDescription: true })
    await item(wrapper, 'description-input').vm.$emit('update:modelValue', 'typed')
    await wrapper.vm.$nextTick()
    expect(lastChange(wrapper).description).toBe('typed')
  })

  it('a value change regenerates the description for describable input types', async () => {
    const wrapper = mountInput(
      { action: 'a', operator: 'op', setFieldActionType: 'to' },
      [opt('a', 'setValue', { inputType: 'text' })],
      { useDescription: true }
    )
    await emitModel(wrapper, 'FlotoValueInput', 'hello')
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toContain('L-a')
    expect(item(wrapper, 'description-input').props('modelValue')).toContain('hello')
  })

  it('shows "none" for an empty dropdown custom field value', async () => {
    const wrapper = mountInput(
      { action: 'a', setFieldActionType: 'to' },
      [opt('a', 'setValue', { inputType: 'text', customFieldType: 'dropdown' })],
      { useDescription: true }
    )
    await emitModel(wrapper, 'FlotoValueInput', '')
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toContain('none')
  })

  it('leaves the description alone for non-describable input types and once edited', async () => {
    const wrapper = mountInput(
      { action: 'a', description: 'mine' },
      [opt('a', 'setValue', { inputType: 'dropdown' })],
      { useDescription: true }
    )
    await emitModel(wrapper, 'FlotoValueInput', 5)
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('mine')
    item(wrapper, 'description-input').vm.$emit('change')
    const w2 = mountInput({ action: 'a', description: 'mine' }, base, { useDescription: true })
    item(w2, 'description-input').vm.$emit('change')
    await emitModel(w2, 'FlotoValueInput', 'x')
    await w2.vm.$nextTick()
    expect(item(w2, 'description-input').props('modelValue')).toBe('mine')
  })

  it.each([
    ['app', 'AppActionInput', 'updateAppDescription'],
    ['module_relation', 'AddRelationInput', 'updateRelationDescription'],
  ])('%s child can supply a description', async (type, name, event) => {
    const wrapper = mountInput({ action: 'a' }, [opt('a', type, { inputType: 'custom' })], {
      useDescription: true,
    })
    wrapper.findComponent({ name }).vm.$emit(event, 'child says')
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('child says')
    expect(lastChange(wrapper).description).toBe('child says')
  })

  it('ignores empty child descriptions and ones arriving after a manual edit', async () => {
    const wrapper = mountInput({ action: 'a', description: 'mine' }, [opt('a', 'app')], {
      useDescription: true,
    })
    wrapper.findComponent({ name: 'AppActionInput' }).vm.$emit('updateAppDescription', '')
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('mine')
    item(wrapper, 'description-input').vm.$emit('change')
    wrapper.findComponent({ name: 'AppActionInput' }).vm.$emit('updateAppDescription', 'late')
    await wrapper.vm.$nextTick()
    expect(item(wrapper, 'description-input').props('modelValue')).toBe('mine')
  })
})

describe('value input rules and options', () => {
  const rulesOf = (w) => item(w, 'value-input').props('rules')
  const withType = (inputType, extra = {}, model = {}) =>
    mountInput({ action: 'a', ...model }, [opt('a', 'setValue', { inputType, ...extra })])

  it('requires a non-zero value for plain inputs', () => {
    expect(rulesOf(withType('text'))).toEqual({ required: true, nonzero: true })
  })

  it.each([
    'technician',
    'technicianGroup',
    'location',
    'category',
    'swCategory',
    'dependent',
    'department',
    'softwareType',
    'assetGroup',
    'requester',
    'company',
  ])('%s allows id 0 (no nonzero rule)', (type) => {
    expect(rulesOf(withType(type))).toEqual({ required: true })
  })

  it('numbers get min/max rules', () => {
    expect(rulesOf(withType('number'))).toEqual({
      required: true,
      nonzero: true,
      min_value: true,
      max_value: true,
    })
  })

  it('dropdown custom fields trade required for none_value', () => {
    const rules = rulesOf(withType('dropdown', { customFieldType: 'dropdown' }))
    expect(rules).toMatchObject({ required: false, none_value: true })
  })

  it('"same as" only requires a value', () => {
    expect(rulesOf(withType('number', {}, { setFieldActionType: 'same_as' }))).toEqual({
      required: true,
    })
  })

  it('notify-before-hours merges the estimated-time rules for the chosen unit', () => {
    const rules = rulesOf(
      withType('notifyBeforeHours', {}, { value: { value: 1, timeUnit: 'days' } })
    )
    expect(rules.required).toBe(true)
    expect(Object.keys(rules).length).toBeGreaterThan(2)
  })

  it('swCategoryId is treated as the swCategory input', () => {
    const wrapper = mountInput({ action: 'swCategoryId' }, [
      opt('swCategoryId', 'setValue', { inputType: 'text' }),
    ])
    expect(wrapper.findComponent(ValueInput).props('inputType')).toBe('swCategory')
    expect(wrapper.findComponent(ValueInput).props('additionalOptions')[0]).toMatchObject({
      id: 0,
      name: 'none',
    })
  })

  it.each([
    'location',
    'category',
    'swCategory',
    'dependent',
    'department',
    'softwareType',
    'company',
  ])('%s offers a "none" choice', (type) => {
    expect(withType(type).findComponent(ValueInput).props('additionalOptions')).toEqual([
      expect.objectContaining({ id: 0, label: 'none' }),
    ])
  })

  it('requester offers "unassigned" except for assignedUserIds', () => {
    expect(withType('requester').findComponent(ValueInput).props('additionalOptions')).toEqual([
      expect.objectContaining({ id: 0, label: 'unassigned' }),
    ])
    const multi = mountInput({ action: 'assignedUserIds' }, [
      opt('assignedUserIds', 'setValue', { inputType: 'requester' }),
    ])
    expect(multi.findComponent(ValueInput).props('additionalOptions')).toEqual([])
  })

  it('dropdown custom fields offer an empty "none" option', () => {
    const w = withType('dropdown', { customFieldType: 'dropdown' })
    expect(w.findComponent(ValueInput).props('additionalOptions')).toEqual([
      expect.objectContaining({ id: '', value: '' }),
    ])
  })

  it('other inputs offer no extra options', () => {
    expect(withType('text').findComponent(ValueInput).props('additionalOptions')).toEqual([])
  })

  it.each([
    ['assignedUserIds', {}, true],
    ['x', { customFieldType: 'multiSelectDropdown' }, true],
    ['x', { multiple: true }, true],
    ['x', {}, undefined],
  ])('multiple for %s %j is %s', (value, extra, expected) => {
    const w = mountInput({ action: value }, [opt(value, 'setValue', extra)])
    expect(w.findComponent(ValueInput).props('multiple')).toBe(expected)
  })

  it('labels the fields only when showLabels is on', () => {
    expect(
      item(
        mountInput({ action: 'a' }, [opt('a', 'setValue')], { showLabels: true }),
        'value-input'
      ).props('label')
    ).toBe('value')
    expect(
      item(mountInput({ action: 'a' }, [opt('a', 'setValue')]), 'value-input').props('label')
    ).toBe('')
  })
})

describe('auto assignment extras', () => {
  it('shows the admin-settings notice only for plain auto assignment', () => {
    const on = mountInput({ action: 'set_auto_assignment' }, [opt('set_auto_assignment', 'user')])
    expect(on.text()).toContain('auto_assignment_via_admin_settings_notice')
    const off = mountInput({ action: 'x' }, [opt('x', 'user')])
    expect(off.text()).not.toContain('auto_assignment_via_admin_settings_notice')
  })

  it.each([
    'set_auto_assignment_round_robin',
    'set_auto_assignment_round_robin_login_technicians',
    'set_auto_assignment_smart_balance',
    'set_auto_assignment_smart_balance_login_technicians',
  ])('%s offers excluded technicians and stores picks', async (action) => {
    const wrapper = mountInput({ action }, [opt(action, 'user')])
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
    await emitModel(wrapper, 'FlotoTechnicianPicker', [3, 4])
    expect(lastChange(wrapper).excludedTechnicianIds).toEqual([3, 4])
    await emitModel(wrapper, 'FlotoTechnicianPicker', null)
    expect(lastChange(wrapper).excludedTechnicianIds).toEqual([])
  })

  it('other actions have no excluded-technician picker', () => {
    const wrapper = mountInput({ action: 'x' }, [opt('x', 'user')])
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
  })
})

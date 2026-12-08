import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
  },
}))

vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((type, val) => String(val)),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@data/task', () => ({
  defaultTaskForWorkflow: { subject: '', statusId: 1 },
}))

vi.mock('@components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({})),
}))

vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn().mockResolvedValue({}),
}))

// Mock all child action input components
vi.mock('../email-action-input.vue', () => ({
  default: {
    name: 'EmailActionInput',
    props: [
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
    ],
    emits: ['update:modelValue'],
    template: '<div class="email-action-input" />',
    setup() {
      return { reRenderRichEditor: vi.fn() }
    },
  },
}))
vi.mock('../sms-action-input.vue', () => ({
  default: {
    name: 'SmsActionInput',
    props: [
      'modelValue',
      'availableKeywords',
      'moduleName',
      'subModuleName',
      'keywordPlacement',
      'useSmsContent',
      'takeSms',
      'takeTechnicianGroup',
    ],
    emits: ['update:modelValue'],
    template: '<div class="sms-action-input" />',
  },
}))
vi.mock('../watcher-action-input.vue', () => ({
  default: {
    name: 'WatcherActionInput',
    props: ['modelValue', 'fieldActionTypeMap', 'fieldDetailsMap'],
    emits: ['update:modelValue'],
    template: '<div class="watcher-action-input" />',
  },
}))
vi.mock('../plugin-action-input.vue', () => ({
  default: {
    name: 'PluginActionInput',
    props: [
      'modelValue',
      'availableKeywords',
      'actionOptions',
      'allowedKeyword',
      'moduleName',
      'subModuleName',
    ],
    emits: ['update:modelValue'],
    template: '<div class="plugin-action-input" />',
  },
}))
vi.mock('../add-relation-input.vue', () => ({
  default: {
    name: 'AddRelationForm',
    props: ['modelValue', 'actionOptions', 'moduleName'],
    emits: ['update:modelValue', 'updateRelationDescription'],
    template: '<div class="add-relation-input" />',
  },
}))
vi.mock('../add-task-action-input.vue', () => ({
  default: {
    name: 'AddTaskActionInput',
    props: ['modelValue', 'fieldActionTypeMap', 'fieldDetailsMap', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="add-task-action-input" />',
  },
}))
vi.mock('../smart-field-action.vue', () => ({
  default: {
    name: 'SmartFieldAction',
    props: ['modelValue', 'moduleName', 'subModuleName'],
    emits: ['update:modelValue'],
    template: '<div class="smart-field-action" />',
  },
}))
vi.mock('../announcement-action-input.vue', () => ({
  default: {
    name: 'AnnouncementActionInput',
    props: ['modelValue', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="announcement-action-input" />',
  },
}))
vi.mock('../conversation-action-input.vue', () => ({
  default: {
    name: 'ConversationActionInput',
    props: ['modelValue', 'action'],
    emits: ['update:modelValue'],
    template: '<div class="conversation-action-input" />',
  },
}))
vi.mock('../ticket-work-action-input.vue', () => ({
  default: {
    name: 'TicketWorkActionInput',
    props: ['modelValue', 'action'],
    emits: ['update:modelValue'],
    template: '<div class="ticket-work-action-input" />',
  },
}))
vi.mock('../cross-module-actions/cross-module-action-input.vue', () => ({
  default: {
    name: 'CrossModuelActionInput',
    props: ['modelValue', 'parentId', 'moduleName', 'action'],
    emits: ['update:modelValue'],
    template: '<div class="cross-module-action-input" />',
  },
}))
vi.mock('../reply-to-requester-action.vue', () => ({
  default: {
    name: 'ReplyToRequesterInput',
    props: ['modelValue', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="reply-to-requester-input" />',
  },
}))
vi.mock('../create-ticket-action-input.vue', () => ({
  default: {
    name: 'CreateTicketActionInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="create-ticket-action-input" />',
  },
}))
vi.mock('../app-action-input.vue', () => ({
  default: {
    name: 'AppActionInput',
    props: [
      'modelValue',
      'appActionSupportedData',
      'availableKeywords',
      'moduleName',
      'parentId',
      'useEmailContent',
    ],
    emits: ['update:modelValue', 'updateAppDescription'],
    template: '<div class="app-action-input" />',
  },
}))
vi.mock('../create-task-action-input.vue', () => ({
  default: {
    name: 'CreateTaskActionInput',
    props: ['modelValue', 'fieldActionTypeMap', 'fieldDetailsMap'],
    emits: ['update:modelValue'],
    template: '<div class="create-task-action-input" />',
  },
}))
vi.mock('../note-action-input.vue', () => ({
  default: {
    name: 'NoteActionInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="note-action-input" />',
  },
}))
vi.mock('../integration-plugin-action-input.vue', () => ({
  default: {
    name: 'IntegrationPluginActionInput',
    props: [
      'modelValue',
      'availableKeywords',
      'actionOptions',
      'allowedKeyword',
      'moduleName',
      'subModuleName',
    ],
    emits: ['update:modelValue'],
    template: '<div class="integration-plugin-action-input" />',
  },
}))
vi.mock(
  '@modules/form/components/field-properties/api-field-details/api-field-details.vue',
  () => ({
    default: {
      name: 'APIFieldDetails',
      props: [
        'modelValue',
        'isActionInput',
        'parentId',
        'actionOptions',
        'moduleName',
        'subModuleName',
        'allowedKeyword',
      ],
      emits: ['update:modelValue'],
      template: '<div class="api-field-details" />',
    },
  })
)
vi.mock('@modules/remote-deployment/components/form-components/remote-deployment-form.vue', () => ({
  default: {
    name: 'PackageDeploymentForm',
    props: [
      'modelValue',
      'withSubmit',
      'hiddenColumns',
      'disableComputerSelection',
      'moduleName',
      'workflowModule',
      'availableKeywords',
      'allowedKeyword',
    ],
    emits: ['update:modelValue'],
    template: '<div class="package-deployment-form" />',
  },
}))

import ActionInput from '../action-input.vue'

const makeProps = (actionValue, actionType, overrides = {}) => ({
  modelValue: { action: actionValue, ...overrides },
  moduleName: 'request',
  actionOptions: [
    {
      value: actionValue,
      label: 'Test Action',
      type: actionType,
      inputType: 'text',
      ...overrides.actionOption,
    },
  ],
  useDescription: false,
  showLabels: false,
  useEmailContent: true,
  useSmsContent: true,
})

describe('ActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    expect(wrapper.exists()).toBe(true)
  })

  it('has a remove action tooltip in the template', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    // MButton is inside v-slot:trigger of MTooltip (named slot, not rendered by stub)
    // MTooltip's default slot renders the tooltip text — that IS rendered by the stub
    expect(wrapper.html()).toContain('remove_action')
  })

  it('emits change when formData changes', async () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    const state = wrapper.vm.$.setupState
    state.formData = { ...state.formData, value: 'new_value' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('shows EmailActionInput for email action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('send_an_email', 'email'),
    })
    expect(wrapper.findComponent({ name: 'EmailActionInput' }).exists()).toBe(true)
  })

  it('shows SmsActionInput for sms action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('send_a_sms', 'sms'),
    })
    expect(wrapper.findComponent({ name: 'SmsActionInput' }).exists()).toBe(true)
  })

  it('shows WatcherActionInput for watcher action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('add_watcher', 'watcher') })
    expect(wrapper.findComponent({ name: 'WatcherActionInput' }).exists()).toBe(true)
  })

  it('shows PluginActionInput for plugin action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('run_plugin', 'plugin') })
    expect(wrapper.findComponent({ name: 'PluginActionInput' }).exists()).toBe(true)
  })

  it('shows NoteActionInput for note action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('add_note', 'note') })
    expect(wrapper.findComponent({ name: 'NoteActionInput' }).exists()).toBe(true)
  })

  it('shows SmartFieldAction for smart_field action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('suggest_fields', 'smart_field') })
    expect(wrapper.findComponent({ name: 'SmartFieldAction' }).exists()).toBe(true)
  })

  it('shows AnnouncementActionInput for announcement action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('create_announcement', 'announcement') })
    expect(wrapper.findComponent({ name: 'AnnouncementActionInput' }).exists()).toBe(true)
  })

  it('shows ConversationActionInput for conversation action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('add_reply', 'conversation') })
    expect(wrapper.findComponent({ name: 'ConversationActionInput' }).exists()).toBe(true)
  })

  it('shows TicketWorkActionInput for ticket_work action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('add_solution', 'ticket_work') })
    expect(wrapper.findComponent({ name: 'TicketWorkActionInput' }).exists()).toBe(true)
  })

  it('shows CreateTicketActionInput for create_ticket action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('create_ticket', 'create_ticket') })
    expect(wrapper.findComponent({ name: 'CreateTicketActionInput' }).exists()).toBe(true)
  })

  it('shows IntegrationPluginActionInput for integration_plugin action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('run_integration', 'integration_plugin'),
    })
    expect(wrapper.findComponent({ name: 'IntegrationPluginActionInput' }).exists()).toBe(true)
  })

  it('shows value input (FlotoFormItem) when action type is not a special type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    expect(wrapper.find('#value-input').exists()).toBe(true)
  })

  it('does not show value input for approval action type (renders empty template)', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('auto_approve', 'approval'),
    })
    expect(wrapper.find('#value-input').exists()).toBe(false)
  })

  it('allowedKeyword is false when moduleName is admin', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        moduleName: 'admin',
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.allowedKeyword).toBe(false)
  })

  it('allowedKeyword is true when moduleName is not admin', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    const state = wrapper.vm.$.setupState
    expect(state.allowedKeyword).toBe(true)
  })

  it('isFullWidthAction is true for email action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('send_email', 'email') })
    const state = wrapper.vm.$.setupState
    expect(state.isFullWidthAction).toBe(true)
  })

  it('isFullWidthAction is false for setValue action type', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    const state = wrapper.vm.$.setupState
    expect(state.isFullWidthAction).toBe(false)
  })

  it('clearValue resets formData.value to undefined', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_status', 'setValue'),
    })
    const state = wrapper.vm.$.setupState
    state.formData = { ...state.formData, value: 'old_value' }
    state.clearValue()
    expect(state.formData.value).toBeUndefined()
  })

  // ── computed: field maps / options ─────────────────────────────────────────

  it('fieldDetailsOptions returns from selectedAction', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        actionOptions: [
          {
            value: 'set_status',
            label: 'Set Status',
            type: 'setValue',
            inputType: 'text',
            fieldDetailsOptions: [{ key: 'f1' }],
          },
        ],
      },
    })
    expect(wrapper.vm.$.setupState.fieldDetailsOptions).toEqual([{ key: 'f1' }])
  })

  it('fieldDetailsOptions returns empty array when selectedAction has none', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    expect(wrapper.vm.$.setupState.fieldDetailsOptions).toEqual([])
  })

  it('associatedFromDetailsOptions returns from selectedAction', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        actionOptions: [
          {
            value: 'set_status',
            label: 'Set Status',
            type: 'setValue',
            inputType: 'text',
            associatedFromDetailsOptions: [{ key: 'a1' }],
          },
        ],
      },
    })
    expect(wrapper.vm.$.setupState.associatedFromDetailsOptions).toEqual([{ key: 'a1' }])
  })

  it('fieldActionTypeMap returns from selectedAction', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        actionOptions: [
          {
            value: 'set_status',
            label: 'Set Status',
            type: 'setValue',
            inputType: 'text',
            fieldActionTypeMap: { status: 'to' },
          },
        ],
      },
    })
    expect(wrapper.vm.$.setupState.fieldActionTypeMap).toEqual({ status: 'to' })
  })

  it('fieldDetailsMap returns from selectedAction', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        actionOptions: [
          {
            value: 'set_status',
            label: 'Set Status',
            type: 'setValue',
            inputType: 'text',
            fieldDetailsMap: { status: { type: 'dropdown' } },
          },
        ],
      },
    })
    expect(wrapper.vm.$.setupState.fieldDetailsMap).toEqual({ status: { type: 'dropdown' } })
  })

  it('showfieldActionTypeDropdown is truthy when fieldActionTypeOptions has items', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        actionOptions: [
          {
            value: 'set_status',
            label: 'Set Status',
            type: 'setValue',
            inputType: 'text',
            fieldActionTypeOptions: [{ key: 'to', text: 'To' }],
          },
        ],
      },
    })
    expect(wrapper.vm.$.setupState.showfieldActionTypeDropdown).toBeTruthy()
  })

  it('showfieldActionTypeDropdown is falsy when fieldActionTypeOptions is empty', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    expect(wrapper.vm.$.setupState.showfieldActionTypeDropdown).toBeFalsy()
  })

  // ── watch: formData.action resets formData per type ────────────────────────

  it('watch action change resets formData with email defaults', async () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    const state = wrapper.vm.$.setupState
    // Simulate action change to email type
    state.formData = { ...state.formData, action: 'send_email' }
    // Manually update actionOptions to include email
    await wrapper.setProps({
      modelValue: { action: 'send_email' },
      actionOptions: [
        { value: 'send_email', label: 'Send Email', type: 'email', inputType: 'email' },
      ],
    })
    await wrapper.vm.$nextTick()
    // Watch fires on formData.action change — trigger by direct mutation
    state.formData = { action: 'send_email' }
    await wrapper.vm.$nextTick()
    // Email type should set email defaults
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
  })

  it('watch action change sets addtask defaults from defaultTaskForWorkflow', async () => {
    const wrapper = mount(ActionInput, {
      props: {
        modelValue: { action: 'add_task' },
        moduleName: 'request',
        actionOptions: [
          { value: 'add_task', label: 'Add Task', type: 'addtask', inputType: 'task' },
        ],
        useDescription: false,
        showLabels: false,
        useEmailContent: true,
        useSmsContent: true,
      },
    })
    const state = wrapper.vm.$.setupState
    // The watch is immediate on action; addtask type should include defaultTaskForWorkflow
    state.formData = { ...state.formData, action: 'add_task' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  // ── watch: formData.setFieldActionType ─────────────────────────────────────

  it('watch setFieldActionType restores valueType when value is "to"', async () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        actionOptions: [
          {
            value: 'set_status',
            label: 'Set Status',
            type: 'setValue',
            inputType: 'text',
            valueType: 'dropdown',
          },
        ],
      },
    })
    const state = wrapper.vm.$.setupState
    state.formData = { ...state.formData, setFieldActionType: 'to' }
    await wrapper.vm.$nextTick()
    expect(state.formData.valueType).toBe('dropdown')
  })

  // ── itemSelected ───────────────────────────────────────────────────────────

  it('itemSelected sets description from single option text when useDescription is true', async () => {
    const wrapper = mount(ActionInput, {
      props: { ...makeProps('set_status', 'setValue'), useDescription: true },
    })
    const state = wrapper.vm.$.setupState
    state.itemSelected({ text: 'Open' })
    expect(state.description).toContain('Open')
  })

  it('itemSelected joins array option texts when useDescription is true', async () => {
    const wrapper = mount(ActionInput, {
      props: { ...makeProps('set_status', 'setValue'), useDescription: true },
    })
    const state = wrapper.vm.$.setupState
    state.itemSelected([{ text: 'A' }, { name: 'B' }, { label: 'C' }])
    expect(state.description).toContain('A, B, C')
  })

  it('itemSelected does nothing when useDescription is false', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    const state = wrapper.vm.$.setupState
    const before = state.description
    state.itemSelected({ text: 'Open' })
    expect(state.description).toBe(before)
  })

  it('itemSelected does nothing when valueOption is null', () => {
    const wrapper = mount(ActionInput, {
      props: { ...makeProps('set_status', 'setValue'), useDescription: true },
    })
    const state = wrapper.vm.$.setupState
    const before = state.description
    state.itemSelected(null)
    expect(state.description).toBe(before)
  })

  // ── handleUpdateDescription ────────────────────────────────────────────────

  it('handleUpdateDescription sets description for app action type', async () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('run_app', 'app'),
        actionOptions: [{ value: 'run_app', label: 'Run App', type: 'app', inputType: 'app' }],
        useDescription: true,
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleUpdateDescription('App description text')
    expect(state.description).toBe('App description text')
    expect(state.formData.description).toBe('App description text')
  })

  it('handleUpdateDescription does nothing when isDescriptionDirty is true', () => {
    const wrapper = mount(ActionInput, {
      props: { ...makeProps('set_status', 'setValue'), useDescription: true },
    })
    const state = wrapper.vm.$.setupState
    state.isDescriptionDirty = true
    state.handleUpdateDescription('Should not set')
    expect(state.description).not.toBe('Should not set')
  })

  it('handleUpdateDescription does nothing for non-app/module_relation types', () => {
    const wrapper = mount(ActionInput, {
      props: { ...makeProps('set_status', 'setValue'), useDescription: true },
    })
    const state = wrapper.vm.$.setupState
    const before = state.description
    state.handleUpdateDescription('Ignored desc')
    expect(state.description).toBe(before)
  })

  // ── child component rendering: remaining action types ─────────────────────

  it('shows AddRelationForm for module_relation action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('add_relation', 'module_relation'),
    })
    expect(wrapper.findComponent({ name: 'AddRelationForm' }).exists()).toBe(true)
  })

  it('shows AddTaskActionInput for addtask action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('add_task', 'addtask'),
    })
    expect(wrapper.findComponent({ name: 'AddTaskActionInput' }).exists()).toBe(true)
  })

  it('shows APIFieldDetails for api action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('call_api', 'api'),
    })
    expect(wrapper.findComponent({ name: 'APIFieldDetails' }).exists()).toBe(true)
  })

  it('shows PackageDeploymentForm for deploye_package action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('deploy_package', 'deploye_package'),
    })
    expect(wrapper.findComponent({ name: 'PackageDeploymentForm' }).exists()).toBe(true)
  })

  it('shows AppActionInput for app action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('run_app', 'app'),
    })
    expect(wrapper.findComponent({ name: 'AppActionInput' }).exists()).toBe(true)
  })

  it('shows CrossModuelActionInput for cross_module action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('cross_module_action', 'cross_module'),
    })
    expect(wrapper.findComponent({ name: 'CrossModuelActionInput' }).exists()).toBe(true)
  })

  it('shows CreateTaskActionInput for task action type', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('create_task_action', 'task'),
    })
    expect(wrapper.findComponent({ name: 'CreateTaskActionInput' }).exists()).toBe(true)
  })

  // ── custom_field: excluded technicians ────────────────────────────────────

  it('showExcludedTechnicians is true for set_auto_assignment_round_robin', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_round_robin', 'custom_field'),
    })
    expect(wrapper.vm.$.setupState.showExcludedTechnicians).toBe(true)
  })

  it('showExcludedTechnicians is true for set_auto_assignment_round_robin_login_technicians', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_round_robin_login_technicians', 'custom_field'),
    })
    expect(wrapper.vm.$.setupState.showExcludedTechnicians).toBe(true)
  })

  it('showExcludedTechnicians is true for set_auto_assignment_smart_balance', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_smart_balance', 'custom_field'),
    })
    expect(wrapper.vm.$.setupState.showExcludedTechnicians).toBe(true)
  })

  it('showExcludedTechnicians is true for set_auto_assignment_smart_balance_login_technicians', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_smart_balance_login_technicians', 'custom_field'),
    })
    expect(wrapper.vm.$.setupState.showExcludedTechnicians).toBe(true)
  })

  it('showExcludedTechnicians is false for set_auto_assignment (default strategy)', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment', 'custom_field'),
    })
    expect(wrapper.vm.$.setupState.showExcludedTechnicians).toBe(false)
  })

  it('showExcludedTechnicians is false for non-custom_field action types', () => {
    const wrapper = mount(ActionInput, { props: makeProps('set_status', 'setValue') })
    expect(wrapper.vm.$.setupState.showExcludedTechnicians).toBe(false)
  })

  it('excludedTechnicianIds getter returns empty array when not set', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_round_robin', 'custom_field'),
    })
    expect(wrapper.vm.$.setupState.excludedTechnicianIds).toEqual([])
  })

  it('excludedTechnicianIds getter returns value when set in modelValue', () => {
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_auto_assignment_round_robin', 'custom_field'),
        modelValue: {
          action: 'set_auto_assignment_round_robin',
          excludedTechnicianIds: [1, 2, 3],
        },
      },
    })
    expect(wrapper.vm.$.setupState.excludedTechnicianIds).toEqual([1, 2, 3])
  })

  it('excludedTechnicianIds setter updates formData and emits change', async () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_round_robin', 'custom_field'),
    })
    const state = wrapper.vm.$.setupState
    state.excludedTechnicianIds = [10, 20]
    await wrapper.vm.$nextTick()
    expect(state.formData.excludedTechnicianIds).toEqual([10, 20])
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('excludedTechnicianIds setter coerces non-array to empty array', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_round_robin', 'custom_field'),
    })
    const state = wrapper.vm.$.setupState
    state.excludedTechnicianIds = null
    expect(state.formData.excludedTechnicianIds).toEqual([])
  })

  it('shows #excluded-technicians element for round-robin strategy', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment_round_robin', 'custom_field'),
    })
    expect(wrapper.find('#excluded-technicians').exists()).toBe(true)
  })

  it('does not show #excluded-technicians for default auto-assignment strategy', () => {
    const wrapper = mount(ActionInput, {
      props: makeProps('set_auto_assignment', 'custom_field'),
    })
    expect(wrapper.find('#excluded-technicians').exists()).toBe(false)
  })

  // ── SERVICE_CATALOG branch ─────────────────────────────────────────────────

  it('calls getServiceCatalogKeywordsApi when moduleName is service_catalog and parentId is set', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    vi.mocked(getServiceCatalogKeywordsApi).mockResolvedValue({ keywords: ['k1'] })
    const wrapper = mount(ActionInput, {
      props: {
        ...makeProps('set_status', 'setValue'),
        moduleName: 'service_catalog',
        parentId: 42,
      },
    })
    const { flushPromises } = await import('@vue/test-utils')
    await flushPromises()
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
    expect(wrapper.vm.$.setupState.supportedData).toEqual({ keywords: ['k1'] })
  })
})

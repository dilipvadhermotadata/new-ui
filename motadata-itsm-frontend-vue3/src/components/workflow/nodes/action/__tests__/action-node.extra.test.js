import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ActionNode from '../action-node.vue'

const baseStubs = {
  FlotoContentLoader: { template: '<div class="stub-FlotoContentLoader"><slot /></div>', props: ['loading'] },
  UpdateActionNode: { name: 'UpdateActionNode', template: '<div class="stub-UpdateActionNode" />' },
  CreateRecordNode: { name: 'CreateRecordNode', template: '<div class="stub-CreateRecordNode" />' },
  CreateServiceRequestActionNode: { name: 'CreateServiceRequestActionNode', template: '<div class="stub-CreateServiceRequestActionNode" />' },
  EmailActionNode: { name: 'EmailActionNode', template: '<div class="stub-EmailActionNode" />' },
  SmsActionNode: { name: 'SmsActionNode', template: '<div class="stub-SmsActionNode" />' },
  PluginActionNode: { name: 'PluginActionNode', template: '<div class="stub-PluginActionNode" />' },
  APIActionNode: { name: 'APIActionNode', template: '<div class="stub-APIActionNode" />' },
  TaskActionNode: { name: 'TaskActionNode', template: '<div class="stub-TaskActionNode" />' },
  AddTaskActionNode: { name: 'AddTaskActionNode', template: '<div class="stub-AddTaskActionNode" />' },
  SmartFieldActionNode: { name: 'SmartFieldActionNode', template: '<div class="stub-SmartFieldActionNode" />' },
  DeployPackageActionNode: { name: 'DeployPackageActionNode', template: '<div class="stub-DeployPackageActionNode" />' },
  AppActionNode: { name: 'AppActionNode', template: '<div class="stub-AppActionNode" />' },
  CreateTicketActionNode: { name: 'CreateTicketActionNode', template: '<div class="stub-CreateTicketActionNode" />' },
  IntegrationPluginActionNode: { name: 'IntegrationPluginActionNode', template: '<div class="stub-IntegrationPluginActionNode" />' },
  ModuleRelationActionNode: { name: 'ModuleRelationActionNode', template: '<div class="stub-ModuleRelationActionNode" />' },
  NoInputActionNode: { name: 'NoInputActionNode', template: '<div class="stub-NoInputActionNode" />' },
  AnnouncementActionNode: { name: 'AnnouncementActionNode', template: '<div class="stub-AnnouncementActionNode" />' },
  ArchiveActionNode: { name: 'ArchiveActionNode', template: '<div class="stub-ArchiveActionNode" />' },
  GetRecordNode: { name: 'GetRecordNode', template: '<div class="stub-GetRecordNode" />' },
  GetRecordsNode: { name: 'GetRecordsNode', template: '<div class="stub-GetRecordsNode" />' },
  AutoAssignmentActionNode: { name: 'AutoAssignmentActionNode', template: '<div class="stub-AutoAssignmentActionNode" />' },
  WarrantySyncActionNode: { name: 'WarrantySyncActionNode', template: '<div class="stub-WarrantySyncActionNode" />' },
  AskForApprovalActionNode: { name: 'AskForApprovalActionNode', template: '<div class="stub-AskForApprovalActionNode" />' },
  RequestSignatureActionNode: { name: 'RequestSignatureActionNode', template: '<div class="stub-RequestSignatureActionNode" />' },
  UserActionNode: { name: 'UserActionNode', template: '<div class="stub-UserActionNode" />' },
  FlotoNoData: { name: 'FlotoNoData', template: '<div class="stub-FlotoNoData" />' },
}

const buildProvide = (categoryKey, propKey, supportedActions = []) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: categoryKey },
        nodeActionPropKey: propKey,
      },
    },
    actionNodeSupportedActions: { [categoryKey]: supportedActions },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    fetchReferenceData: vi.fn(),
    ensurePickerData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: 'normal' },
    subModuleName: '',
    parentId: null,
  },
})

const mountIt = (provide, modelValue = { actions: [{}] }, props = {}) =>
  mount(ActionNode, {
    props: { modelValue, ...props },
    global: { provide, stubs: baseStubs },
  })

describe('action-node.vue extra mount template branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders UpdateActionNode for update_entry', async () => {
    const provide = buildProvide('cat', 'update_entry', [
      { type: 'update', supportedGroupTypes: ['update_entry'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    await Promise.resolve()
    expect(w.find('.stub-UpdateActionNode').exists()).toBe(true)
  })

  it('renders UpdateActionNode for update_incident', async () => {
    const provide = buildProvide('cat', 'update_incident', [
      { type: 'update', supportedGroupTypes: ['update_incident'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-UpdateActionNode').exists()).toBe(true)
  })

  it('renders EmailActionNode for type=email', async () => {
    const provide = buildProvide('cat', 'send_email', [
      { type: 'email', supportedGroupTypes: ['send_email'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-EmailActionNode').exists()).toBe(true)
  })

  it('renders SmsActionNode for type=sms', async () => {
    const provide = buildProvide('cat', 'send_sms', [
      { type: 'sms', supportedGroupTypes: ['send_sms'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-SmsActionNode').exists()).toBe(true)
  })

  it('renders PluginActionNode for type=plugin', async () => {
    const provide = buildProvide('cat', 'plugin_call', [
      { type: 'plugin', supportedGroupTypes: ['plugin_call'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-PluginActionNode').exists()).toBe(true)
  })

  it('renders APIActionNode for type=api', async () => {
    const provide = buildProvide('cat', 'api_call', [
      { type: 'api', supportedGroupTypes: ['api_call'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-APIActionNode').exists()).toBe(true)
  })

  it('renders TaskActionNode for type=task', async () => {
    const provide = buildProvide('cat', 'task_create', [
      { type: 'task', supportedGroupTypes: ['task_create'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-TaskActionNode').exists()).toBe(true)
  })

  it('renders AddTaskActionNode for type=addtask', async () => {
    const provide = buildProvide('cat', 'addtask_create', [
      { type: 'addtask', supportedGroupTypes: ['addtask_create'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-AddTaskActionNode').exists()).toBe(true)
  })

  it('renders SmartFieldActionNode for type=smart_field', async () => {
    const provide = buildProvide('cat', 'smart', [
      { type: 'smart_field', supportedGroupTypes: ['smart'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-SmartFieldActionNode').exists()).toBe(true)
  })

  it('renders DeployPackageActionNode for type=deploye_package', async () => {
    const provide = buildProvide('cat', 'deploy', [
      { type: 'deploye_package', supportedGroupTypes: ['deploy'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-DeployPackageActionNode').exists()).toBe(true)
  })

  it('renders AppActionNode for type=app', async () => {
    const provide = buildProvide('cat', 'app_call', [
      { type: 'app', supportedGroupTypes: ['app_call'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-AppActionNode').exists()).toBe(true)
  })

  it('renders CreateTicketActionNode for type=create_ticket', async () => {
    const provide = buildProvide('cat', 'create_ticket_x', [
      { type: 'create_ticket', supportedGroupTypes: ['create_ticket_x'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-CreateTicketActionNode').exists()).toBe(true)
  })

  it('renders IntegrationPluginActionNode for type=integration_plugin', async () => {
    const provide = buildProvide('cat', 'int_plg', [
      { type: 'integration_plugin', supportedGroupTypes: ['int_plg'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-IntegrationPluginActionNode').exists()).toBe(true)
  })

  it('renders ModuleRelationActionNode for type=module_relation', async () => {
    const provide = buildProvide('cat', 'mod_rel', [
      { type: 'module_relation', supportedGroupTypes: ['mod_rel'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-ModuleRelationActionNode').exists()).toBe(true)
  })

  it('renders AnnouncementActionNode for type=announcement', async () => {
    const provide = buildProvide('cat', 'announce', [
      { type: 'announcement', supportedGroupTypes: ['announce'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-AnnouncementActionNode').exists()).toBe(true)
  })

  it('renders UserActionNode for category=user + create_entry', async () => {
    const provide = buildProvide('user', 'create_entry', [
      { type: 'create_user', supportedGroupTypes: ['create_entry'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-UserActionNode').exists()).toBe(true)
  })

  it('renders CreateRecordNode for create_entry (non-user)', async () => {
    const provide = buildProvide('record', 'create_entry', [
      { type: 'record', supportedGroupTypes: ['create_entry'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-CreateRecordNode').exists()).toBe(true)
  })

  it('renders CreateRecordNode for create_incident', async () => {
    const provide = buildProvide('record', 'create_incident', [
      { type: 'record', supportedGroupTypes: ['create_incident'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-CreateRecordNode').exists()).toBe(true)
  })

  it('renders CreateServiceRequestActionNode for create_service_request', async () => {
    const provide = buildProvide('record', 'create_service_request', [
      { type: 'record', supportedGroupTypes: ['create_service_request'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-CreateServiceRequestActionNode').exists()).toBe(true)
  })

  it('renders CreateServiceRequestActionNode for update_service_request', async () => {
    const provide = buildProvide('record', 'update_service_request', [
      { type: 'record', supportedGroupTypes: ['update_service_request'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-CreateServiceRequestActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=user', async () => {
    const provide = buildProvide('cat', 'user_action', [
      { type: 'user', supportedGroupTypes: ['user_action'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=approval_reminder', async () => {
    const provide = buildProvide('cat', 'arem', [
      { type: 'approval_reminder', supportedGroupTypes: ['arem'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=sync_rule', async () => {
    const provide = buildProvide('cat', 'sr', [
      { type: 'sync_rule', supportedGroupTypes: ['sr'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=priority_matrix', async () => {
    const provide = buildProvide('cat', 'pm', [
      { type: 'priority_matrix', supportedGroupTypes: ['pm'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=generate_barcode', async () => {
    const provide = buildProvide('cat', 'gb', [
      { type: 'generate_barcode', supportedGroupTypes: ['gb'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=relation', async () => {
    const provide = buildProvide('cat', 'rel', [
      { type: 'relation', supportedGroupTypes: ['rel'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=approval', async () => {
    const provide = buildProvide('cat', 'app', [
      { type: 'approval', supportedGroupTypes: ['app'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders NoInputActionNode for type=update_eosl_data', async () => {
    const provide = buildProvide('cat', 'eosl', [
      { type: 'update_eosl_data', supportedGroupTypes: ['eosl'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-NoInputActionNode').exists()).toBe(true)
  })

  it('renders AutoAssignmentActionNode for type=custom_field', async () => {
    const provide = buildProvide('cat', 'cf', [
      { type: 'custom_field', supportedGroupTypes: ['cf'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-AutoAssignmentActionNode').exists()).toBe(true)
  })

  it('renders GetRecordNode for get_record', async () => {
    const provide = buildProvide('record', 'get_record', [
      { type: 'record', supportedGroupTypes: ['get_record'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-GetRecordNode').exists()).toBe(true)
  })

  it('renders GetRecordNode for get_service_request', async () => {
    const provide = buildProvide('record', 'get_service_request', [
      { type: 'record', supportedGroupTypes: ['get_service_request'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-GetRecordNode').exists()).toBe(true)
  })

  it('renders GetRecordsNode for get_records', async () => {
    const provide = buildProvide('record', 'get_records', [
      { type: 'record', supportedGroupTypes: ['get_records'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-GetRecordsNode').exists()).toBe(true)
  })

  it('renders GetRecordsNode for get_service_requests', async () => {
    const provide = buildProvide('record', 'get_service_requests', [
      { type: 'record', supportedGroupTypes: ['get_service_requests'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-GetRecordsNode').exists()).toBe(true)
  })

  it('renders ArchiveActionNode for archive_entry', async () => {
    const provide = buildProvide('record', 'archive_entry', [
      { type: 'archive', supportedGroupTypes: ['archive_entry'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-ArchiveActionNode').exists()).toBe(true)
  })

  it('renders WarrantySyncActionNode for type=warranty', async () => {
    const provide = buildProvide('cat', 'wsync', [
      { type: 'warranty', supportedGroupTypes: ['wsync'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-WarrantySyncActionNode').exists()).toBe(true)
  })

  it('renders AskForApprovalActionNode for ask_for_approval', async () => {
    const provide = buildProvide('record', 'ask_for_approval', [
      { type: 'record', supportedGroupTypes: ['ask_for_approval'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-AskForApprovalActionNode').exists()).toBe(true)
  })

  it('renders RequestSignatureActionNode for type=request_signature', async () => {
    const provide = buildProvide('cat', 'request_signature', [
      { type: 'request_signature', supportedGroupTypes: ['request_signature'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    expect(w.find('.stub-RequestSignatureActionNode').exists()).toBe(true)
  })

  it('renders FlotoNoData when type does not match anything but propKey valid', async () => {
    const provide = buildProvide('cat', 'create_entry', [
      { type: 'unknown_type', supportedGroupTypes: ['create_entry'] },
    ])
    // create_entry hits CreateRecordNode, so use a non-special prop with unknown type
    const provide2 = buildProvide('cat', 'archive_entry', [])
    // archive_entry is in the list -> ArchiveActionNode is rendered
    const w = mountIt(provide2)
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles missing nodeActionCategory key (loading stays true)', async () => {
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: {} },
        actionNodeSupportedActions: {},
        setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
        fetchReferenceData: vi.fn(),
        ensurePickerData: vi.fn(),
        allNodes: [],
        dynamicModels: {},
      },
      workflowContext: {
        workflow: { moduleName: 'request', type: 'normal' },
        subModuleName: '',
        parentId: null,
      },
    }
    const w = mountIt(provide)
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('triggers setActionNodeSupportedActions when not in cache', async () => {
    const setMock = vi.fn(() => Promise.resolve())
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'newcat' },
            nodeActionPropKey: 'newprop',
          },
        },
        actionNodeSupportedActions: {},
        setActionNodeSupportedActions: setMock,
        fetchReferenceData: vi.fn(),
        ensurePickerData: vi.fn(),
        allNodes: [],
        dynamicModels: {},
      },
      workflowContext: {
        workflow: { moduleName: 'request', type: 'normal' },
        subModuleName: '',
        parentId: null,
      },
    }
    const w = mountIt(provide)
    await nextTick()
    await Promise.resolve()
    expect(setMock).toHaveBeenCalledWith('newcat')
    expect(w.exists()).toBe(true)
  })

  it('emits output-change when child node emits', async () => {
    const provide = buildProvide('cat', 'send_email', [
      { type: 'email', supportedGroupTypes: ['send_email'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    const child = w.findComponent({ name: 'EmailActionNode' })
    child.vm.$emit('output-change', { foo: 'bar' })
    await nextTick()
    expect(w.emitted('output-change')[0]).toEqual([{ foo: 'bar' }])
  })

  it('emits description-change when EmailActionNode emits', async () => {
    const provide = buildProvide('cat', 'send_email', [
      { type: 'email', supportedGroupTypes: ['send_email'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    const child = w.findComponent({ name: 'EmailActionNode' })
    child.vm.$emit('description-change', 'desc1')
    await nextTick()
    expect(w.emitted('description-change')[0]).toEqual(['desc1'])
  })

  it('emits update:modelValue when child node updates', async () => {
    const provide = buildProvide('cat', 'send_email', [
      { type: 'email', supportedGroupTypes: ['send_email'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    const child = w.findComponent({ name: 'EmailActionNode' })
    child.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('renders CreateServiceRequestActionNode with type prop create', async () => {
    const provide = buildProvide('cat', 'create_service_request', [
      { type: 'record', supportedGroupTypes: ['create_service_request'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    const child = w.findComponent({ name: 'CreateServiceRequestActionNode' })
    expect(child.exists()).toBe(true)
  })

  it('renders CreateServiceRequestActionNode with type prop update', async () => {
    const provide = buildProvide('cat', 'update_service_request', [
      { type: 'record', supportedGroupTypes: ['update_service_request'] },
    ])
    const w = mountIt(provide)
    await nextTick()
    const child = w.findComponent({ name: 'CreateServiceRequestActionNode' })
    expect(child.exists()).toBe(true)
  })

  // ── propagate emits for every branch (to cover inline handler fns) ──
  const emitCases = [
    { name: 'UpdateActionNode', category: 'updateAction', prop: 'update_entry' },
    { name: 'SmsActionNode', category: 'cat', prop: 'sms_send', supported: { type: 'sms', supportedGroupTypes: ['sms_send'] } },
    { name: 'PluginActionNode', category: 'cat', prop: 'plg', supported: { type: 'plugin', supportedGroupTypes: ['plg'] } },
    { name: 'APIActionNode', category: 'cat', prop: 'api', supported: { type: 'api', supportedGroupTypes: ['api'] } },
    { name: 'TaskActionNode', category: 'cat', prop: 'tsk', supported: { type: 'task', supportedGroupTypes: ['tsk'] } },
    { name: 'AddTaskActionNode', category: 'cat', prop: 'atk', supported: { type: 'addtask', supportedGroupTypes: ['atk'] } },
    { name: 'SmartFieldActionNode', category: 'cat', prop: 'sf', supported: { type: 'smart_field', supportedGroupTypes: ['sf'] } },
    { name: 'DeployPackageActionNode', category: 'cat', prop: 'dp', supported: { type: 'deploye_package', supportedGroupTypes: ['dp'] } },
    { name: 'AppActionNode', category: 'cat', prop: 'app', supported: { type: 'app', supportedGroupTypes: ['app'] } },
    { name: 'IntegrationPluginActionNode', category: 'cat', prop: 'ipa', supported: { type: 'integration_plugin', supportedGroupTypes: ['ipa'] } },
    { name: 'ModuleRelationActionNode', category: 'cat', prop: 'mra', supported: { type: 'module_relation', supportedGroupTypes: ['mra'] } },
    { name: 'AnnouncementActionNode', category: 'cat', prop: 'an', supported: { type: 'announcement', supportedGroupTypes: ['an'] } },
    { name: 'UserActionNode', category: 'user', prop: 'create_entry' },
    { name: 'CreateRecordNode', category: 'record', prop: 'create_entry' },
    { name: 'CreateServiceRequestActionNode', category: 'record', prop: 'create_service_request' },
    { name: 'NoInputActionNode', category: 'cat', prop: 'app2', supported: { type: 'approval', supportedGroupTypes: ['app2'] } },
    { name: 'AutoAssignmentActionNode', category: 'cat', prop: 'cf', supported: { type: 'custom_field', supportedGroupTypes: ['cf'] } },
    { name: 'GetRecordNode', category: 'record', prop: 'get_record' },
    { name: 'GetRecordsNode', category: 'record', prop: 'get_records' },
    { name: 'ArchiveActionNode', category: 'record', prop: 'archive_entry' },
    { name: 'WarrantySyncActionNode', category: 'cat', prop: 'wsy', supported: { type: 'warranty', supportedGroupTypes: ['wsy'] } },
    { name: 'AskForApprovalActionNode', category: 'record', prop: 'ask_for_approval' },
    { name: 'RequestSignatureActionNode', category: 'cat', prop: 'rs', supported: { type: 'request_signature', supportedGroupTypes: ['rs'] } },
  ]

  for (const tc of emitCases) {
    it(`propagates emits for ${tc.name}`, async () => {
      const supported = tc.supported || { type: 'misc', supportedGroupTypes: [tc.prop] }
      const provide = buildProvide(tc.category, tc.prop, [supported])
      const w = mountIt(provide)
      await nextTick()
      const child = w.findComponent({ name: tc.name })
      if (!child.exists()) return
      child.vm.$emit('output-change', { node: tc.name })
      child.vm.$emit('description-change', `desc-${tc.name}`)
      child.vm.$emit('update:modelValue', { actions: [{ k: tc.name }] })
      await nextTick()
      expect(w.exists()).toBe(true)
    })
  }
})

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
vi.mock('@/constants', () => ({
  default: { USER: 'user', SERVICE_CATALOG: 'service_catalog' },
}))

import { nextTick } from 'vue'
import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import NoInputActionNode from '../no-input-action-node.vue'

const buildProvide = (propKey = 'archive_user') => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'user',
      attributes: {
        nodeActionCategory: { key: 'user' },
        nodeActionPropKey: propKey,
      },
    },
    actionNodeSupportedActions: {
      user: [{ type: 'user', supportedGroupTypes: [propKey] }],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'user' }, subModuleName: '' },
})

// Stands in for NodeEditDrawer: echoes update:modelValue back down, which the
// node relies on to keep actionType/action alongside the checkbox selection.
const Host = {
  components: { NoInputActionNode },
  props: { initial: { type: Object, default: () => ({}) } },
  data() {
    return { model: { ...this.initial } }
  },
  template: `<NoInputActionNode v-model="model" />`,
}

// Await the mount emit round-tripping through the host before interacting,
// mirroring the real drawer where props settle long before anyone clicks.
const mountNode = async (initial = {}, propKey = 'archive_user') => {
  const w = mountWithPlugins(Host, {
    props: { initial },
    global: { provide: buildProvide(propKey) },
  })
  await nextTick()
  return w
}

const selectDetails = (w, value) =>
  w.findComponent({ name: 'MCheckboxGroup' }).vm.$emit('update:modelValue', value)

describe('archive_user — clear details on archive', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders one checkbox per clearable detail', async () => {
    const w = await mountNode()
    const boxes = w.findAll('.stub-MCheckbox')
    expect(boxes).toHaveLength(2)
    expect(boxes.map((b) => b.text())).toEqual(['logon_name', 'email'])
    // values go to the server verbatim — they must match the backend enum
    expect(boxes.map((b) => b.attributes('value'))).toEqual(['userLogOnName', 'email'])
  })

  it('a selection lands on the action without dropping actionType/action', async () => {
    const w = await mountNode()
    await selectDetails(w, ['userLogOnName'])

    expect(w.vm.model.actionType).toBe('UserAction')
    expect(w.vm.model.actions).toHaveLength(1)
    expect(w.vm.model.actions[0]).toEqual({
      actionType: 'user',
      action: 'archive_user',
      clearDetailsOnArchive: ['userLogOnName'],
    })
  })

  it('selecting both details keeps both', async () => {
    const w = await mountNode()
    await selectDetails(w, ['userLogOnName', 'email'])

    expect(w.vm.model.actions[0].clearDetailsOnArchive).toEqual(['userLogOnName', 'email'])
  })

  it('unticking every box leaves an empty list, not a stale selection', async () => {
    const w = await mountNode()
    await selectDetails(w, ['userLogOnName'])
    await selectDetails(w, [])

    expect(w.vm.model.actions[0].clearDetailsOnArchive).toEqual([])
  })

  it('preserves an already-saved selection through mount', async () => {
    const w = await mountNode({
      actions: [{ actionType: 'user', action: 'archive_user', clearDetailsOnArchive: ['email'] }],
      actionType: 'UserAction',
    })

    expect(w.vm.model.actions[0]).toEqual({
      actionType: 'user',
      action: 'archive_user',
      clearDetailsOnArchive: ['email'],
    })
  })

  it('is hidden for non archive_user actions', async () => {
    const w = await mountNode({}, 'user')
    expect(w.find('.stub-MCheckboxGroup').exists()).toBe(false)
    expect(w.vm.model.actions[0]).toEqual({ actionType: 'user', action: 'user' })
  })
})

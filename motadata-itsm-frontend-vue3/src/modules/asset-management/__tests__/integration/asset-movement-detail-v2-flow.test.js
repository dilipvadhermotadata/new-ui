/**
 * Test type: Integration
 * Covers: asset-movement-detail.vue driving its real V2 shell, header, sidebar and
 * field table against a seeded status store — the flows the legacy page offered.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: () => ({ href: '/x' }) }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'list' })),
    getRoute: vi.fn((name, opts) => ({ name, ...opts })),
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => ({ name: 'list' })) }),
}))
const getMovementApi = vi.fn()
const updateMovementApi = vi.fn((data) => Promise.resolve(data))
vi.mock('@/modules/asset-management/api/asset-movement-api.js', () => ({
  getMovementApi: (...a) => getMovementApi(...a),
  updateMovementApi: (...a) => updateMovementApi(...a),
}))
// Tab bodies are lazy and out of scope here; the shell's wiring is what is tested.
vi.mock('@/modules/asset-management/components/asset-movement-detail/action-menu.vue', () => ({
  default: {
    name: 'ActionMenu',
    props: ['requestedStatusId', 'completedStatusId', 'cancelledStatusId', 'transferStage'],
    template: '<div class="action-menu" />',
  },
}))

import { useStatusStore } from '@/state/status'
import AssetMovementDetail from '@/modules/asset-management/components/asset-movement-detail.vue'

// One status list for every movement type, as the server sends it.
const STATUSES = [
  { id: 1, name: 'In Draft', systemName: 'In Draft', stage: 'request_transfer' },
  { id: 2, name: 'Requested', systemName: 'Requested', stage: 'request_transfer' },
  { id: 3, name: 'Pending', stage: 'transfer_approval' },
  { id: 4, name: 'In Progress', stage: 'initiate_transfer', color: '#0a0' },
  { id: 5, name: 'Initiated', stage: 'initiate_transfer' },
  { id: 6, name: 'Received', systemName: 'Received', stage: 'receive_transfer' },
  { id: 9, name: 'Ready', stage: 'complete' },
  { id: 7, name: 'Completed', systemName: 'Completed', stage: 'complete' },
  { id: 8, name: 'Cancelled', systemName: 'Cancelled' },
  { id: 10, name: 'Rejected' },
]

const FlotoContentLoader = { template: '<div><slot /></div>' }
// The edit action lives in a tooltip trigger; the global stub renders only the default slot.
const MTooltip = { template: '<div><slot name="trigger" /><slot /></div>' }

async function open(movement, props = {}) {
  getMovementApi.mockResolvedValue({ id: 1, name: 'AM-1', ...movement })
  const wrapper = mount(AssetMovementDetail, {
    props: { resourceId: 1, moduleName: 'asset_movement', ...props },
    global: { stubs: { FlotoContentLoader, MTooltip } },
  })
  await flushPromises()
  return wrapper
}

const header = (w) => w.findComponent({ name: 'AssetMovementDetailHeaderV2' })
const headerPicker = (w) => header(w).findComponent({ name: 'FlotoStatusPicker' })
const fieldRow = (w, label) =>
  w.findAllComponents({ name: 'PinnableFieldRow' }).find((r) => r.props('label') === label)
const setup = (w) => w.vm.$.setupState

describe('Asset movement detail V2 — transfer workflow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    const store = useStatusStore()
    store.statuses = { asset_movement: STATUSES }
    store.fetch = vi.fn()
  })

  it("shows the stage bar at the transfer's stage and a stage-scoped status control", async () => {
    const w = await open({
      movementType: 'asset_transfer',
      statusId: 4,
      returnableType: 'permanent_transfer',
    })
    const stepper = w.findComponent({ name: 'DetailStageStepper' })
    expect(stepper.props('currentKey')).toBe('initiate_transfer')
    expect(stepper.props('stages').map((s) => s.key)).toEqual([
      'request_transfer',
      'transfer_approval',
      'initiate_transfer',
      'receive_transfer',
      'complete',
    ])
    expect(headerPicker(w).attributes('stage')).toBe('initiate_transfer')
    expect(header(w).vm.$.setupState.statusLabel).toBe('status_stage_name')
  })

  it('walks the return leg for a temporary transfer', async () => {
    const w = await open({
      movementType: 'asset_transfer',
      statusId: 4,
      returnableType: 'temporary_transfer',
    })
    const keys = w
      .findComponent({ name: 'DetailStageStepper' })
      .props('stages')
      .map((s) => s.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'request_return',
        'return_approval',
        'initiate_return',
        'receive_return',
      ])
    )
  })

  it('moves within a stage from the header at once, and reloads the movement', async () => {
    const w = await open({ movementType: 'asset_transfer', statusId: 5 })
    getMovementApi.mockClear()
    headerPicker(w).vm.$emit('update:model-value', 4)
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, statusId: 4 })
    expect(getMovementApi).toHaveBeenCalledTimes(1)
  })

  it('confirms before the stage-closing status, from the header', async () => {
    const w = await open({ movementType: 'asset_transfer', statusId: 4 })
    headerPicker(w).vm.$emit('update:model-value', 5)
    await flushPromises()
    expect(updateMovementApi).not.toHaveBeenCalled()
    expect(setup(w).showConfirmMoveStageModal).toBe(true)
    await setup(w).handleConfirmMoveStage()
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, statusId: 5 })
  })

  it('applies the same stage rule to the sidebar status field', async () => {
    const w = await open({ movementType: 'asset_transfer', statusId: 4 })
    const row = fieldRow(w, 'status')
    expect(row.props('component')).toBe('FlotoStatusPicker')
    expect(row.props('componentProps').stage).toBe('initiate_transfer')
    row.props('componentProps')['onUpdate:modelValue'](5)
    await flushPromises()
    expect(updateMovementApi).not.toHaveBeenCalled()
    expect(setup(w).showConfirmMoveStageModal).toBe(true)
  })

  it('hides the status control while approvals drive the stage', async () => {
    const w = await open({ movementType: 'asset_transfer', statusId: 3, approvalStatus: 'pending' })
    expect(headerPicker(w).exists()).toBe(false)
    expect(fieldRow(w, 'status').props('component').name).toBe('ReadonlyDotValue')
  })

  it('locks a completed transfer: no status control, no edit, read-only fields', async () => {
    const w = await open({
      movementType: 'asset_transfer',
      statusId: 7,
      fromLocation: 1,
      toLocation: 2,
    })
    expect(headerPicker(w).exists()).toBe(false)
    expect(header(w).findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    expect(fieldRow(w, 'to_location').props('componentProps').disabled).toBe(true)
  })

  it('offers Complete once the transfer reaches the complete stage, and not after', async () => {
    const before = await open({ movementType: 'asset_transfer', statusId: 6 })
    expect(before.find('#complete-btn').exists()).toBe(false)
    const ready = await open({ movementType: 'asset_transfer', statusId: 9 })
    expect(ready.find('#complete-btn').exists()).toBe(true)
    const done = await open({ movementType: 'asset_transfer', statusId: 7 })
    expect(done.find('#complete-btn').exists()).toBe(false)
  })

  it('opens the transfer "from" side only in draft and its "to" side until received', async () => {
    const draft = await open({
      movementType: 'asset_transfer',
      statusId: 1,
      fromLocation: 1,
      toLocation: 2,
      fromDepartment: 3,
      toDepartment: 4,
    })
    expect(fieldRow(draft, 'from_location').props('componentProps').disabled).toBe(false)
    expect(fieldRow(draft, 'to_department').props('componentProps').disabled).toBe(false)
    const received = await open({
      movementType: 'asset_transfer',
      statusId: 6,
      fromLocation: 1,
      toLocation: 2,
    })
    expect(fieldRow(received, 'from_location').props('componentProps').disabled).toBe(true)
    expect(fieldRow(received, 'to_location').props('componentProps').disabled).toBe(true)
  })

  it('saves a sidebar location edit through the movement update', async () => {
    const w = await open({
      movementType: 'asset_transfer',
      statusId: 1,
      fromLocation: 1,
      toLocation: 2,
    })
    fieldRow(w, 'to_location').props('componentProps')['onUpdate:modelValue'](9)
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, toLocation: 9 })
  })

  it('unlocks edit only for a draft or a referred-back transfer', async () => {
    const draft = await open({ movementType: 'asset_transfer', statusId: 1 })
    expect(header(draft).findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
    const sent = await open({ movementType: 'asset_transfer', statusId: 2 })
    expect(header(sent).findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    const referredBack = await open({
      movementType: 'asset_transfer',
      statusId: 3,
      approvalStatus: 'referred_back',
    })
    expect(header(referredBack).findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
  })

  // Legacy read an unknown stage as the workflow's start, never as "every status".
  it('scopes the picker to Request Transfer when the status has no stage', async () => {
    const w = await open({ movementType: 'asset_transfer', statusId: 10 })
    expect(headerPicker(w).attributes('stage')).toBe('request_transfer')
    expect(w.findComponent({ name: 'DetailStageStepper' }).props('currentKey')).toBe(
      'request_transfer'
    )
  })

  it('selects the stage status a rejected transfer came from', async () => {
    const w = await open({ movementType: 'asset_transfer', statusId: 10, prevStatusId: 4 })
    expect(headerPicker(w).attributes('stage')).toBe('initiate_transfer')
    expect(fieldRow(w, 'status').props('componentProps').modelValue).toBe(4)
  })

  it('keeps the time on the expected return date', async () => {
    const w = await open({
      movementType: 'asset_transfer',
      statusId: 4,
      returnableType: 'temporary_transfer',
    })
    expect(fieldRow(w, 'expected_return_date').props('componentProps').showTime).toBeUndefined()
  })
})

describe('Asset movement detail V2 — repair movements', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    const store = useStatusStore()
    store.statuses = { asset_movement: STATUSES }
    store.fetch = vi.fn()
  })

  it('has no stage bar and no status picker; status reads in the sidebar', async () => {
    const w = await open({
      movementType: 'send_to_repair',
      statusId: 2,
      approvalStatus: 'approved',
    })
    expect(w.findComponent({ name: 'DetailStageStepper' }).exists()).toBe(false)
    expect(headerPicker(w).exists()).toBe(false)
    expect(fieldRow(w, 'status').props('componentProps').text).toBe('Requested')
  })

  it('completes an approved repair through the confirmation', async () => {
    const w = await open({
      movementType: 'send_to_repair',
      statusId: 2,
      approvalStatus: 'approved',
    })
    await w.find('#complete-btn').trigger('click')
    await flushPromises()
    expect(updateMovementApi).not.toHaveBeenCalled()
    const modal = w.findComponent({ name: 'ConfirmCloseModal' })
    modal.vm.$emit('confirm')
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, statusId: 7 })
  })

  it('hides Complete until the repair is approved', async () => {
    const w = await open({ movementType: 'send_to_repair', statusId: 2, approvalStatus: 'pending' })
    expect(w.find('#complete-btn').exists()).toBe(false)
  })

  it('hands the action menu the resolved status ids', async () => {
    const w = await open({
      movementType: 'send_to_repair',
      statusId: 2,
      approvalStatus: 'approved',
    })
    expect(w.findComponent({ name: 'ActionMenu' }).props()).toMatchObject({
      requestedStatusId: 2,
      completedStatusId: 7,
      cancelledStatusId: 8,
    })
  })

  it('shows the remark and its author like a ticket description', async () => {
    const w = await open({
      movementType: 'send_to_repair',
      statusId: 2,
      remark: '<p>Screen cracked</p>',
      createdById: 5,
      fileAttachments: [{ refFileName: 'a' }],
    })
    expect(w.find('.dv2-desc-text').html()).toContain('Screen cracked')
    expect(w.find('.dv2-desc-attachments').text()).toBe('1')
  })

  it('keeps the Assets, Vendor and Audit tabs, with Approvals once asked', async () => {
    const w = await open({ movementType: 'send_to_repair', statusId: 2, approvalStatus: 'pending' })
    const tabs = w.findComponent({ name: 'AssetMovementDetailV2' }).props('allowedTabs')
    expect(tabs.map((t) => t.id)).toEqual(['assets', 'vendor', 'approval', 'activity'])
  })
})

describe('Asset movement detail V2 — approval screen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    const store = useStatusStore()
    store.statuses = { asset_movement: STATUSES }
    store.fetch = vi.fn()
  })

  it('lets the approval screen own the tabs, with no status control or edit', async () => {
    getMovementApi.mockResolvedValue({ id: 1, movementType: 'asset_transfer', statusId: 4 })
    const w = mount(AssetMovementDetail, {
      props: {
        resourceId: 1,
        moduleName: 'asset_movement',
        isApproval: true,
        disabled: true,
        approval: { createdById: 3 },
      },
      slots: { default: '<div class="approval-tabs" />' },
      global: { stubs: { FlotoContentLoader, MTooltip } },
    })
    await flushPromises()
    expect(w.find('.approval-tabs').exists()).toBe(true)
    expect(w.find('.detail-v2-tab-bar').exists()).toBe(false)
    expect(headerPicker(w).exists()).toBe(false)
    expect(header(w).findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    expect(w.text()).toContain('approval_requester')
  })

  it('emits the loaded movement for the approval host', async () => {
    const w = await open(
      { movementType: 'send_to_repair', statusId: 2 },
      { approvalAskOnStatusId: 3 }
    )
    expect(w.emitted('resource')[0][0]).toMatchObject({ id: 1, approvalAskOnStatusId: 3 })
  })
})

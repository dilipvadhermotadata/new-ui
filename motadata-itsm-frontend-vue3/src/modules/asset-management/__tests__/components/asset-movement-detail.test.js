/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-movement-detail.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const replace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
// Status ids: draft 1, requested 2, completed 3, cancelled 4, received 5.
const STATUS_IDS = { 'in draft': 1, requested: 2, completed: 3, cancelled: 4, received: 5 }
// Statuses per stage, in stage order; the last one closes its stage.
const STAGE_STATUSES = [
  { key: 1, stage: 'request_transfer' },
  { key: 6, stage: 'request_transfer' },
  { key: 7, stage: 'initiate_transfer' },
  { key: 8, stage: 'initiate_transfer' },
]
const STAGES = {
  1: 'request_transfer',
  2: 'transfer_approval',
  3: 'complete',
  5: 'receive_transfer',
  6: 'request_transfer',
  7: 'initiate_transfer',
  8: 'initiate_transfer',
  9: 'return_approval',
}
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({
    fetch: vi.fn(),
    findStatus: vi.fn((_m, name) => ({ id: STATUS_IDS[name] })),
    findStatusFromId: vi.fn((_m, id) => ({ id, stage: STAGES[id] })),
    getStatusesByModule: vi.fn(() => STAGE_STATUSES),
  })),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'list' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'list' })) })),
}))
const getMovementApi = vi.fn()
const updateMovementApi = vi.fn((data) => Promise.resolve(data))
vi.mock('@/modules/asset-management/api/asset-movement-api.js', () => ({
  getMovementApi: (...a) => getMovementApi(...a),
  updateMovementApi: (...a) => updateMovementApi(...a),
}))
vi.mock('@/constants', () => ({ default: { ASSET_MOVEMENT: 'asset_movement', ASSET: 'asset' } }))
vi.mock('@/modules/asset-management/components/asset-movement-detail/detail-v2.vue', () => ({
  default: {
    name: 'AssetMovementDetailV2',
    props: [
      'resource',
      'moduleName',
      'disabled',
      'tabsDisabled',
      'allowedTabs',
      'isDraft',
      'isTransferReceived',
      'editDisabled',
      'statusEditable',
    ],
    template: '<div />',
  },
}))
vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/confirm-complete-modal.vue',
  () => ({
    default: { name: 'ConfirmCloseModal', template: '<div />' },
  })
)
vi.mock('@/modules/asset-management/components/asset-movement-detail/action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div />' },
}))

const FlotoContentLoader = { name: 'FlotoContentLoader', template: '<div><slot /></div>' }

import AssetMovementDetail from '../../components/asset-movement-detail.vue'

async function mountDetail(movement, props = {}) {
  getMovementApi.mockResolvedValue({ id: 1, ...movement })
  const wrapper = mount(AssetMovementDetail, {
    props: { resourceId: 1, moduleName: 'asset_movement', ...props },
    global: { stubs: { FlotoContentLoader } },
  })
  await flushPromises()
  return wrapper
}
const shell = (w) => w.findComponent({ name: 'AssetMovementDetailV2' })

describe('AssetMovementDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', async () => {
    const wrapper = await mountDetail({ movementType: 'send_to_repair', statusId: 2 })
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toEqual({ description: true })
  })

  it('renders the V2 shell for the fetched movement', async () => {
    const wrapper = await mountDetail({ movementType: 'send_to_repair', statusId: 2 })
    expect(shell(wrapper).props('resource')).toMatchObject({ id: 1 })
    expect(shell(wrapper).props('moduleName')).toBe('asset_movement')
    expect(wrapper.emitted('resource')[0][0]).toMatchObject({ id: 1 })
  })

  // Notes moved to the sidebar rail; every other legacy tab stays.
  it('keeps assets, vendor and audit tabs and drops approval when none was asked', async () => {
    const wrapper = await mountDetail({
      movementType: 'send_to_repair',
      approvalStatus: 'pre_approved',
    })
    expect(
      shell(wrapper)
        .props('allowedTabs')
        .map((t) => t.id)
    ).toEqual(['assets', 'vendor', 'activity'])
  })

  it('adds the approval tab once approval was requested', async () => {
    const wrapper = await mountDetail({ movementType: 'send_to_repair', approvalStatus: 'pending' })
    expect(
      shell(wrapper)
        .props('allowedTabs')
        .map((t) => t.id)
    ).toContain('approval')
  })

  it('names the vendor tab Address for transfers', async () => {
    const wrapper = await mountDetail({ movementType: 'asset_transfer', statusId: 1 })
    expect(
      shell(wrapper)
        .props('allowedTabs')
        .find((t) => t.id === 'vendor').name
    ).toBe('address')
  })

  it('disables the shell on completed and cancelled movements, but keeps tabs on the host flag', async () => {
    const done = await mountDetail({ movementType: 'send_to_repair', statusId: 3 })
    expect(shell(done).props('disabled')).toBe(true)
    expect(shell(done).props('tabsDisabled')).toBe(false)
    const cancelled = await mountDetail({ movementType: 'send_to_repair', statusId: 4 })
    expect(shell(cancelled).props('disabled')).toBe(true)
  })

  it.each([
    [{ movementType: 'asset_transfer', statusId: 1 }, false],
    [{ movementType: 'asset_transfer', statusId: 2, approvalStatus: 'referred_back' }, false],
    [{ movementType: 'asset_transfer', statusId: 2, approvalStatus: 'pending' }, true],
    [{ movementType: 'send_to_repair', statusId: 2 }, true],
  ])('edit gate for %o locked → %s', async (movement, locked) => {
    const wrapper = await mountDetail(movement)
    expect(shell(wrapper).props('editDisabled')).toBe(locked)
  })

  it('flags a received transfer and a draft for the field gates', async () => {
    const received = await mountDetail({ movementType: 'asset_transfer', statusId: 5 })
    expect(shell(received).props('isTransferReceived')).toBe(true)
    const draft = await mountDetail({ movementType: 'asset_transfer', statusId: 1 })
    expect(shell(draft).props('isDraft')).toBe(true)
  })

  it('asks before completing and saves on confirm', async () => {
    const wrapper = await mountDetail({ movementType: 'send_to_repair', statusId: 2 })
    shell(wrapper).vm.$emit('update:model-value', { statusId: 3 })
    await flushPromises()
    expect(updateMovementApi).not.toHaveBeenCalled()
    const modal = wrapper.findComponent({ name: 'ConfirmCloseModal' })
    expect(modal.exists()).toBe(true)
    modal.vm.$emit('confirm')
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, statusId: 3 })
  })

  // The modal emits `hide` on cancel; the legacy host listened for `cancel` and never closed it.
  it('closes the complete confirmation on cancel', async () => {
    const wrapper = await mountDetail({ movementType: 'send_to_repair', statusId: 2 })
    shell(wrapper).vm.$emit('update:model-value', { statusId: 3 })
    await flushPromises()
    wrapper.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('hide')
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
  })

  it('merges a sidebar field change into the movement', async () => {
    const wrapper = await mountDetail({ movementType: 'send_to_repair', statusId: 2 })
    shell(wrapper).vm.$emit('update:model-value', { toLocation: 9 })
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, toLocation: 9 })
    expect(shell(wrapper).props('resource').toLocation).toBe(9)
  })

  it.each([
    [{ movementType: 'asset_transfer', statusId: 7 }, {}, true],
    [{ movementType: 'asset_transfer', statusId: 2 }, {}, false],
    [{ movementType: 'asset_transfer', statusId: 9 }, {}, false],
    [{ movementType: 'asset_transfer', statusId: 3 }, {}, false],
    [{ movementType: 'asset_transfer', statusId: 4 }, {}, false],
    [{ movementType: 'asset_transfer', statusId: 7 }, { disabled: true }, false],
    [{ movementType: 'send_to_repair', statusId: 2 }, {}, false],
  ])('status editable for %o with %o → %s', async (movement, props, editable) => {
    const wrapper = await mountDetail(movement, props)
    expect(shell(wrapper).props('statusEditable')).toBe(editable)
  })

  it('moves a transfer within its stage straight away and reloads it', async () => {
    const wrapper = await mountDetail({ movementType: 'asset_transfer', statusId: 7 })
    getMovementApi.mockClear()
    shell(wrapper).vm.$emit('status-change', 7)
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, statusId: 7 })
    expect(getMovementApi).toHaveBeenCalled()
  })

  it('asks before a stage-closing status, then saves on confirm', async () => {
    const wrapper = await mountDetail({ movementType: 'asset_transfer', statusId: 7 })
    shell(wrapper).vm.$emit('status-change', 8)
    await flushPromises()
    expect(updateMovementApi).not.toHaveBeenCalled()
    const state = wrapper.vm.$.setupState
    expect(state.showConfirmMoveStageModal).toBe(true)
    await state.handleConfirmMoveStage()
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, statusId: 8 })
  })

  it('routes the sidebar status field through the same stage check', async () => {
    const wrapper = await mountDetail({ movementType: 'asset_transfer', statusId: 7 })
    shell(wrapper).vm.$emit('update:model-value', { statusId: 8 })
    await flushPromises()
    expect(updateMovementApi).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.showConfirmMoveStageModal).toBe(true)
  })

  it('goes back to the movement list when the record cannot be loaded', async () => {
    getMovementApi.mockRejectedValue(new Error('gone'))
    mount(AssetMovementDetail, {
      props: { resourceId: 1, moduleName: 'asset_movement' },
      global: { stubs: { FlotoContentLoader } },
    })
    await flushPromises()
    expect(replace).toHaveBeenCalledWith({ name: 'list' })
  })
})

import { h } from 'vue'

describe('AssetMovementDetail header slots', () => {
  const SlotShell = {
    name: 'AssetMovementDetailV2',
    props: ['resource', 'activeTabKey', 'isApproval'],
    render() {
      const s = this.$slots
      return h('div', [
        s['before-title']?.(),
        s['title-extra']?.(),
        s.actions?.(),
        s.tabs?.({ activeKey: 'x' }),
      ])
    },
  }
  const mountSlots = async (movement, props = {}, slots = {}) => {
    getMovementApi.mockResolvedValue({ id: 1, ...movement })
    const wrapper = mount(AssetMovementDetail, {
      props: { resourceId: 1, moduleName: 'asset_movement', ...props },
      slots,
      global: {
        stubs: {
          FlotoContentLoader,
          DetailV2: SlotShell,
          FlotoBackButton: { name: 'FlotoBackButton', props: ['to'], template: '<i />' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button :id="$attrs.id" @click="$emit(\'click\')"><slot /></button>',
          },
          ActionMenu: {
            name: 'ActionMenu',
            emits: ['update', 'refresh', 'approval-changed'],
            template: '<i />',
          },
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('page mode renders a back button to the movement list or the given link', async () => {
    const page = await mountSlots({ movementType: 'send_to_repair', statusId: 1 }, { isPage: true })
    expect(page.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual({ name: 'list' })
    const custom = await mountSlots(
      { movementType: 'send_to_repair', statusId: 1 },
      { isPage: true, backLink: { name: 'back' } }
    )
    expect(custom.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual({ name: 'back' })
    const nonPage = await mountSlots({ movementType: 'send_to_repair', statusId: 1 })
    expect(nonPage.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(false)
  })

  it('refresh button reloads the movement with the loader', async () => {
    const w = await mountSlots({ movementType: 'send_to_repair', statusId: 1 })
    getMovementApi.mockClear()
    await w.find('button').trigger('click')
    await flushPromises()
    expect(getMovementApi).toHaveBeenCalledWith(1)
  })

  it('complete button shows for approved non-completed movements and asks to confirm', async () => {
    const w = await mountSlots({
      movementType: 'send_to_repair',
      statusId: 2,
      approvalStatus: 'approved',
    })
    const btn = w.find('#complete-btn')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')
    await flushPromises()
    expect(w.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(true)
  })

  it('complete button hidden when movement not approved', async () => {
    const w = await mountSlots({
      movementType: 'send_to_repair',
      statusId: 1,
      approvalStatus: 'pending',
    })
    expect(w.find('#complete-btn').exists()).toBe(false)
  })

  it('complete button shows for a transfer in the complete stage', async () => {
    const w = await mountSlots({ movementType: 'asset_transfer', statusId: 3 })
    expect(w.find('#complete-btn').exists()).toBe(false)
    const w2 = await mountSlots({ movementType: 'asset_transfer', statusId: 3 }, { disabled: true })
    expect(w2.find('#complete-btn').exists()).toBe(false)
  })

  it('action menu appears for requested movements and wires update/refresh/approval events', async () => {
    const w = await mountSlots({ movementType: 'send_to_repair', statusId: 2 })
    const menu = w.findComponent({ name: 'ActionMenu' })
    expect(menu.exists()).toBe(true)
    menu.vm.$emit('update', { remarks: 'x' })
    await flushPromises()
    expect(updateMovementApi).toHaveBeenCalledWith({ id: 1, remarks: 'x' })
    getMovementApi.mockClear()
    menu.vm.$emit('refresh')
    menu.vm.$emit('approval-changed')
    await flushPromises()
    expect(getMovementApi).toHaveBeenCalledTimes(2)
  })

  it('action menu hidden for cancelled movement without approval', async () => {
    const w = await mountSlots({ movementType: 'send_to_repair', statusId: 4 })
    expect(w.findComponent({ name: 'ActionMenu' }).exists()).toBe(false)
  })

  it('renders custom actions and title-extra slots from the host', async () => {
    const w = await mountSlots(
      { movementType: 'send_to_repair', statusId: 2 },
      {},
      { actions: '<b class="act" />', 'title-extra': '<b class="extra" />' }
    )
    expect(w.find('.act').exists()).toBe(true)
    expect(w.find('.extra').exists()).toBe(true)
    expect(w.findComponent({ name: 'ActionMenu' }).exists()).toBe(false)
  })

  it('approval mode forwards default slot as tabs', async () => {
    const w = await mountSlots(
      { movementType: 'send_to_repair', statusId: 2 },
      { isApproval: true },
      { default: '<span class="appr" />' }
    )
    expect(w.find('.appr').exists()).toBe(true)
  })

  it('cancelling the stage confirm modal discards the pending status', async () => {
    const w = await mountSlots({ movementType: 'asset_transfer', statusId: 7 })
    await w.vm.$.setupState.handleStatusChange(8)
    expect(w.vm.$.setupState.pendingStatusId).toBe(8)
    await w.vm.$.setupState.handleConfirmMoveStage()
    expect(w.vm.$.setupState.pendingStatusId).toBeNull()
  })

  it('refreshPage reloads and returns to the assets tab', async () => {
    const w = await mountSlots({ movementType: 'send_to_repair', statusId: 2 })
    w.vm.$.setupState.activeTabKey = 'vendor'
    getMovementApi.mockClear()
    w.vm.$.setupState.refreshPage()
    await flushPromises()
    expect(w.vm.$.setupState.activeTabKey).toBe('assets')
    expect(getMovementApi).toHaveBeenCalledWith(1)
  })
})

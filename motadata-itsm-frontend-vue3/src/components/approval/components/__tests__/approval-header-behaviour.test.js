import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { colors } from '@/utils/color'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, n) => (typeof n === 'number' ? `${k}:${n}` : k), tc: (k) => `tc:${k}` }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

const ctl = vi.hoisted(() => ({ stages: null }))
vi.mock('@/state/status/helpers', async () => {
  const { ref } = await import('vue')
  ctl.stages = ref([])
  return { useStatusComputed: () => ({ asset_movementStatus: ctl.stages }) }
})
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'default' } }),
}))

const stageApi = vi.hoisted(() => ({ getApprovalStageInformationApi: vi.fn() }))
vi.mock('../../approval-api', () => stageApi)

const { StatusIconStub, ProgressStub, ConvStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    StatusIconStub: defineComponent({
      name: 'StatusIcon',
      props: ['status'],
      setup: () => () => h('i', { class: 'status-icon' }),
    }),
    ProgressStub: defineComponent({
      name: 'ProgressViewer',
      props: ['modelValue', 'size'],
      setup: () => () => h('i', { class: 'progress' }),
    }),
    ConvStub: defineComponent({
      name: 'ConversationContainerV2',
      props: ['disabled', 'allowedTypes', 'moduleName', 'resourceId', 'compact'],
      setup: () => () => h('div', { class: 'conv' }),
    }),
  }
})
vi.mock('../approval-status-icon.vue', () => ({ __esModule: true, default: StatusIconStub }))
vi.mock('@/components/numeric-slider/progress-viewer.vue', () => ({
  __esModule: true,
  default: ProgressStub,
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  __esModule: true,
  default: ConvStub,
}))

import ApprovalHeader from '../approval-header.vue'

const DrawerStub = defineComponent({
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['update:open'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'drawer' }, [slots.title?.(), slots.subtitle?.(), slots.default?.()]),
})

const APPROVAL = {
  id: 3,
  subject: 'Approve me',
  status: 'pending',
  owner: 8,
  createdAt: 1000,
  activeStage: 1,
  totalStage: 1,
}

let wrappers = []
const mountIt = (approval = {}, props = {}, slots = {}) => {
  const wrapper = mount(ApprovalHeader, {
    props: {
      approval: { ...APPROVAL, ...approval },
      resource: {},
      moduleName: 'request',
      ...props,
    },
    slots,
    global: { stubs: { FlotoDrawer: DrawerStub, MTooltip: slotStub('MTooltip') } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const tags = (w) => w.findAll('.stub-MTag')
const tagWith = (w, text) => tags(w).find((t) => t.text().includes(text))

beforeEach(() => {
  vi.clearAllMocks()
  ctl.stages.value = []
  stageApi.getApprovalStageInformationApi.mockResolvedValue({ id: 30, description: 'Stage desc' })
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('summary', () => {
  it('shows subject, owner and creation time', () => {
    const w = mountIt()
    expect(w.text()).toContain('Approve me')
    expect(w.text()).toContain('dt:1000')
    expect(w.find('.stub-FlotoUserDrawer').attributes('user-id')).toBe('8')
  })

  it('passes the status to the icon', () => {
    expect(mountIt({ status: 'approved' }).findComponent(StatusIconStub).props('status')).toBe(
      'approved'
    )
  })

  it('locks the owner link when disabled', () => {
    expect(
      mountIt({}, { disabled: true }).find('.stub-FlotoUserDrawer').attributes('disabled')
    ).toBe('true')
  })
})

describe('type and movement tags', () => {
  it('names the approval condition for single-stage approvals only', () => {
    expect(tagWith(mountIt({ approvalType: 'all' }), 'all')).toBeTruthy()
    expect(tagWith(mountIt({ approvalType: 'all', totalStage: 2 }), 'all')).toBeUndefined()
    expect(tags(mountIt())).toHaveLength(0)
  })

  it('labels temporary asset transfers with the movement stage', () => {
    ctl.stages.value = [{ key: 4, stage: 'in_transit' }]
    const approval = { refModel: 'asset_movement', approvalAskOnStatusId: 4 }
    const w = mountIt(approval, {
      resource: { returnableType: 'temporary_transfer', movementType: 'asset_transfer' },
    })
    expect(w.text()).toContain('tc:in_transit')
  })

  it.each([
    ['not temporary', { returnableType: 'permanent', movementType: 'asset_transfer' }],
    ['not a transfer', { returnableType: 'temporary_transfer', movementType: 'asset_return' }],
  ])('no movement tag when %s', (_n, resource) => {
    ctl.stages.value = [{ key: 4, stage: 'in_transit' }]
    const w = mountIt({ refModel: 'asset_movement', approvalAskOnStatusId: 4 }, { resource })
    expect(w.text()).not.toContain('tc:in_transit')
  })

  it('no movement tag for other approvals or unknown stages', () => {
    ctl.stages.value = [{ key: 4, stage: 'in_transit' }]
    const resource = { returnableType: 'temporary_transfer', movementType: 'asset_transfer' }
    expect(
      mountIt({ refModel: 'ticket', approvalAskOnStatusId: 4 }, { resource }).text()
    ).not.toContain('in_transit')
    expect(
      mountIt({ refModel: 'asset_movement', approvalAskOnStatusId: 99 }, { resource }).text()
    ).not.toContain('in_transit')
  })
})

describe('re-request', () => {
  it('appears for referred-back approvals and emits when clicked', async () => {
    const w = mountIt({ status: 'referred_back' }, {}, { 'prefix-text': '<i class="pre" />' })
    const tag = tagWith(w, 're_request_approval')
    expect(w.find('.pre').exists()).toBe(true)
    await tag.trigger('click')
    expect(w.emitted('re-request-approval')).toHaveLength(1)
  })

  it('is hidden for other statuses and when read-only', () => {
    expect(tagWith(mountIt({ status: 'pending' }), 're_request_approval')).toBeUndefined()
    expect(
      tagWith(mountIt({ status: 'referred_back' }, { disabled: true }), 're_request_approval')
    ).toBeUndefined()
  })

  it('is tinted by the approval status', () => {
    const style = (w) => tagWith(w, 're_request_approval').attributes('style')
    expect(style(mountIt({ status: 'referred_back' }))).toContain('max-width: 200px')
  })
})

describe('status colour', () => {
  it.each([
    ['pending', colors.orange],
    ['referred_back', colors.orange],
    ['ignored', colors.error],
    ['rejected', colors.error],
    ['approved', colors.success],
    ['pre_approved', colors.success],
    ['something_else', colors['neutral-light']],
  ])('%s uses its status colour', (status, expected) => {
    expect(mountIt({ status }).vm.$.setupState.color).toBe(expected)
  })
})

describe('stage loading and comments', () => {
  it('loads the active stage for the approval', async () => {
    mountIt({ activeStage: 2 })
    await flushPromises()
    expect(stageApi.getApprovalStageInformationApi).toHaveBeenCalledWith(3, 2, {})
  })

  it.each(['change', 'release'])('%s approvals also fetch archived stages', async (moduleName) => {
    mountIt({}, { moduleName })
    await flushPromises()
    expect(stageApi.getApprovalStageInformationApi).toHaveBeenCalledWith(3, 1, { archived: true })
  })

  it('opens the comment drawer from the button and closes it on the drawer event', async () => {
    const w = mountIt()
    await flushPromises()
    expect(w.findComponent(DrawerStub).props('open')).toBe(false)
    await w.find('.stub-MButton').trigger('click')
    expect(w.findComponent(DrawerStub).props('open')).toBe(true)
    w.findComponent(DrawerStub).vm.$emit('update:open', false)
    await flushPromises()
    expect(w.findComponent(DrawerStub).props('open')).toBe(false)
  })

  it('shows the stage description and a comment thread for the stage', async () => {
    const w = mountIt({ subject: 'Sub' }, { disabledConversation: true })
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoRichEditor' }).attributes('model-value')).toBe(
      'Stage desc'
    )
    expect(w.findComponent(ConvStub).props()).toMatchObject({
      resourceId: 30,
      moduleName: 'approval_stage',
      allowedTypes: ['comment_on_approval'],
      disabled: true,
    })
  })

  it('omits the description block when the stage has none', async () => {
    stageApi.getApprovalStageInformationApi.mockResolvedValue({ id: 30 })
    const w = mountIt()
    await flushPromises()
    expect(w.find('.approval-comment-desc').exists()).toBe(false)
    expect(w.findComponent(ConvStub).exists()).toBe(true)
  })

  it('renders no thread until the stage is known', async () => {
    stageApi.getApprovalStageInformationApi.mockReturnValue(new Promise(() => {}))
    const w = mountIt()
    await flushPromises()
    expect(w.findComponent(ConvStub).exists()).toBe(false)
  })

  it('has no comment button for multi-stage approvals or unsaved approvals', () => {
    expect(mountIt({ totalStage: 3 }).find('.stub-MButton').exists()).toBe(false)
    expect(mountIt({ id: undefined }).find('.stub-MButton').exists()).toBe(false)
  })
})

describe('multi-stage progress', () => {
  it('shows the level counter and progress for several stages', () => {
    const w = mountIt({ activeStage: 2, totalStage: 4 })
    expect(w.findComponent(ProgressStub).props('modelValue')).toBe(50)
    expect(w.text()).toContain('2/4')
    expect(w.text()).toContain('level:4')
  })

  it('hides progress for single-stage approvals', () => {
    expect(mountIt().findComponent(ProgressStub).exists()).toBe(false)
  })
})

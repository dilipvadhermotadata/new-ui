import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../approval-api', () => ({
  getApprovalStageInformationApi: vi.fn().mockResolvedValue({
    id: 10,
    subject: 'Stage Subject',
    status: 'pending',
    approvalType: 'unanimous',
    description: 'Desc',
  }),
}))
vi.mock('../approval-status-icon.vue', () => ({
  default: { name: 'StatusIcon', template: '<div />', props: ['status'] },
}))
vi.mock('../approver-list.vue', () => ({
  default: {
    name: 'ApproverList',
    template: '<div />',
    props: ['stage', 'disabled', 'moduleName', 'approvalSettings'],
  },
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: 'default' }),
}))
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: {
    orange: '#f5a623',
    success: '#89c540',
    'neutral-light': '#999',
  },
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', RELEASE: 'release' },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: {
    name: 'ConversationContainerV2',
    props: ['disabled', 'moduleName', 'resourceId'],
    template: '<div class="conversation" />',
  },
}))

import ApprovalStage from '../approval-stage.vue'

describe('ApprovalStage', () => {
  const defaultProps = {
    approvalId: 1,
    stage: 1,
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults showSubject to false', () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    expect(wrapper.props('showSubject')).toBe(false)
  })

  it('defaults disabled to false', () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('starts with loading true', () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('fetches stage info on mount', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => {
      expect(getApprovalStageInformationApi).toHaveBeenCalledWith(1, 1, {})
    })
  })

  it('defaults approvalSettings to an empty object', () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    expect(wrapper.props('approvalSettings')).toEqual({})
  })

  it('forwards approvalSettings to ApproverList', async () => {
    const settings = { noteRequiredToReject: true }
    const wrapper = mount(ApprovalStage, {
      props: { ...defaultProps, approvalSettings: settings },
    })
    await vi.waitFor(() => {
      const list = wrapper.findComponent({ name: 'ApproverList' })
      expect(list.exists()).toBe(true)
      expect(list.props('approvalSettings')).toEqual(settings)
    })
  })

  it('fetches stage info with archived flag for change module', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    mount(ApprovalStage, { props: { ...defaultProps, moduleName: 'change' } })
    await vi.waitFor(() => {
      expect(getApprovalStageInformationApi).toHaveBeenCalledWith(1, 1, { archived: true })
    })
  })

  it('color computed returns orange for pending status', async () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.color).toBe('#f5a623')
  })

  it('color computed returns success for approved status', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    getApprovalStageInformationApi.mockResolvedValueOnce({
      status: 'approved',
      approvalType: 'majority',
    })
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.color).toBe('#89c540')
  })

  it('color computed returns neutral-light for unknown status', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    getApprovalStageInformationApi.mockResolvedValueOnce({
      status: 'rejected',
      approvalType: 'unanimous',
    })
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.color).toBe('#999')
  })

  it('colorType returns success for majority', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    getApprovalStageInformationApi.mockResolvedValueOnce({
      status: 'pending',
      approvalType: 'majority',
    })
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.colorType).toBe('#89c540')
  })

  it('colorType returns neutral-light for unanimous', async () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.colorType).toBe('#999')
  })

  it('currentStyle computed returns style object', async () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.currentStyle).toEqual({})
  })

  it('currentTypeStyle computed returns style object', async () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    expect(wrapper.vm.$.setupState.currentTypeStyle).toEqual({})
  })

  it('handleApprovalActionTaken emits refresh when status changes', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    getApprovalStageInformationApi.mockResolvedValueOnce({
      status: 'approved',
      approvalType: 'unanimous',
    })
    await wrapper.vm.$.setupState.handleApprovalActionTaken()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleApprovalActionTaken does not emit refresh when status same', async () => {
    const { getApprovalStageInformationApi } = await import('../../approval-api')
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
    // Mock returns same status
    getApprovalStageInformationApi.mockResolvedValueOnce({
      status: 'pending',
      approvalType: 'unanimous',
    })
    await wrapper.vm.$.setupState.handleApprovalActionTaken()
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })

  it('showCommentDrawer ref toggles', async () => {
    const wrapper = mount(ApprovalStage, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.showCommentDrawer = true
    expect(state.showCommentDrawer).toBe(true)
  })

  describe('subject header and comment drawer', () => {
    const DrawerStub = {
      name: 'FlotoDrawer',
      props: ['open'],
      emits: ['update:open'],
      template:
        '<div class="drawer"><div class="title"><slot name="title" /></div><div class="subtitle"><slot name="subtitle" /></div><slot /></div>',
    }
    const mountSubject = async (props = {}) => {
      const wrapper = mount(ApprovalStage, {
        props: { ...defaultProps, showSubject: true, ...props },
        global: { stubs: { FlotoDrawer: DrawerStub } },
      })
      await vi.waitFor(() => expect(wrapper.vm.$.setupState.loading).toBe(false))
      return wrapper
    }

    it('renders level, subject, status icon and approval type', async () => {
      const wrapper = await mountSubject()
      expect(wrapper.text()).toContain('level_stage')
      expect(wrapper.text()).toContain('Stage Subject')
      expect(wrapper.text()).toContain('unanimous')
      expect(wrapper.findComponent({ name: 'StatusIcon' }).props('status')).toBe('pending')
    })

    it('renders drawer title, subtitle, description and conversation', async () => {
      const wrapper = await mountSubject()
      expect(wrapper.find('.title').text()).toBe('comment')
      expect(wrapper.find('.subtitle').text()).toBe('Stage Subject')
      expect(wrapper.text()).toContain('description')
      const conv = wrapper.findComponent({ name: 'ConversationContainerV2' })
      expect(conv.props('resourceId')).toBe(10)
      expect(conv.props('moduleName')).toBe('approval_stage')
      expect(conv.props('disabled')).toBe(false)
    })

    it('hides the comment drawer body when disabled', async () => {
      const wrapper = await mountSubject({ disabled: true })
      expect(wrapper.findComponent({ name: 'ConversationContainerV2' }).exists()).toBe(false)
    })

    it('opens the drawer on button click and syncs update:open', async () => {
      const wrapper = await mountSubject()
      const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
      expect(drawer.props('open')).toBe(false)
      await wrapper.findComponent({ name: 'MButton' }).trigger('click')
      expect(drawer.props('open')).toBe(true)
      drawer.vm.$emit('update:open', false)
      await wrapper.vm.$nextTick()
      expect(drawer.props('open')).toBe(false)
    })

    it('re-emits refresh-page from ApproverList and handles action taken', async () => {
      const { getApprovalStageInformationApi } = await import('../../approval-api')
      const wrapper = await mountSubject()
      const list = wrapper.findComponent({ name: 'ApproverList' })
      list.vm.$emit('refresh-page')
      expect(wrapper.emitted('refresh-page')).toHaveLength(1)
      getApprovalStageInformationApi.mockResolvedValueOnce({
        id: 10,
        status: 'approved',
        approvalType: 'unanimous',
      })
      list.vm.$emit('approver-action-taken')
      await vi.waitFor(() => expect(wrapper.emitted('refresh')).toHaveLength(1))
      expect(wrapper.vm.$.setupState.currentStage.status).toBe('approved')
    })
  })
})

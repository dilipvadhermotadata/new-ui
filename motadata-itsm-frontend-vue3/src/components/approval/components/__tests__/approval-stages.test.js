import { nextTick } from 'vue'
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../approval-stage.vue', () => ({
  default: {
    name: 'ApprovalStage',
    template: '<div />',
    props: [
      'approvalId',
      'stage',
      'disabled',
      'hideAction',
      'showSubject',
      'moduleName',
      'approvalSettings',
    ],
  },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, o) => (o?.number ? `${k} ${o.number}` : k) }),
}))
// Portal login is forced TRUE here as a regression guard: hide-action must
// stay decoupled from isPortalLogin (TFS-40392). If it is ever re-coupled,
// the hide-action assertions below will fail.
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { __v_isRef: true, value: true } }),
}))

import ApprovalStages from '../approval-stages.vue'

describe('ApprovalStages', () => {
  const defaultProps = {
    stage: {
      id: 1,
      activeStage: 1,
      totalStage: 3,
      status: 'pending',
      stageStatus: { 1: 'pending', 2: 'pending', 3: 'pending' },
    },
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults disabled to false', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('computes allStages as range from 1 to totalStage', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.allStages).toEqual([1, 2, 3])
  })

  it('initializes currentActiveApprovalStage from props', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.currentActiveApprovalStage).toBe(1)
  })

  it('defaults approvalSettings to an empty object', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    expect(wrapper.props('approvalSettings')).toEqual({})
  })

  it('forwards approvalSettings to ApprovalStage', () => {
    const settings = { noteRequiredToReject: true }
    const wrapper = mount(ApprovalStages, {
      props: { ...defaultProps, approvalSettings: settings },
    })
    const stage = wrapper.findComponent({ name: 'ApprovalStage' })
    expect(stage.props('approvalSettings')).toEqual(settings)
  })

  // TFS-40392 regression — hide-action must track the `disabled` flag only,
  // never the portal-login flag. Coupling it to isPortalLogin hid the
  // Approve / Reject / Refer Back decision icons from a Requester in the
  // Support Portal. The auth mock above reports isPortalLogin = true, so a
  // re-coupled hide-action would surface as `true` here and fail the test.
  it('forwards hide-action as false when the container is enabled (portal-independent)', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    const stage = wrapper.findComponent({ name: 'ApprovalStage' })
    expect(stage.props('hideAction')).toBe(false)
  })

  it('forwards hide-action as true when the container is disabled', () => {
    const wrapper = mount(ApprovalStages, {
      props: { ...defaultProps, disabled: true },
    })
    const stage = wrapper.findComponent({ name: 'ApprovalStage' })
    expect(stage.props('hideAction')).toBe(true)
  })

  it('re-emits refresh and refresh-page from the stage', () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    const stage = wrapper.findComponent({ name: 'ApprovalStage' })
    stage.vm.$emit('refresh')
    stage.vm.$emit('refresh-page')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.emitted('refresh-page')).toHaveLength(1)
  })

  it('switches the displayed stage when the tab bar changes', async () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    const bar = wrapper.findComponent({ name: 'StageTabBar' })
    bar.vm.$emit('update:modelValue', 2)
    await nextTick()
    const stage = wrapper.findComponent({ name: 'ApprovalStage' })
    expect(stage.props('stage')).toBe(2)
    expect(stage.props('disabled')).toBe(true)
    expect(stage.props('showSubject')).toBe(true)
  })

  it('follows activeStage changes from the parent', async () => {
    const wrapper = mount(ApprovalStages, { props: defaultProps })
    await wrapper.setProps({ stage: { ...defaultProps.stage, activeStage: 3 } })
    expect(wrapper.vm.$.setupState.currentActiveApprovalStage).toBe(3)
    expect(wrapper.findComponent({ name: 'ApprovalStage' }).props('stage')).toBe(3)
  })

  it('builds level tabs with done/active/future/locked states', () => {
    const wrapper = mount(ApprovalStages, {
      props: {
        stage: {
          id: 1,
          activeStage: 2,
          totalStage: 4,
          stageStatus: { 2: 'rejected' },
        },
        moduleName: 'request',
      },
    })
    const tabs = wrapper.vm.$.setupState.levelTabs
    expect(tabs.map((x) => x.state)).toEqual(['done', 'active', 'locked', 'locked'])
    expect(tabs.map((x) => x.disabled)).toEqual([false, false, true, true])
    expect(tabs[0].label).toBe('level_number 1')
  })

  it('hides the tab bar for a single-stage approval', () => {
    const wrapper = mount(ApprovalStages, {
      props: { stage: { id: 1, activeStage: 1, totalStage: 1 }, moduleName: 'request' },
    })
    expect(wrapper.findComponent({ name: 'StageTabBar' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'ApprovalStage' }).props('showSubject')).toBe(false)
  })
})

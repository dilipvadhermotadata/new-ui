import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../approval-status-icon.vue', () => ({
  default: { name: 'StatusIcon', template: '<div />', props: ['status'] },
}))
vi.mock('@/components/numeric-slider/progress-viewer.vue', () => ({
  default: { name: 'ProgressViewer', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ asset_movementStatus: { value: [] } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'default' } }),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    ASSET_MOVEMENT: 'asset_movement',
    CHANGE: 'change',
    RELEASE: 'release',
  }),
}))
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: {
    orange: '#f5a623',
    error: '#f04e3e',
    success: '#89c540',
    primary: '#099dd9',
    warning: '#f5bc18',
    'neutral-light': '#999',
  },
}))
vi.mock('../../approval-api', () => ({
  getApprovalStageInformationApi: vi.fn().mockResolvedValue({ id: 1, subject: 'Test' }),
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => `${d}`) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import ApprovalHeader from '../approval-header.vue'

describe('ApprovalHeader', () => {
  const defaultProps = {
    approval: {
      id: 1,
      subject: 'Test Approval',
      status: 'pending',
      owner: 1,
      createdAt: Date.now(),
      activeStage: 1,
      totalStage: 1,
    },
    resource: {},
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(ApprovalHeader, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults disabled to false', () => {
    const wrapper = mount(ApprovalHeader, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('emits re-request-approval on handler call', async () => {
    const wrapper = mount(ApprovalHeader, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleReRequestApproval()
    expect(wrapper.emitted('re-request-approval')).toBeTruthy()
  })

  it('does not emit re-request-approval when disabled', async () => {
    const wrapper = mount(ApprovalHeader, {
      props: { ...defaultProps, disabled: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleReRequestApproval()
    expect(wrapper.emitted('re-request-approval')).toBeFalsy()
  })
})

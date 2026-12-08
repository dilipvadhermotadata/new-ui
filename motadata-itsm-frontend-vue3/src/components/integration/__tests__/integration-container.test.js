import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetIntegrationApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateJiraApi = vi.fn().mockResolvedValue({})

vi.mock('../api', () => ({
  getIntegrationApi: (...args) => mockGetIntegrationApi(...args),
  createJiraApi: (...args) => mockCreateJiraApi(...args),
}))

vi.mock('@utils/emitter', () => ({
  default: {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  },
}))

vi.mock('../integration-form.vue', () => ({
  default: {
    name: 'IntegrationForm',
    props: ['integration', 'groupId', 'resource'],
    template: '<div class="integration-form" />',
  },
}))

import IntegrationContainer from '../integration-container.vue'

const defaultProps = {
  resourceId: 1,
  moduleName: 'request',
  resource: { id: 1, subject: 'Test' },
}

describe('IntegrationContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('disabled defaults to false', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('groupId defaults to 0', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    expect(wrapper.props('groupId')).toBe(0)
  })

  it('stickySearch defaults to false', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    expect(wrapper.props('stickySearch')).toBe(false)
  })

  it('offsetTop defaults to 0', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    expect(wrapper.props('offsetTop')).toBe(0)
  })

  it('tableColumns has 6 columns', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toHaveLength(6)
  })

  it('tableColumns includes jiraIssueKey column', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.find((c) => c.key === 'jiraIssueKey')).toBeTruthy()
  })

  it('tableColumns includes project column', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.find((c) => c.key === 'project')).toBeTruthy()
  })

  it('getIntegration calls getIntegrationApi with resourceId', async () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await state.getIntegration(10, 0)
    expect(mockGetIntegrationApi).toHaveBeenCalledWith(1, 10, 0)
  })

  it('addIntegration calls createJiraApi with resourceId and data', async () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    await state.addIntegration({ projectKey: 'PROJ' })
    expect(mockCreateJiraApi).toHaveBeenCalledWith(1, { projectKey: 'PROJ' })
  })

  it('searchAffixed initializes as false', () => {
    const wrapper = mount(IntegrationContainer, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.searchAffixed).toBe(false)
  })
})

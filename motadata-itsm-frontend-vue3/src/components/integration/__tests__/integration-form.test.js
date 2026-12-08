import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetJiraIssueInfoApi = vi.fn().mockResolvedValue({
  projects: [
    { key: 'PROJ1', name: 'Project One' },
    { key: 'PROJ2', name: 'Project Two' },
  ],
  issueTypes: [
    { id: 'bug', description: 'Bug' },
    { id: 'task', description: 'Task' },
  ],
  priorities: [
    { id: 'high', name: 'High' },
    { id: 'low', name: 'Low' },
  ],
})

vi.mock('../api', () => ({
  getJiraIssueInfoApi: () => mockGetJiraIssueInfoApi(),
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'disabled', 'noBgWhite'],
    template: '<div class="rich-editor" />',
  },
}))

import IntegrationForm from '../integration-form.vue'

const mountComp = (props = {}) =>
  mount(IntegrationForm, {
    props: {
      integration: {},
      resource: { subject: 'Test Resource', description: 'Description' },
      ...props,
    },
  })

describe('IntegrationForm', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('loading initializes as true (fetch starts on mount)', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('metadata initializes as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.metadata).toEqual({})
  })

  it('fetches jira metadata on mount', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetJiraIssueInfoApi).toHaveBeenCalled()
  })

  it('sets metadata after fetch', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.metadata.projects).toHaveLength(2)
  })

  it('loading becomes false after fetch', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('projectOptions maps projects to key/text', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.projectOptions).toHaveLength(2)
    expect(state.projectOptions[0]).toMatchObject({ key: 'PROJ1', text: 'Project One' })
  })

  it('issueTypeOptions maps issueTypes to key/text', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.issueTypeOptions).toHaveLength(2)
    expect(state.issueTypeOptions[0]).toMatchObject({ key: 'bug', text: 'Bug' })
  })

  it('priorityOptions maps priorities to key/text', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.priorityOptions).toHaveLength(2)
    expect(state.priorityOptions[0]).toMatchObject({ key: 'high', text: 'High' })
  })

  it('projectOptions returns empty when no projects in metadata', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    // Before fetch resolves, metadata is empty
    expect(state.projectOptions).toHaveLength(0)
  })

  it('issueTypeOptions returns empty before fetch resolves', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.issueTypeOptions).toHaveLength(0)
  })

  it('priorityOptions returns empty before fetch resolves', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.priorityOptions).toHaveLength(0)
  })

  it('projectOptions second entry maps correctly', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.projectOptions[1]).toMatchObject({ key: 'PROJ2', text: 'Project Two' })
  })

  it('issueTypeOptions second entry maps correctly', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.issueTypeOptions[1]).toMatchObject({ key: 'task', text: 'Task' })
  })

  it('priorityOptions second entry maps correctly', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.priorityOptions[1]).toMatchObject({ key: 'low', text: 'Low' })
  })

  it('resource prop subject is accessible', () => {
    const wrapper = mountComp({
      resource: { subject: 'My Resource', description: 'My Desc' },
    })
    expect(wrapper.props('resource').subject).toBe('My Resource')
  })
})

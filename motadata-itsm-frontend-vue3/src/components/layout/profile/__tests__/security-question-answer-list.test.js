import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetUserProfile = vi.fn().mockResolvedValue({ securityQuestions: [] })

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@modules/organization/components/single-item.vue', () => ({
  default: { name: 'Item', template: '<div />' },
}))

vi.mock('@components/sortable/sortable-list-item.vue', () => ({
  default: { name: 'SortableListItem', template: '<div><slot /></div>' },
}))

vi.mock('./security-question-answer-drawer.vue', () => ({
  default: { name: 'SecurityQuestionAnswerDrawer', template: '<div><slot name="trigger" /></div>' },
}))

vi.mock('@state/auth/api', () => ({
  getUserProfileApi: (...args) => mockGetUserProfile(...args),
}))

import SecurityQuestionAnswerList from '../security-question-answer-list.vue'

describe('SecurityQuestionAnswerList', () => {
  beforeEach(() => {
    mockGetUserProfile.mockClear()
    mockGetUserProfile.mockResolvedValue({ securityQuestions: [] })
  })

  const mountComponent = () =>
    shallowMount(SecurityQuestionAnswerList)

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name SecurityQuestionAnswerList', () => {
    expect(mountComponent().vm.$options.name).toBe('SecurityQuestionAnswerList')
  })

  it('calls getUserProfileApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetUserProfile).toHaveBeenCalledTimes(1)
  })

  it('sets securityQuestions from API response', async () => {
    const questions = [{ key: 'q1', name: 'Question 1' }]
    mockGetUserProfile.mockResolvedValue({ securityQuestions: questions })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.securityQuestions).toEqual(questions)
  })

  it('defaults to empty array when no securityQuestions in response', async () => {
    mockGetUserProfile.mockResolvedValue({})
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.securityQuestions).toEqual([])
  })

  it('getQuestions method refreshes data', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    mockGetUserProfile.mockResolvedValue({
      securityQuestions: [{ key: 'q2', name: 'New' }],
    })
    wrapper.vm.$.setupState.getQuestions()
    await flushPromises()
    expect(wrapper.vm.$.setupState.securityQuestions).toEqual([
      { key: 'q2', name: 'New' },
    ])
  })
})

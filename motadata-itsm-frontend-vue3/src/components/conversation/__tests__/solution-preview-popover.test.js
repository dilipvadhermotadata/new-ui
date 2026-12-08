import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/components/ai-chatbot/utils/markdown', () => ({
  renderMarkdownSimple: vi.fn((text) => `<p>${text}</p>`),
}))

vi.mock('../SourceCitations.vue', () => ({
  default: {
    name: 'SourceCitations',
    template: '<div class="source-citations-stub" />',
    props: ['sources'],
  },
}))

import SolutionPreviewPopover from '../SolutionPreviewPopover.vue'
import { renderMarkdownSimple } from '@/components/ai-chatbot/utils/markdown'

const mountComp = (props = {}) =>
  mount(SolutionPreviewPopover, {
    props: {
      visible: false,
      solutionData: {},
      ...props,
    },
  })

describe('SolutionPreviewPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('visible')).toBe(false)
    expect(wrapper.props('solutionData')).toEqual({})
  })

  it('initializes isVisible from props.visible', () => {
    const wrapper = mountComp({ visible: true })
    const state = wrapper.vm.$.setupState
    expect(state.isVisible).toBe(true)
  })

  it('formattedSolution calls renderMarkdownSimple', () => {
    const wrapper = mountComp({ solutionData: { solution: 'Hello world' } })
    const state = wrapper.vm.$.setupState
    expect(state.formattedSolution).toBe('<p>Hello world</p>')
    expect(renderMarkdownSimple).toHaveBeenCalledWith('Hello world')
  })

  it('formattedSolution handles empty solution', () => {
    const wrapper = mountComp({ solutionData: {} })
    const state = wrapper.vm.$.setupState
    expect(state.formattedSolution).toBe('<p></p>')
  })

  it('handleOpenChange updates isVisible and emits', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleOpenChange(true)
    expect(state.isVisible).toBe(true)
    expect(wrapper.emitted('update:visible')[0][0]).toBe(true)
  })

  it('handleInsert emits insert with formatted content', () => {
    const wrapper = mountComp({ solutionData: { solution: 'Fix it' } })
    const state = wrapper.vm.$.setupState
    state.handleInsert()
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('insert')[0][0]).toBe('<p>Fix it</p>')
    expect(state.isVisible).toBe(false)
  })

  it('handleInsert does nothing when no solution', () => {
    const wrapper = mountComp({ solutionData: {} })
    const state = wrapper.vm.$.setupState
    state.handleInsert()
    expect(wrapper.emitted('insert')).toBeFalsy()
  })

  it('handleCancel sets isVisible false and emits cancel', () => {
    const wrapper = mountComp({ visible: true })
    const state = wrapper.vm.$.setupState
    state.isVisible = true
    state.handleCancel()
    expect(state.isVisible).toBe(false)
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('watches visible prop changes', async () => {
    const wrapper = mountComp({ visible: false })
    const state = wrapper.vm.$.setupState
    expect(state.isVisible).toBe(false)
    await wrapper.setProps({ visible: true })
    expect(state.isVisible).toBe(true)
  })
})

describe('SolutionPreviewPopover — placement', () => {
  it('anchors to the trigger left edge so the 600px panel never renders off-screen', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.stub-MPopover').attributes('placement')).toBe('bottomLeft')
  })
})

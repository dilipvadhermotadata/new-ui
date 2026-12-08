import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  runResponseGeneratorApi: vi.fn().mockResolvedValue('generated response'),
  runSolutionAssistantApi: vi
    .fn()
    .mockResolvedValue({ title: 'Sol', solution: '<p>Fix it</p>', sources: [] }),
}))

vi.mock('../../ai/ai-gradient-icon.vue', () => ({
  default: { name: 'AiGradientIcon', template: '<span class="ai-icon-stub" />' },
}))

vi.mock('../SolutionPreviewPopover.vue', () => ({
  default: {
    name: 'SolutionPreviewPopover',
    template: '<div class="solution-popover-stub"><slot /></div>',
    props: ['visible', 'solutionData'],
  },
}))

import AiAssistantPopover from '../ai-assistant-popover.vue'
import {
  runResponseGeneratorApi,
  runSolutionAssistantApi,
} from '@/modules/ai-management/ai-management-api'

const mountComp = (props = {}) =>
  mount(AiAssistantPopover, {
    props: {
      type: 'response_generator',
      moduleName: 'request',
      resourceId: 1,
      ...props,
    },
  })

describe('AiAssistantPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('conversationType')).toBeUndefined()
  })

  it('initializes state correctly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isLoading).toBe(false)
    expect(state.selectedTone).toBeNull()
    expect(state.solutionResponse).toBeNull()
    expect(state.showSolutionPreview).toBe(false)
  })

  it('computes toneOptions with 4 options', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.toneOptions).toHaveLength(4)
    expect(state.toneOptions[0].id).toBe('acknowledge')
    expect(state.toneOptions[3].id).toBe('request_closure_confirmation')
  })

  it('computes iconName for response_generator', () => {
    const wrapper = mountComp({ type: 'response_generator' })
    const state = wrapper.vm.$.setupState
    // The sparkle the app header uses, not the chat-bubble glyph.
    expect(state.iconName).toBe('ask-ai')
  })

  it('computes iconName for solution_assistant', () => {
    const wrapper = mountComp({ type: 'solution_assistant' })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('ai-solution')
  })

  it('computes tooltipText for response_generator', () => {
    const wrapper = mountComp({ type: 'response_generator' })
    const state = wrapper.vm.$.setupState
    expect(state.tooltipText).toBe('ai_response_generator')
  })

  it('computes tooltipText for solution_assistant', () => {
    const wrapper = mountComp({ type: 'solution_assistant' })
    const state = wrapper.vm.$.setupState
    expect(state.tooltipText).toBe('ai_solution_assistant')
  })

  it('handleToneSelect does nothing when tone is falsy', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleToneSelect(null)
    expect(runResponseGeneratorApi).not.toHaveBeenCalled()
  })

  it('handleToneSelect calls API and emits insert', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleToneSelect('acknowledge')
    await flushPromises()
    expect(runResponseGeneratorApi).toHaveBeenCalledWith('request', 1, undefined, 'acknowledge')
    expect(wrapper.emitted('insert')).toBeTruthy()
    expect(wrapper.emitted('insert')[0][0]).toBe('generated response')
    expect(state.isLoading).toBe(false)
    expect(state.selectedTone).toBeNull()
  })

  it('handleToneSelect emits loading-change events', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleToneSelect('follow_up')
    await flushPromises()
    const events = wrapper.emitted('loading-change')
    expect(events[0][0]).toBe(true)
    expect(events[1][0]).toBe(false)
  })

  it('handleDirectGenerate does nothing when already loading', async () => {
    const wrapper = mountComp({ type: 'solution_assistant' })
    const state = wrapper.vm.$.setupState
    state.isLoading = true
    await state.handleDirectGenerate()
    expect(runSolutionAssistantApi).not.toHaveBeenCalled()
  })

  it('handleDirectGenerate calls API and stores object result', async () => {
    const wrapper = mountComp({ type: 'solution_assistant' })
    const state = wrapper.vm.$.setupState
    await state.handleDirectGenerate()
    await flushPromises()
    expect(runSolutionAssistantApi).toHaveBeenCalledWith('request', 1)
    expect(state.solutionResponse).toEqual({ title: 'Sol', solution: '<p>Fix it</p>', sources: [] })
    expect(state.showSolutionPreview).toBe(true)
  })

  it('handleDirectGenerate emits insert for string result', async () => {
    runSolutionAssistantApi.mockResolvedValueOnce('plain string')
    const wrapper = mountComp({ type: 'solution_assistant' })
    const state = wrapper.vm.$.setupState
    await state.handleDirectGenerate()
    await flushPromises()
    expect(wrapper.emitted('insert')[0][0]).toBe('plain string')
  })

  it('handleInsertSolution emits insert with provided content', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.solutionResponse = { solution: 'fallback' }
    state.handleInsertSolution('custom content')
    expect(wrapper.emitted('insert')[0][0]).toBe('custom content')
    expect(state.showSolutionPreview).toBe(false)
    expect(state.solutionResponse).toBeNull()
  })

  it('handleInsertSolution uses solutionResponse.solution as fallback', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.solutionResponse = { solution: 'fallback solution' }
    state.handleInsertSolution(null)
    expect(wrapper.emitted('insert')[0][0]).toBe('fallback solution')
  })

  it('handleInsertSolution does not emit when no content', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.solutionResponse = null
    state.handleInsertSolution(null)
    expect(wrapper.emitted('insert')).toBeFalsy()
  })

  it('handleCancelSolution resets state', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.showSolutionPreview = true
    state.solutionResponse = { solution: 'data' }
    state.handleCancelSolution()
    expect(state.showSolutionPreview).toBe(false)
    expect(state.solutionResponse).toBeNull()
  })

  // The editor renders this menu in every rich editor, where only Refine
  // applies — so the generation-only props must be optional and guarded.
  describe('generation props are optional and guarded', () => {
    it('mounts without moduleName or resourceId', () => {
      const wrapper = mount(AiAssistantPopover, { props: { type: 'response_generator' } })
      expect(wrapper.exists()).toBe(true)
    })

    it('accepts a string resourceId without a type warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      mountComp({ resourceId: 'REQ-1' })
      expect(warn.mock.calls.flat().join(' ')).not.toContain('Invalid prop')
      warn.mockRestore()
    })

    it('handleToneSelect does not call the API when moduleName is missing', async () => {
      const wrapper = mountComp({ moduleName: undefined })
      await wrapper.vm.handleToneSelect('acknowledge')
      await flushPromises()
      expect(runResponseGeneratorApi).not.toHaveBeenCalled()
    })

    it('handleToneSelect does not call the API when resourceId is missing', async () => {
      const wrapper = mountComp({ resourceId: undefined })
      await wrapper.vm.handleToneSelect('acknowledge')
      await flushPromises()
      expect(runResponseGeneratorApi).not.toHaveBeenCalled()
    })

    it('handleToneSelect still calls the API when both are present', async () => {
      const wrapper = mountComp()
      await wrapper.vm.handleToneSelect('acknowledge')
      await flushPromises()
      expect(runResponseGeneratorApi).toHaveBeenCalled()
    })

    it('handleDirectGenerate does not call the API when props are missing', async () => {
      const wrapper = mountComp({ moduleName: undefined, resourceId: undefined })
      await wrapper.vm.handleDirectGenerate()
      await flushPromises()
      expect(runSolutionAssistantApi).not.toHaveBeenCalled()
    })

    it('a guarded call leaves loading false rather than hanging', async () => {
      const wrapper = mountComp({ moduleName: undefined })
      await wrapper.vm.handleToneSelect('acknowledge')
      await flushPromises()
      expect(wrapper.emitted('loading-change')).toBeUndefined()
    })
  })

  // The collapsed "Reply with AI" bar drives this component through the editor
  // rather than duplicating runResponseGeneratorApi.
  describe('reply-with-ai entry point', () => {
    it('exposes runReply for outside callers', () => {
      expect(typeof mountComp().vm.runReply).toBe('function')
    })

    it('runReply performs the same generation as the in-menu click', async () => {
      const wrapper = mountComp()
      wrapper.vm.runReply('acknowledge')
      await flushPromises()
      expect(runResponseGeneratorApi).toHaveBeenCalledWith('request', 1, undefined, 'acknowledge')
    })

    it('runReply emits insert with the generated reply', async () => {
      const wrapper = mountComp()
      wrapper.vm.runReply('acknowledge')
      await flushPromises()
      expect(wrapper.emitted('insert')[0]).toEqual(['generated response'])
    })

    it('runReply is guarded by the same missing-props check', async () => {
      const wrapper = mountComp({ moduleName: undefined })
      wrapper.vm.runReply('acknowledge')
      await flushPromises()
      expect(runResponseGeneratorApi).not.toHaveBeenCalled()
    })

    it('leaves the in-editor icons neutral — colour is for the collapsed bar only', () => {
      expect(mountComp().vm.toneOptions.every((o) => o.colour === undefined)).toBe(true)
    })
  })
})

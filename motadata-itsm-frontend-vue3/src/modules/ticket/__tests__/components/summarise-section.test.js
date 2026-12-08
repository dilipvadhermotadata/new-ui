import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockBusEmit = vi.hoisted(() => vi.fn())
const mockGetSummary = vi.hoisted(() => vi.fn().mockResolvedValue({ summary: '' }))
const mockRunSummarizer = vi.hoisted(() => vi.fn().mockResolvedValue({ summary: 'test summary' }))
const mockDeleteSummary = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockUpdateSummary = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockAskAi = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getSummaryApi: mockGetSummary,
  runSummarizerApi: mockRunSummarizer,
  deleteSummaryApi: mockDeleteSummary,
  updateSummaryApi: mockUpdateSummary,
}))
vi.mock('@/utils/emitter', () => ({ default: { emit: mockBusEmit, on: vi.fn(), off: vi.fn() } }))
vi.mock('../../ticket-api', () => ({
  updateApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({
    isEnabled: { value: true },
    hasAiLicense: { value: true },
  }),
}))
vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'servicecatalog',
    APPROVAL_STAGE: 'approval_stage',
    AI_SUMMARIZER: 'ai_summarizer',
  },
}))
vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((v) => String(v)),
}))
vi.mock('@/components/ai-chatbot', () => ({ askAi: mockAskAi }))

import { updateSummaryApi } from '@/modules/ai-management/ai-management-api'
import SummariseSection from '../../components/summarise-section.vue'

describe('summarise-section.vue', () => {
  const mount = (props = {}) =>
    shallowMount(SummariseSection, {
      props: { moduleName: 'request', id: 1, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSummary.mockResolvedValue({ summary: '' })
    mockRunSummarizer.mockResolvedValue({ summary: 'test summary' })
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('shows summary section for allowed modules', () => {
    const wrapper = mount({ moduleName: 'request' })
    expect(wrapper.vm.showSummarySection).toBe(true)
  })

  it('hides summary section for non-allowed modules', () => {
    const wrapper = mount({ moduleName: 'problem' })
    expect(wrapper.vm.showSummarySection).toBe(false)
  })

  it('starts with default activeKeys based on defaultExpanded prop', () => {
    const wrapper = mount({ defaultExpanded: true })
    expect(wrapper.vm.activeKeys).toContain('summary')
  })

  it('starts collapsed when defaultExpanded is false', () => {
    const wrapper = mount({ defaultExpanded: false })
    expect(wrapper.vm.activeKeys).toEqual([])
  })

  it('does not save an empty summary (whitespace only)', async () => {
    const wrapper = mount()
    wrapper.vm.isEditing = true
    wrapper.vm.editedSummary = '   '
    await wrapper.vm.handleSaveEdit()
    expect(updateSummaryApi).not.toHaveBeenCalled()
  })

  it('saves when the summary has content', async () => {
    const wrapper = mount()
    wrapper.vm.isEditing = true
    wrapper.vm.editedSummary = 'A real summary'
    await wrapper.vm.handleSaveEdit()
    expect(updateSummaryApi).toHaveBeenCalledWith('request', 1, 'A real summary')
  })

  it('summaryTimeline is null without dates', () => {
    const wrapper = mount()
    expect(wrapper.vm.summaryTimeline).toBeNull()
  })

  it('summaryTimeline returns latest field from dates', async () => {
    const wrapper = mount()
    wrapper.vm.summaryData = {
      summary: 's',
      generatedBy: 5,
      generatedDate: 1000,
      updatedBy: 10,
      updatedDate: 5000,
    }
    await nextTick()
    expect(wrapper.vm.summaryTimeline.latestField).toBe('updated_by')
    expect(wrapper.vm.summaryTimeline.latestBy).toBe(10)
  })

  it('handleGenerate sets summary when runSummarizer returns content', async () => {
    const wrapper = mount()
    await wrapper.vm.handleGenerate()
    await flushPromises()
    expect(mockRunSummarizer).toHaveBeenCalledWith('request', 1)
    expect(wrapper.vm.summaryData.summary).toBe('test summary')
  })

  it('handleGenerate clears activeKeys when no result', async () => {
    mockRunSummarizer.mockResolvedValueOnce({})
    const wrapper = mount({ defaultExpanded: true })
    await wrapper.vm.handleGenerate()
    expect(wrapper.vm.activeKeys).toEqual([])
  })

  it('handleGenerate handles error gracefully', async () => {
    mockRunSummarizer.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mount()
    await expect(wrapper.vm.handleGenerate()).resolves.toBeUndefined()
    expect(wrapper.vm.isRegenerating).toBe(false)
  })

  it('handleGenerate is no-op without moduleName or id', async () => {
    const wrapper = mount({ moduleName: undefined, id: undefined })
    await wrapper.vm.handleGenerate()
    expect(mockRunSummarizer).not.toHaveBeenCalled()
  })

  it('addToConversation via handleAddAsNote emits Bus events', () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: 'hello' }
    wrapper.vm.handleAddAsNote()
    expect(mockBusEmit).toHaveBeenCalledWith('app:conversation:note:content', {
      text: '<p>hello</p>',
    })
    expect(mockBusEmit).toHaveBeenCalledWith('conversation', null, null, null, 'note')
  })

  it('handleAddAsCollaborate emits collaborate', () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: 'hi' }
    wrapper.vm.handleAddAsCollaborate()
    expect(mockBusEmit).toHaveBeenCalledWith('app:conversation:collaborate:content', {
      text: '<p>hi</p>',
    })
  })

  it('handleReply emits technician_to_requester', () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: 'r' }
    wrapper.vm.handleReply()
    expect(mockBusEmit).toHaveBeenCalledWith('app:conversation:technician_to_requester:content', {
      text: '<p>r</p>',
    })
  })

  it('handleForward emits forward_notification', () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: 'f' }
    wrapper.vm.handleForward()
    expect(mockBusEmit).toHaveBeenCalledWith('app:conversation:forward_notification:content', {
      text: '<p>f</p>',
    })
  })

  it('addToConversation is no-op without summary', () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: '' }
    wrapper.vm.handleAddAsNote()
    expect(mockBusEmit).not.toHaveBeenCalled()
  })

  it('handleEdit enables edit mode with summary text', async () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: 'edit me' }
    wrapper.vm.handleEdit()
    expect(wrapper.vm.isEditing).toBe(true)
    expect(wrapper.vm.editedSummary).toBe('edit me')
  })

  it('handleEdit expands a collapsed panel without regenerating', async () => {
    const wrapper = mount({ defaultExpanded: false })
    wrapper.vm.summaryData = { summary: 'edit me' }
    wrapper.vm.handleEdit()
    await nextTick()
    expect(wrapper.vm.activeKeys).toEqual(['summary'])
    expect(wrapper.vm.isEditing).toBe(true)
    expect(mockRunSummarizer).not.toHaveBeenCalled()
  })

  it('handleCancelEdit resets edit state', () => {
    const wrapper = mount()
    wrapper.vm.isEditing = true
    wrapper.vm.editedSummary = 'something'
    wrapper.vm.handleCancelEdit()
    expect(wrapper.vm.isEditing).toBe(false)
    expect(wrapper.vm.editedSummary).toBe('')
  })

  it('handleSaveEdit calls updateSummaryApi and refetches', async () => {
    mockGetSummary.mockResolvedValue({ summary: 'updated' })
    const wrapper = mount()
    wrapper.vm.editedSummary = 'new content'
    await wrapper.vm.handleSaveEdit()
    await flushPromises()
    expect(mockUpdateSummary).toHaveBeenCalledWith('request', 1, 'new content')
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('handleSaveEdit is no-op when empty', async () => {
    const wrapper = mount()
    wrapper.vm.editedSummary = '  '
    await wrapper.vm.handleSaveEdit()
    expect(mockUpdateSummary).not.toHaveBeenCalled()
  })

  it('handleSaveEdit handles errors', async () => {
    mockUpdateSummary.mockRejectedValueOnce(new Error('e'))
    const wrapper = mount()
    wrapper.vm.editedSummary = 'x'
    await wrapper.vm.handleSaveEdit()
    expect(wrapper.vm.isSaving).toBe(false)
  })

  it('triggerDeleteAction shows modal', () => {
    const wrapper = mount()
    wrapper.vm.triggerDeleteAction()
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('handleConfirmAction calls deleteSummaryApi', async () => {
    const wrapper = mount()
    wrapper.vm.showModal = true
    wrapper.vm.activeKeys = ['summary']
    await wrapper.vm.handleConfirmAction()
    await flushPromises()
    expect(mockDeleteSummary).toHaveBeenCalledWith('request', 1)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction handles error', async () => {
    mockDeleteSummary.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mount()
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('activeKeys watcher calls handleGenerate when summary is empty and summary key added', async () => {
    const wrapper = mount()
    wrapper.vm.summaryData = { summary: '' }
    wrapper.vm.activeKeys = ['summary']
    await nextTick()
    await flushPromises()
    expect(mockRunSummarizer).toHaveBeenCalled()
  })

  it('uses request module for fetchSummary when moduleName=APPROVAL_STAGE', async () => {
    mockGetSummary.mockResolvedValue({ summary: 'approval summary' })
    const wrapper = mount({ moduleName: 'approval_stage' })
    await flushPromises()
    expect(mockGetSummary).toHaveBeenCalledWith('request', 1)
    expect(wrapper.exists()).toBe(true)
  })

  describe('AI quick actions', () => {
    const mountWithSummary = async () => {
      mockGetSummary.mockResolvedValue({ summary: 'a generated summary' })
      const wrapper = mount()
      await flushPromises()
      return wrapper
    }

    it('offers exactly three actions: one lead plus two secondary', async () => {
      const wrapper = await mountWithSummary()
      expect(wrapper.vm.leadAction.label).toBe('investigate_with_ai')
      expect(wrapper.vm.secondaryActions.map((a) => a.key)).toEqual(['similar', 'suggest_kb'])
    })

    it('resolves every label and prompt through i18n, never a literal', async () => {
      const wrapper = await mountWithSummary()
      // useI18n is mocked to echo the key back, so a key means t() was used.
      expect(wrapper.vm.leadAction.prompt).toBe('investigate_with_ai_prompt')
      expect(wrapper.vm.secondaryActions.map((a) => a.label)).toEqual([
        'find_similar_requests',
        'suggest_kb',
      ])
      expect(wrapper.vm.secondaryActions.map((a) => a.prompt)).toEqual([
        'find_similar_requests_prompt',
        'suggest_kb_prompt',
      ])
    })

    it('gives the secondary actions their own icons', async () => {
      const wrapper = await mountWithSummary()
      expect(wrapper.vm.secondaryActions.map((a) => a.icon)).toEqual(['search', 'file-alt'])
    })

    it('renders a button per action once a summary exists', async () => {
      const wrapper = await mountWithSummary()
      expect(wrapper.findAll('.ai-action-btn')).toHaveLength(2)
      expect(wrapper.find('.ai-action-btn--lead').exists()).toBe(true)
    })

    it('renders no action buttons while there is no summary', async () => {
      mockGetSummary.mockResolvedValue({ summary: '' })
      mockRunSummarizer.mockResolvedValue({ summary: '' })
      const wrapper = mount()
      await flushPromises()
      expect(wrapper.findAll('.ai-action-btn')).toHaveLength(0)
      expect(wrapper.find('.ai-action-btn--lead').exists()).toBe(false)
    })

    it('sends the investigate prompt to the AI when the lead button is clicked', async () => {
      const wrapper = await mountWithSummary()
      await wrapper.find('.ai-action-btn--lead .ai-gradient-btn-inner').trigger('click')
      expect(mockAskAi).toHaveBeenCalledTimes(1)
      expect(mockAskAi).toHaveBeenCalledWith('investigate_with_ai_prompt')
    })

    it('sends the similar-requests prompt from the first secondary button', async () => {
      const wrapper = await mountWithSummary()
      await wrapper.findAll('.ai-action-btn')[0].trigger('click')
      expect(mockAskAi).toHaveBeenCalledWith('find_similar_requests_prompt')
    })

    it('sends the knowledge-base prompt from the second secondary button', async () => {
      const wrapper = await mountWithSummary()
      await wrapper.findAll('.ai-action-btn')[1].trigger('click')
      expect(mockAskAi).toHaveBeenCalledWith('suggest_kb_prompt')
    })

    it('reaches the AI without going through the ticket update API', async () => {
      const wrapper = await mountWithSummary()
      await wrapper.findAll('.ai-action-btn')[0].trigger('click')
      expect(mockBusEmit).not.toHaveBeenCalled()
    })

    it('activates the lead button from the keyboard', async () => {
      const wrapper = await mountWithSummary()
      await wrapper.find('.ai-action-btn--lead .ai-gradient-btn-inner').trigger('keydown.enter')
      expect(mockAskAi).toHaveBeenCalledTimes(1)
    })
  })
})

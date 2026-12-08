import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const { ctl, spies } = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  const { vi } = await import('vitest')
  return {
    ctl: { license: ref(true), enabled: ref(true), portal: ref(false) },
    spies: {
      get: vi.fn(),
      run: vi.fn(),
      del: vi.fn(),
      upd: vi.fn(),
      askAi: vi.fn(),
      busOn: vi.fn(),
      busOff: vi.fn(),
      busEmit: vi.fn(),
      focus: vi.fn(),
    },
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, n) => (n ? `${k}|${Object.values(n).join('|')}` : k) }),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getSummaryApi: (...a) => spies.get(...a),
  runSummarizerApi: (...a) => spies.run(...a),
  deleteSummaryApi: (...a) => spies.del(...a),
  updateSummaryApi: (...a) => spies.upd(...a),
}))
vi.mock('@/utils/emitter', () => ({
  default: {
    on: (...a) => spies.busOn(...a),
    off: (...a) => spies.busOff(...a),
    emit: (...a) => spies.busEmit(...a),
  },
}))
vi.mock('@/components/ai-chatbot', () => ({ askAi: (...a) => spies.askAi(...a) }))
vi.mock('../../ticket-api', () => ({ updateApi: vi.fn() }))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ isEnabled: ctl.enabled, hasAiLicense: ctl.license }),
}))
vi.mock('@/state/auth', () => ({ useAuthComputed: () => ({ isPortalLogin: ctl.portal }) }))
vi.mock('@/utils/date', () => ({ formatDateTime: (v) => `fmt:${v}` }))

import Constants from '@/constants'
import Section from '../../components/summarise-section.vue'

const ConfirmModal = defineComponent({
  name: 'FlotoConfirmModal',
  props: ['open', 'processing'],
  emits: ['cancel', 'confirm'],
  setup: () => () => h('div', { class: 'confirm' }),
})
const Form = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup:
    (_, { slots }) =>
    () =>
      h('form', [slots.default?.(), slots.submit?.()]),
})
const FormItem = defineComponent({
  name: 'FlotoFormItem',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup: (_, { expose }) => {
    expose({ focus: spies.focus })
    return () => h('textarea', { class: 'edit-box' })
  },
})
const UserDrawer = defineComponent({
  name: 'FlotoUserDrawer',
  props: ['userId', 'disabled'],
  setup: () => () => h('span', { class: 'user' }),
})

const wrappers = []
const mountIt = async (props = {}) => {
  const w = mount(Section, {
    attachTo: document.body,
    props: { moduleName: 'request', id: 5, ...props },
    global: {
      stubs: {
        MCollapse: { template: '<div><slot name="expandIcon" :is-active="true" /><slot /></div>' },
        MCollapsePanel: slotStub('MCollapsePanel'),
        MDropdown: slotStub('MDropdown'),
        MTooltip: slotStub('MTooltip'),
        MMenuItem: { template: '<div class="menu-item"><slot /></div>' },
        FlotoConfirmModal: ConfirmModal,
        FlotoForm: Form,
        FlotoFormItem: FormItem,
        FlotoUserDrawer: UserDrawer,
        MButton: { template: '<button type="button" v-bind="$attrs"><slot /></button>' },
        MIcon: { template: '<i v-bind="$attrs" />' },
      },
    },
  })
  wrappers.push(w)
  await flushPromises()
  return w
}
const header = (w) => w.find('[data-slot="header"]')
const item = (w, text) => w.findAll('.menu-item').find((n) => n.text().includes(text))
const SUMMARY = {
  summary: 'Printer jammed',
  generatedDate: 100,
  generatedBy: 1,
  updatedDate: 200,
  updatedBy: 2,
}

describe('SummariseSection behaviour', () => {
  beforeEach(() => {
    ctl.license.value = true
    ctl.enabled.value = true
    ctl.portal.value = false
    Object.values(spies).forEach((s) => s.mockReset())
    spies.get.mockResolvedValue({ summary: '' })
    spies.run.mockResolvedValue({ summary: 'new summary' })
    spies.del.mockResolvedValue({})
    spies.upd.mockResolvedValue({})
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('visibility', () => {
    it.each([
      ['no AI license', () => (ctl.license.value = false), {}],
      ['portal login', () => (ctl.portal.value = true), {}],
      ['a module without summaries', () => {}, { moduleName: 'change' }],
      ['summarizer off and nothing saved', () => (ctl.enabled.value = false), {}],
    ])('is hidden for %s', async (_, setup, props) => {
      setup()
      const w = await mountIt(props)
      expect(w.find('#summarise-section').exists()).toBe(false)
    })

    it.each([
      Constants.REQUEST,
      Constants.SERVICE_CATALOG,
      Constants.APPROVAL_STAGE,
      Constants.PROBLEM,
    ])('shows for %s', async (moduleName) => {
      const w = await mountIt({ moduleName })
      expect(w.find('#summarise-section').exists()).toBe(true)
    })

    it('stays visible with the summarizer off when a summary already exists', async () => {
      ctl.enabled.value = false
      spies.get.mockResolvedValue(SUMMARY)
      const w = await mountIt()
      expect(w.find('#summarise-section').exists()).toBe(true)
    })
  })

  describe('loading the saved summary', () => {
    it('fetches for the record on mount', async () => {
      await mountIt()
      expect(spies.get).toHaveBeenCalledWith('request', 5)
    })

    it('an approval stage reads the request summary', async () => {
      await mountIt({ moduleName: Constants.APPROVAL_STAGE })
      expect(spies.get).toHaveBeenCalledWith('request', 5)
    })

    it.each([
      ['without AI license', () => (ctl.license.value = false), {}],
      ['for portal users', () => (ctl.portal.value = true), {}],
      ['without an id', () => {}, { id: undefined }],
      ['without a module', () => {}, { moduleName: undefined }],
    ])('does not fetch %s', async (_, setup, props) => {
      setup()
      await mountIt(props)
      expect(spies.get).not.toHaveBeenCalled()
    })

    it('survives a failed fetch and clears the loading flag', async () => {
      spies.get.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      expect(w.vm.$.setupState.isLoading).toBe(false)
    })

    it('shows the summary text with its provenance from the latest change', async () => {
      spies.get.mockResolvedValue(SUMMARY)
      const w = await mountIt()
      expect(w.find('.summary-body').text()).toBe('Printer jammed')
      expect(w.find('.summary-provenance').text()).toContain('updated_by')
      expect(w.find('.summary-provenance').text()).toContain('at_time|fmt:200')
      expect(w.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(2)
    })

    it('portal flag disables the user drawer link (when it renders)', async () => {
      spies.get.mockResolvedValue({ summary: 's', generatedDate: 1, generatedBy: 3 })
      const w = await mountIt()
      expect(w.findComponent({ name: 'FlotoUserDrawer' }).props('disabled')).toBe(false)
      expect(w.find('.summary-provenance').text()).toContain('generated_by')
    })
  })

  describe('header title', () => {
    it('invites generation when empty', async () => {
      expect((await mountIt()).find('.font-medium').text()).toBe('summary_with_ai')
    })

    it('says AI Summary once one exists', async () => {
      spies.get.mockResolvedValue(SUMMARY)
      expect((await mountIt()).find('.font-medium').text()).toBe('ai_summary')
    })

    it('says generating or regenerating while a run is in flight', async () => {
      let release
      spies.run.mockImplementation(() => new Promise((r) => (release = r)))
      const w = await mountIt()
      w.vm.$.setupState.handleGenerate()
      await w.vm.$nextTick()
      expect(w.find('.font-medium').text()).toBe('generating_summary')
      release({ summary: 'done' })
      await flushPromises()
      expect(w.find('.font-medium').text()).toBe('ai_summary')
      let release2
      spies.run.mockImplementation(() => new Promise((r) => (release2 = r)))
      w.vm.$.setupState.handleGenerate()
      await w.vm.$nextTick()
      expect(w.find('.font-medium').text()).toBe('regenerating_summary')
      release2({ summary: 'again' })
      await flushPromises()
    })

    it('is blank while the first fetch is running', async () => {
      let release
      spies.get.mockImplementation(() => new Promise((r) => (release = r)))
      const w = mount(Section, {
        props: { moduleName: 'request', id: 5 },
        global: { stubs: { MCollapsePanel: slotStub('MCollapsePanel') } },
      })
      wrappers.push(w)
      await w.vm.$nextTick()
      expect(w.find('.font-medium').text()).toBe('')
      release({ summary: '' })
      await flushPromises()
    })
  })

  describe('generating', () => {
    it('expanding the empty panel generates a summary', async () => {
      const w = await mountIt()
      w.vm.$.setupState.activeKeys = ['summary']
      await flushPromises()
      expect(spies.run).toHaveBeenCalledWith('request', 5)
      expect(w.vm.$.setupState.summaryData.summary).toBe('new summary')
    })

    it('expanding an existing summary does not regenerate it', async () => {
      spies.get.mockResolvedValue(SUMMARY)
      const w = await mountIt()
      w.vm.$.setupState.activeKeys = ['summary']
      await flushPromises()
      expect(spies.run).not.toHaveBeenCalled()
    })

    it('collapses again when generation returns nothing', async () => {
      spies.run.mockResolvedValue({})
      const w = await mountIt({ defaultExpanded: true })
      await w.vm.$.setupState.handleGenerate()
      expect(w.vm.$.setupState.activeKeys).toEqual([])
    })
  })

  describe('header actions', () => {
    beforeEach(() => spies.get.mockResolvedValue(SUMMARY))

    it('refresh regenerates', async () => {
      const w = await mountIt()
      await header(w).find('.summary-header-action[name="refresh"]').trigger('click')
      await flushPromises()
      expect(spies.run).toHaveBeenCalledWith('request', 5)
    })

    it('no refresh icon with the summarizer off', async () => {
      ctl.enabled.value = false
      const w = await mountIt()
      expect(header(w).find('[name="refresh"]').exists()).toBe(false)
      expect(header(w).find('[name="lucide-more-vertical"]').exists()).toBe(true)
    })

    it('approval stages are read-only: no refresh, no menu', async () => {
      const w = await mountIt({ moduleName: 'approval_stage' })
      expect(header(w).find('[name="refresh"]').exists()).toBe(false)
      expect(header(w).find('[name="lucide-more-vertical"]').exists()).toBe(false)
    })

    it('no actions while there is no summary', async () => {
      spies.get.mockResolvedValue({ summary: '' })
      const w = await mountIt()
      expect(header(w).find('.summary-header-action').exists()).toBe(false)
    })

    it.each([
      ['add_as_note', 'note'],
      ['add_as_collaborate', 'collaborate'],
      ['reply', 'technician_to_requester'],
      ['forward', 'forward_notification'],
    ])('menu %s pushes the summary into the %s composer', async (label, type) => {
      const w = await mountIt()
      await item(w, label).trigger('click')
      expect(spies.busEmit).toHaveBeenCalledWith(`app:conversation:${type}:content`, {
        text: '<p>Printer jammed</p>',
      })
      expect(spies.busEmit).toHaveBeenCalledWith('conversation', null, null, null, type)
    })
  })

  describe('editing', () => {
    beforeEach(() => spies.get.mockResolvedValue(SUMMARY))

    it('edit opens the form with the current text, hides actions, and focuses the box', async () => {
      vi.useFakeTimers()
      const w = await mountIt()
      await item(w, 'edit').trigger('click')
      expect(w.vm.$.setupState.isEditing).toBe(true)
      expect(w.vm.$.setupState.editedSummary).toBe('Printer jammed')
      expect(w.vm.$.setupState.activeKeys).toEqual(['summary'])
      expect(header(w).find('.summary-header-action').exists()).toBe(false)
      await vi.advanceTimersByTimeAsync(200)
      expect(spies.focus).toHaveBeenCalled()
    })

    it('cancel leaves edit mode and clears the draft', async () => {
      const w = await mountIt()
      await item(w, 'edit').trigger('click')
      await w
        .findAll('button')
        .find((b) => b.text() === 'cancel')
        .trigger('click')
      expect(w.vm.$.setupState.isEditing).toBe(false)
      expect(w.vm.$.setupState.editedSummary).toBe('')
    })

    it('saving updates, refetches and leaves edit mode', async () => {
      const w = await mountIt()
      await item(w, 'edit').trigger('click')
      w.vm.$.setupState.editedSummary = 'Fixed text'
      spies.get.mockResolvedValue({ ...SUMMARY, summary: 'Fixed text' })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(spies.upd).toHaveBeenCalledWith('request', 5, 'Fixed text')
      expect(spies.get).toHaveBeenCalledTimes(2)
      expect(w.vm.$.setupState.isEditing).toBe(false)
      expect(w.find('.summary-body').text()).toBe('Fixed text')
    })

    it('a failed save keeps the editor open and re-enables the button', async () => {
      spies.upd.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      await item(w, 'edit').trigger('click')
      await w.vm.$.setupState.handleSaveEdit()
      expect(w.vm.$.setupState.isEditing).toBe(true)
      expect(w.vm.$.setupState.isSaving).toBe(false)
    })
  })

  describe('deleting', () => {
    beforeEach(() => spies.get.mockResolvedValue(SUMMARY))

    it('delete asks for confirmation, cancel dismisses it', async () => {
      const w = await mountIt()
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
      await item(w, 'delete').trigger('click')
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
      w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
      expect(spies.del).not.toHaveBeenCalled()
    })

    it('confirming deletes, collapses and empties the summary', async () => {
      vi.useFakeTimers()
      const w = await mountIt({ defaultExpanded: true })
      await item(w, 'delete').trigger('click')
      w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
      await vi.runAllTimersAsync()
      expect(spies.del).toHaveBeenCalledWith('request', 5)
      expect(w.vm.$.setupState.activeKeys).toEqual([])
      expect(w.vm.$.setupState.summaryData.summary).toBe('')
      expect(w.vm.$.setupState.processing).toBe(false)
    })

    it('a failed delete closes the modal and keeps the summary', async () => {
      spies.del.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      await item(w, 'delete').trigger('click')
      w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(w.vm.$.setupState.showModal).toBe(false)
      expect(w.vm.$.setupState.summaryData.summary).toBe('Printer jammed')
    })
  })

  describe('AI follow-up actions', () => {
    beforeEach(() => spies.get.mockResolvedValue(SUMMARY))

    it('the lead button asks the investigate prompt by click or keyboard', async () => {
      const w = await mountIt()
      const lead = w.find('.ai-gradient-btn-inner')
      await lead.trigger('click')
      await lead.trigger('keydown', { key: 'Enter' })
      expect(spies.askAi).toHaveBeenNthCalledWith(1, 'investigate_with_ai_prompt')
      expect(spies.askAi).toHaveBeenCalledTimes(2)
    })

    it('secondary buttons ask their own prompts', async () => {
      const w = await mountIt()
      const buttons = w.findAll('.ai-action-btn')
      expect(buttons.map((b) => b.text())).toEqual(['find_similar_requests', 'suggest_kb'])
      await buttons[1].trigger('click')
      expect(spies.askAi).toHaveBeenCalledWith('suggest_kb_prompt')
    })
  })

  describe('keyboard shortcut', () => {
    it('registers while visible and toggles the panel', async () => {
      const w = await mountIt()
      const [event, handler] = spies.busOn.mock.calls[0]
      expect(event).toBe('detail_shortcut:toggle_ai_summary')
      handler()
      await flushPromises()
      expect(w.vm.$.setupState.activeKeys).toEqual(['summary'])
      handler()
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.activeKeys).toEqual([])
    })

    it('deregisters when hidden and on unmount', async () => {
      const w = await mountIt()
      ctl.license.value = false
      await w.vm.$nextTick()
      expect(spies.busOff).toHaveBeenCalledWith(
        'detail_shortcut:toggle_ai_summary',
        expect.any(Function)
      )
      spies.busOff.mockClear()
      w.unmount()
      wrappers.pop()
      expect(spies.busOff).toHaveBeenCalled()
    })

    it('does not register when never shown', async () => {
      ctl.license.value = false
      await mountIt()
      expect(spies.busOn).not.toHaveBeenCalled()
    })
  })
})

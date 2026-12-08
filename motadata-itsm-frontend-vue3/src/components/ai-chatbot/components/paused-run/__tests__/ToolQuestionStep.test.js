import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
const continueRun = vi.fn()
const messages = ref([])
vi.mock('../../../composables/useAiChat', () => ({
  useAiChat: () => ({ messages, isStreaming: ref(false), continueRun, availableTools: ref([]) }),
}))
vi.mock('../../../composables/useElicitationDataFetcher', () => ({
  useElicitationDataFetcher: () => ({ fetchForSchema: async () => {} }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: ref('light_theme') }),
}))
vi.mock('@modules/form/form-api', () => ({ getDependentValuesApi: async () => [] }))

import PendingRunPanel from '../PendingRunPanel.vue'
import { requirementKind, toolQuestion } from '@data/ai-chat'

const ASKED = "No Priority matches 'Zzqx'. Pick one:"
const question = {
  resultType: 'input_required',
  inputRequests: {
    [ASKED]: {
      method: 'elicitation/create',
      params: {
        message: ASKED,
        requestedSchema: {
          type: 'object',
          properties: { value: { type: 'string' } },
          required: ['value'],
        },
      },
    },
  },
  requestState: 'sealed-by-the-server',
}
const requirement = {
  id: 'req-1',
  tool_execution: {
    tool_name: 'update_incident',
    tool_args: { ID: 'INC-1', Priority: 'Zzqx' },
    requires_user_input: true,
    user_input_schema: [
      {
        name: '_mcp_answer',
        field_type: 'str',
        description: JSON.stringify(question),
        value: null,
      },
    ],
  },
}

const asking = (asked) => ({
  ...requirement,
  tool_execution: {
    ...requirement.tool_execution,
    user_input_schema: [
      { ...requirement.tool_execution.user_input_schema[0], description: JSON.stringify(asked) },
    ],
  },
})

function mountPanel(waitingOn = requirement) {
  messages.value = [
    {
      id: 'm1',
      type: 'paused_run',
      metadata: { runId: 'run', sessionId: 's', requirements: [waitingOn] },
    },
  ]
  return mount(PendingRunPanel, {
    props: { message: messages.value[0] },
    global: {
      stubs: {
        MIcon: { template: '<i />' },
        MDivider: { template: '<hr />' },
        MButton: {
          props: ['disabled', 'type'],
          template: '<button :type="type || \'button\'" :disabled="disabled"><slot /></button>',
        },
        FlotoForm: {
          emits: ['submit'],
          template:
            '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
        },
        FlotoFormItem: {
          props: ['modelValue', 'label'],
          emits: ['update:modelValue'],
          template:
            '<label class="item">{{ label }}<input class="field" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /></label>',
        },
        MInput: {
          props: ['modelValue', 'type'],
          emits: ['update:modelValue'],
          template:
            '<textarea v-if="type === \'textarea\'" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><input v-else :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
      },
    },
  })
}

describe('a question an MCP tool asked while it ran', () => {
  beforeEach(() => continueRun.mockClear())

  it('is told apart from other pauses, and never shows the state the tool sealed', () => {
    expect(requirementKind(requirement)).toBe('tool_question')
    expect(toolQuestion(requirement)).not.toHaveProperty('requestState')
  })

  it('sends the answer for the key the tool asked under', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.text()).toContain(ASKED)
    expect(wrapper.text()).not.toContain('sealed-by-the-server')
    expect(wrapper.text()).not.toContain('INC-1')

    await wrapper.find('input.field').setValue('Medium')
    await wrapper.find('form').trigger('submit')

    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      {
        id: 'req-1',
        confirmed: true,
        input_responses: { [ASKED]: { action: 'accept', content: { value: 'Medium' } } },
      },
    ])
  })

  it('rejects with the note the user writes, and sends no answer', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    const reject = () => wrapper.findAll('button').find((b) => b.text() === 'decline')
    await reject().trigger('click')
    await wrapper.find('textarea').setValue('assign it to Priya instead')
    await reject().trigger('click')

    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: 'req-1', confirmed: false, note: 'assign it to Priya instead' },
    ])
  })

  it('labels a field by its title, or by its name when the tool gave none', async () => {
    const schema = {
      type: 'object',
      properties: { cc_emails: { type: 'string' }, due_on: { type: 'string', title: 'Due date' } },
    }
    const wrapper = mountPanel(
      asking({
        ...question,
        inputRequests: {
          q: {
            method: 'elicitation/create',
            params: { message: 'Who gets a copy?', requestedSchema: schema },
          },
        },
      })
    )
    await flushPromises()
    expect(wrapper.findAll('label.item').map((item) => item.text())).toEqual([
      'Cc emails',
      'Due date',
    ])
  })
})

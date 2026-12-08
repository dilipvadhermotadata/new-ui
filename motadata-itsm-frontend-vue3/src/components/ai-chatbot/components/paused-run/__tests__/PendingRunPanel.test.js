import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import frames from '../../../composables/__tests__/fixtures/tool-confirmation-frames.json'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const continueRun = vi.fn()
const messages = ref([])
const isStreaming = ref(false)
vi.mock('../../../composables/useAiChat', () => ({
  useAiChat: () => ({
    messages,
    isStreaming,
    continueRun,
    availableTools: ref([
      { id: 'reply_to_requester', name: 'Reply To Requester' },
      { id: 'ignore_approval', name: 'Ignore Approval', notShownToUser: ['approver_id'] },
      {
        id: 'request__unrelate_entity',
        name: 'Unrelate Entity',
        notShownToUser: ['link.relation_id'],
      },
      { id: 'builtin_web_search', name: 'Web Search', notShownToUser: ['api_key'] },
    ]),
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: ref('light_theme') }),
}))

import PendingRunPanel from '../PendingRunPanel.vue'

const confirmation = frames.team.pause.at(-1).requirements[0]
const question = frames.ask_user_team.pause.at(-1).requirements[0]
const input = frames.get_user_input_agent.pause.at(-1).requirements[0]

function waitOn(requirements, decisions = null) {
  messages.value = [
    {
      id: 'm1',
      type: 'paused_run',
      metadata: { runId: 'run', sessionId: 's', requirements, decisions },
    },
  ]
}

function mountPanel() {
  return mount(PendingRunPanel, {
    props: { message: messages.value[0] },
    global: {
      stubs: {
        MIcon: { template: '<i />' },
        MDivider: { template: '<hr />' },
        FlotoReadMore: { template: '<div><slot /></div>' },
        MTag: { template: '<span class="tag"><slot /></span>' },
        MButton: {
          props: ['disabled'],
          template: '<button :disabled="disabled"><slot /></button>',
        },
        FlotoFormItemReadOnly: {
          props: ['label'],
          template: '<div class="field"><label>{{ label }}</label><slot /></div>',
        },
        MRadioGroup: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          provide() {
            return { pick: (value) => this.$emit('update:modelValue', value) }
          },
          template: '<div><slot /></div>',
        },
        MRadio: {
          name: 'MRadio',
          props: ['value'],
          inject: ['pick'],
          template: '<label class="radio" @click="pick(value)"><slot /></label>',
        },
        MInput: {
          props: ['modelValue', 'type'],
          emits: ['update:modelValue'],
          template:
            '<textarea v-if="type === \'textarea\'" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><input v-else :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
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
            '<label>{{ label }}<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /></label>',
        },
      },
    },
  })
}

const button = (wrapper, label) => wrapper.findAll('button').find((b) => b.text() === label)
const option = (wrapper, label) =>
  wrapper.findAll('label.radio').find((r) => r.text().includes(label))

describe('PendingRunPanel', () => {
  beforeEach(() => {
    continueRun.mockClear()
    isStreaming.value = false
  })

  it('shows nothing when the run waits on nothing', () => {
    waitOn([])
    expect(mountPanel().html()).toBe('<!--v-if-->')
  })

  it('shows the call and its arguments, not the member, and continues on approve', async () => {
    waitOn([confirmation])
    const wrapper = mountPanel()
    expect(wrapper.find('h6').text()).toBe('Reply To Requester')
    expect(wrapper.find('[data-test="waiting"]').text()).toBe('waiting_for_your_answer')
    expect(wrapper.text()).not.toContain('Request Specialist')
    expect(wrapper.text()).toContain('Hello requester')

    await button(wrapper, 'accept').trigger('click')

    expect(continueRun).toHaveBeenCalledWith(messages.value[0], [
      { id: confirmation.id, confirmed: true },
    ])
  })

  it('names the approver and the record, and leaves out the id the user never sees', () => {
    const ignore = {
      ...confirmation,
      tool_execution: {
        ...confirmation.tool_execution,
        tool_name: 'ignore_approval',
        tool_args: {
          approver_id: 9183,
          approver_name: 'Asha Patel',
          record: 'INC-42',
          tool_call_reason: 'Asha is on leave',
        },
      },
    }
    waitOn([ignore])
    const wrapper = mountPanel()
    const labels = wrapper.findAll('.field label').map((label) => label.text())
    expect(labels).toEqual(['Approver name', 'Record'])
    expect(wrapper.text()).toContain('Asha Patel')
    expect(wrapper.text()).toContain('INC-42')
    expect(wrapper.text()).not.toContain('9183')
  })

  it('leaves out an id nested inside another argument', () => {
    const unrelate = {
      ...confirmation,
      tool_execution: {
        ...confirmation.tool_execution,
        tool_name: 'request__unrelate_entity',
        tool_args: {
          request_id: 'INC-42',
          link: { by: 'relation_id', relation_id: 5521, target_identifier: 'CHG-12' },
          tool_call_reason: 'Linked by mistake',
        },
      },
    }
    waitOn([unrelate])
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('INC-42')
    expect(wrapper.text()).toContain('CHG-12')
    expect(wrapper.text()).not.toContain('5521')
  })

  it('puts Decline on the left and Accept on the right', () => {
    waitOn([confirmation])
    const labels = mountPanel()
      .findAll('button')
      .map((b) => b.text())
    expect(labels.indexOf('decline')).toBeLessThan(labels.indexOf('accept'))
  })

  it('rejects with the note the user writes', async () => {
    waitOn([confirmation])
    const wrapper = mountPanel()
    await button(wrapper, 'decline').trigger('click')
    await wrapper.find('textarea').setValue('Mention the ETA')
    await button(wrapper, 'decline').trigger('click')

    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: confirmation.id, confirmed: false, note: 'Mention the ETA' },
    ])
  })

  it('steps through several calls and sends every answer at the end', async () => {
    const second = { ...confirmation, id: 'second' }
    waitOn([confirmation, second])
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('step_count')

    await button(wrapper, 'accept').trigger('click')
    expect(continueRun).not.toHaveBeenCalled()
    await button(wrapper, 'accept').trigger('click')

    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: confirmation.id, confirmed: true },
      { id: 'second', confirmed: true },
    ])
  })

  it('answers an ask_user question with the option chosen', async () => {
    waitOn([question])
    const wrapper = mountPanel()
    const asked = question.tool_execution.user_feedback_schema[0].question
    expect(wrapper.text()).toContain(asked)
    expect(button(wrapper, 'submit').attributes('disabled')).toBeDefined()

    await option(wrapper, 'High').trigger('click')
    await button(wrapper, 'submit').trigger('click')

    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: question.id, selections: { [asked]: ['High'] } },
    ])
  })

  it('answers an ask_user question in the user own words', async () => {
    waitOn([question])
    const wrapper = mountPanel()
    await option(wrapper, 'other').trigger('click')
    await wrapper.find('input').setValue('Medium, until Monday')
    await button(wrapper, 'submit').trigger('click')

    const asked = question.tool_execution.user_feedback_schema[0].question
    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: question.id, selections: { [asked]: ['Medium, until Monday'] } },
    ])
  })

  it('answers on Enter, but leaves Enter on a focused button to that button', async () => {
    waitOn([question])
    const wrapper = mountPanel()
    await option(wrapper, 'High').trigger('click')

    await button(wrapper, 'submit').trigger('keydown', { key: 'Enter' })
    expect(continueRun).not.toHaveBeenCalled()

    await wrapper.find('[data-test=ask-user]').trigger('keydown', { key: 'Enter' })
    const asked = question.tool_execution.user_feedback_schema[0].question
    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: question.id, selections: { [asked]: ['High'] } },
    ])
  })

  it('takes several questions one at a time, and sends only on Submit', async () => {
    const options = (labels) =>
      labels.map((label) => ({ label, description: `${label} described` }))
    const many = {
      id: 'many',
      tool_execution: {
        tool_name: 'ask_user',
        requires_user_input: true,
        user_feedback_schema: [
          {
            question: 'Which module?',
            options: options(['Incident', 'Change']),
            multi_select: false,
          },
          { question: 'Which priority?', options: options(['Low', 'High']), multi_select: false },
        ],
      },
    }
    waitOn([many])
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('Which module?')
    expect(wrapper.text()).not.toContain('Which priority?')

    // Picking an option only selects it; the next question waits for Next.
    await option(wrapper, 'Change').trigger('click')
    expect(wrapper.text()).not.toContain('Which priority?')
    await button(wrapper, 'next').trigger('click')
    expect(wrapper.text()).toContain('Which priority?')
    expect(continueRun).not.toHaveBeenCalled()

    await option(wrapper, 'High').trigger('click')
    expect(continueRun).not.toHaveBeenCalled()

    await button(wrapper, 'back').trigger('click')
    expect(wrapper.text()).toContain('Which module?')
    await button(wrapper, 'submit').trigger('click')
    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: 'many', selections: { 'Which module?': ['Change'], 'Which priority?': ['High'] } },
    ])
  })

  it('warns before sending with a question left open, then sends what is answered', async () => {
    const options = [{ label: 'A' }, { label: 'B' }]
    const two = {
      id: 'two',
      tool_execution: {
        tool_name: 'ask_user',
        requires_user_input: true,
        user_feedback_schema: [
          { question: 'First?', options, multi_select: false },
          { question: 'Second?', options, multi_select: false },
        ],
      },
    }
    waitOn([two])
    const wrapper = mountPanel()
    await option(wrapper, 'A').trigger('click')
    await button(wrapper, 'submit').trigger('click')
    expect(continueRun).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('unanswered')
    expect(wrapper.text()).toContain('submit_again_to_skip')

    await button(wrapper, 'submit').trigger('click')
    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: 'two', selections: { 'First?': ['A'], 'Second?': [] } },
    ])
  })

  it('sends the user own words on Enter in the Other box of the last question', async () => {
    waitOn([question])
    const wrapper = mountPanel()
    await option(wrapper, 'other').trigger('click')
    await wrapper.find('input').setValue('Medium, until Monday')
    await wrapper.find('input').trigger('keydown', { key: 'Enter' })

    const asked = question.tool_execution.user_feedback_schema[0].question
    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: question.id, selections: { [asked]: ['Medium, until Monday'] } },
    ])
  })

  it('skips an ask_user question with an empty answer', async () => {
    waitOn([question])
    const wrapper = mountPanel()
    await wrapper.find('i[title=skip]').trigger('click')

    const asked = question.tool_execution.user_feedback_schema[0].question
    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: question.id, selections: { [asked]: [] } },
    ])
  })

  it('sends the values filled in for get_user_input', async () => {
    waitOn([input])
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('Your email')

    await wrapper.find('input').setValue('ravi@example.com')
    // The form owns submit now (FlotoForm validates first); a detached jsdom form ignores a button click.
    await wrapper.find('form').trigger('submit')

    expect(continueRun).toHaveBeenCalledWith(expect.anything(), [
      { id: input.id, values: { email: 'ravi@example.com' } },
    ])
  })

  it('cannot be answered while a run is streaming', () => {
    waitOn([confirmation])
    isStreaming.value = true
    const wrapper = mountPanel()
    expect(button(wrapper, 'accept').attributes('disabled')).toBeDefined()
  })

  const call = (tool_args, tool_name = 'reply_to_requester') => ({
    ...confirmation,
    tool_execution: tool_name
      ? { ...confirmation.tool_execution, tool_name, tool_args }
      : undefined,
  })

  it('shows the reason in its own line and never as a field', () => {
    waitOn([call({ text: 'Hello', tool_call_reason: 'The user asked to reply.' })])
    const wrapper = mountPanel()
    expect(wrapper.find('[data-test="tool-call-reason"]').text()).toBe('The user asked to reply.')
    expect(wrapper.findAll('.field').map((f) => f.find('label').text())).toEqual(['Text'])
  })

  it('shows no reason line when the call has none', () => {
    for (const args of [
      { text: 'Hello' },
      { text: 'Hello', tool_call_reason: '  ' },
      { tool_call_reason: 7 },
    ]) {
      waitOn([call(args)])
      expect(mountPanel().find('[data-test="tool-call-reason"]').exists()).toBe(false)
    }
  })

  it('skips empty values, shows a list as tags and yes or no for a flag', () => {
    waitOn([
      call({
        subject: 'Laptop',
        cc_emails: null,
        notes: '',
        tags: [],
        extra: {},
        systems: ['Laptop', 'Dock'],
        urgent: true,
      }),
    ])
    const wrapper = mountPanel()
    expect(wrapper.findAll('.field').map((f) => f.find('label').text())).toEqual([
      'Subject',
      'Systems',
      'Urgent',
    ])
    expect(wrapper.findAll('.field .tag').map((tag) => tag.text())).toEqual(['Laptop', 'Dock'])
    expect(wrapper.text()).toContain('yes')
  })

  it('can still be answered when the call carries no arguments or an unknown tool', async () => {
    for (const requirement of [call(undefined), call({}, 'unknown_tool')]) {
      continueRun.mockClear()
      waitOn([requirement])
      const wrapper = mountPanel()
      expect(wrapper.findAll('.field')).toHaveLength(0)
      expect(wrapper.find('h6').text()).not.toBe('')
      await button(wrapper, 'accept').trigger('click')
      expect(continueRun).toHaveBeenCalledWith(messages.value[0], [
        { id: confirmation.id, confirmed: true },
      ])
    }
  })

  it('finds a built-in tool by its bare name, for the heading and the ids the user never sees', () => {
    waitOn([call({ query: 'printer jam', api_key: 'k-981' }, 'web_search')])
    const wrapper = mountPanel()
    expect(wrapper.find('h6').text()).toBe('Web Search')
    expect(wrapper.text()).toContain('printer jam')
    expect(wrapper.text()).not.toContain('k-981')
  })

  it('renders markdown and editor html in a value, and never a script', () => {
    waitOn([
      call({
        message: 'Please **restart** it',
        body: '<p>Hello <b>team</b></p><script>window.hacked = 1</script><img src=x onerror="window.hacked = 1">',
      }),
    ])
    const html = mountPanel().html()
    expect(html).toContain('<strong>restart</strong>')
    expect(html).toContain('<b>team</b>')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
  })

  it('shows a list of field and value pairs, and a nested object, as fields and never as JSON', () => {
    waitOn([
      call({
        request_id: 'INC-113',
        updates: [
          { field: 'solution', value: '**Diagnosis:** paper jam' },
          { field: 'priority', value: 'High' },
        ],
        requester: { name: 'Riya', vip: true },
      }),
    ])
    const wrapper = mountPanel()
    expect(wrapper.findAll('.field').map((f) => f.find('label').text())).toEqual([
      'Request id',
      'Solution',
      'Priority',
      'Requester',
      'Name',
      'Vip',
    ])
    expect(wrapper.html()).toContain('<strong>Diagnosis:</strong>')
    expect(wrapper.text()).not.toContain('"field"')
  })

  it('shows nothing for a requirement that carries no call', () => {
    waitOn([call(null, null)])
    expect(mountPanel().html()).toBe('<!--v-if-->')
  })
})

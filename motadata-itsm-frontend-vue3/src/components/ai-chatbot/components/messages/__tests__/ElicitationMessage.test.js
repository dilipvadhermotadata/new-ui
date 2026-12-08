import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('moment', () => ({
  default: (v) => ({
    valueOf: () => v || Date.now(),
  }),
}))

// Shared, controllable websocket mock. isResponded is now derived from
// elicitationHistory, so tests flip status here to simulate the store update.
const mockWebSocket = {
  acceptElicitation: vi.fn(() => true),
  declineElicitation: vi.fn(() => true),
  cancelElicitation: vi.fn(() => true),
  elicitationHistory: ref([]),
}

vi.mock('../../../composables/useAiChat', () => ({
  useAiChat: () => ({
    webSocket: mockWebSocket,
  }),
}))

vi.mock('../../../composables/useElicitationDataFetcher', () => ({
  useElicitationDataFetcher: () => ({
    fetchForSchema: vi.fn().mockResolvedValue(undefined),
  }),
}))

// Stub the form-api import chain (transitively pulls date/locale utils that
// throw "__translateJavaFormat" during the test environment).
vi.mock('@modules/form/form-api', () => ({
  getDependentValuesApi: vi.fn().mockResolvedValue([]),
}))

import ElicitationMessage from '../ElicitationMessage.vue'

describe('ElicitationMessage', () => {
  const defaultRequest = {
    id: 'req-1',
    message: 'Please confirm',
    schema: {
      properties: {
        name: { type: 'string', title: 'Name' },
      },
      required: ['name'],
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockWebSocket.elicitationHistory.value = []
  })

  // Simulate the store flipping an elicitation out of "pending" (what the
  // accept/decline/cancel WS calls trigger via updateElicitationStatus).
  function markResponded(id, status = 'declined') {
    mockWebSocket.elicitationHistory.value = [{ id, status }]
  }

  function mountCmp(request = defaultRequest) {
    return mount(ElicitationMessage, {
      props: { request },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays request message', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('Please confirm')
  })

  it('shows header with input required text', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('input_required')
  })

  it('shows confirm action text when no schema', () => {
    const wrapper = mountCmp({ message: 'Do it?' })
    expect(wrapper.text()).toContain('confirm_action')
  })

  it('renders form fields from schema', () => {
    const wrapper = mountCmp()
    // Has FlotoFormItem stubs
    expect(wrapper.html()).toContain('stub-FlotoFormItem')
  })

  it('schemaFields maps name and title from schema', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    const fields = state.schemaFields
    expect(fields.length).toBe(1)
    expect(fields[0].name).toBe('name')
    expect(fields[0].title).toBe('Name')
  })

  it('schemaFields marks required fields', () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    expect(state.schemaFields[0].required).toBe(true)
  })

  it('schemaFields includes enumOptions for enum fields', () => {
    const wrapper = mountCmp({
      message: 'Pick one',
      schema: {
        properties: { color: { type: 'string', title: 'Color', enum: ['red', 'blue'] } },
      },
    })
    const fields = wrapper.vm.$.setupState.schemaFields
    expect(fields[0].enum).toEqual(['red', 'blue'])
    expect(fields[0].enumOptions).toEqual([
      { label: 'red', value: 'red' },
      { label: 'blue', value: 'blue' },
    ])
  })

  it('schemaFields marks const fields', () => {
    const wrapper = mountCmp({
      message: 'Confirm',
      schema: {
        properties: { action: { type: 'string', title: 'Action', const: 'approve' } },
      },
    })
    const fields = wrapper.vm.$.setupState.schemaFields
    expect(fields[0].const).toBe('approve')
  })

  it('hasSchema is true when schema has properties', () => {
    const wrapper = mountCmp()
    expect(wrapper.vm.$.setupState.hasSchema).toBe(true)
  })

  it('hasSchema is false when no schema', () => {
    const wrapper = mountCmp({ message: 'Do it?' })
    expect(wrapper.vm.$.setupState.hasSchema).toBeFalsy()
  })

  it('handleAccept calls acceptElicitation with form data', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    await state.handleAccept()
    expect(mockWebSocket.acceptElicitation).toHaveBeenCalledWith(state.formData)
  })

  it('handleDecline calls declineElicitation', () => {
    const wrapper = mountCmp()
    wrapper.vm.$.setupState.handleDecline()
    expect(mockWebSocket.declineElicitation).toHaveBeenCalled()
  })

  it('handleCancel calls cancelElicitation', () => {
    const wrapper = mountCmp()
    wrapper.vm.$.setupState.handleCancel()
    expect(mockWebSocket.cancelElicitation).toHaveBeenCalled()
  })

  it('isResponded is derived from the elicitation store history', async () => {
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    expect(state.isResponded).toBe(false)
    markResponded('req-1')
    await wrapper.vm.$nextTick()
    expect(state.isResponded).toBe(true)
  })

  it('does not respond when the matching history item is still pending', async () => {
    const wrapper = mountCmp()
    markResponded('req-1', 'pending')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.isResponded).toBe(false)
  })

  it('handlers are no-ops once already responded', () => {
    markResponded('req-1')
    const wrapper = mountCmp()
    wrapper.vm.$.setupState.handleDecline()
    expect(mockWebSocket.declineElicitation).not.toHaveBeenCalled()
  })

  it('shows response_sent text after the store marks it responded', async () => {
    const wrapper = mountCmp()
    markResponded('req-1')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('response_sent')
  })

  // Improvement 40625: schemaFields type now prefers field['x-widget'] over
  // field.type so the AI chatbot renders the correct widget (e.g. note/textarea)
  // for custom-rule fields after a required-note submission.
  describe('schemaFields type resolution (x-widget)', () => {
    it('uses x-widget as the field type when present', () => {
      const wrapper = mountCmp({
        message: 'Add note',
        schema: {
          properties: {
            note: { type: 'string', title: 'Note', 'x-widget': 'textarea' },
          },
        },
      })
      const fields = wrapper.vm.$.setupState.schemaFields
      expect(fields[0].type).toBe('textarea')
    })

    it('x-widget overrides a different field.type', () => {
      const wrapper = mountCmp({
        message: 'Add note',
        schema: {
          properties: {
            note: { type: 'string', title: 'Note', 'x-widget': 'boolean' },
          },
        },
      })
      const fields = wrapper.vm.$.setupState.schemaFields
      // x-widget ('boolean') wins over the declared type ('string')
      expect(fields[0].type).toBe('boolean')
    })

    it('falls back to field.type when x-widget is absent', () => {
      const wrapper = mountCmp({
        message: 'Pick',
        schema: {
          properties: {
            agree: { type: 'boolean', title: 'Agree' },
          },
        },
      })
      const fields = wrapper.vm.$.setupState.schemaFields
      expect(fields[0].type).toBe('boolean')
    })

    it('renders the textarea branch when x-widget is "textarea"', () => {
      const wrapper = mountCmp({
        message: 'Add note',
        schema: {
          properties: {
            note: { type: 'string', title: 'Note', 'x-widget': 'textarea' },
          },
          required: ['note'],
        },
      })
      // textarea branch passes type="textarea" through to FlotoFormItem
      expect(wrapper.html()).toContain('type="textarea"')
    })

    it('renders the boolean checkbox branch when x-widget is "boolean"', () => {
      const wrapper = mountCmp({
        message: 'Confirm',
        schema: {
          properties: {
            accept: { type: 'string', title: 'Accept', 'x-widget': 'boolean' },
          },
        },
      })
      // boolean branch renders a FlotoCheckbox stub
      expect(wrapper.html()).toContain('stub-FlotoCheckbox')
    })

    it('treats an empty-string x-widget as absent and uses field.type', () => {
      const wrapper = mountCmp({
        message: 'Pick',
        schema: {
          properties: {
            agree: { type: 'boolean', title: 'Agree', 'x-widget': '' },
          },
        },
      })
      const fields = wrapper.vm.$.setupState.schemaFields
      // '' is falsy, so the || falls through to field.type
      expect(fields[0].type).toBe('boolean')
    })
  })
})

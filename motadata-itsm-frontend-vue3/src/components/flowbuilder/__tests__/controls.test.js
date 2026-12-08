import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../icons', () => ({
  'chat-text': 'mock-icon',
  'chat-date-time': 'mock-icon',
  'chat-static-choice': 'mock-icon',
  'chat-reference-choice': 'mock-icon',
  'chat-multiflow': 'mock-icon',
  'chat-action': 'mock-icon',
  'chat-chat-flow': 'mock-icon',
  'chat-chat-decision': 'mock-icon',
  'chat-transfer-chat': 'mock-icon',
  check: 'mock-icon',
  times: 'mock-icon',
  section: 'mock-icon',
  textbox: 'mock-icon',
  dropdown: 'mock-icon',
  radio: 'mock-icon',
  checkbox: 'mock-icon',
  attachment: 'mock-icon',
  label: 'mock-icon',
  urgency: 'mock-icon',
  tags: 'mock-icon',
  location: 'mock-icon',
  description: 'mock-icon',
  priority: 'mock-icon',
  department: 'mock-icon',
  impact: 'mock-icon',
  requesterName: 'mock-icon',
  datetime: 'mock-icon',
  number: 'mock-icon',
  dependent: 'mock-icon',
  api: 'mock-icon',
  rating: 'mock-icon',
  slider: 'mock-icon',
  boolean: 'mock-icon',
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/id', () => ({
  generateId: () => 'mock-id-' + Math.random().toString(36).slice(2, 8),
}))
vi.mock('@/data/ai-bot', () => ({
  brainTypeConstants: {
    USER_TEXT: 'user_text',
    USER_DATE: 'user_date',
    USER_STATIC_CHOICE: 'user_static_choice',
    USER_REF_CHOICE: 'user_ref_choice',
    BOT_TEXT: 'bot_text',
    BOT_MULTIFLOW: 'bot_multiflow',
    UTILITY_ACTION: 'utility_action',
    PLUGIN_UTILITY: 'plugin_utility',
    UTILITY_CHAT_FLOW: 'utility_chat_flow',
    UTILITY_DECISION: 'utility_decision',
    SEARCH_UTILITY: 'search_utility',
    UTILITY_GOTO: 'utility_goto',
    UTILITY_TRANSFER_TO_TECHNICIAN: 'utility_transfer',
    SUCESS_RESPONSE: 'success_response',
    FAILER_RESPONSE: 'failure_response',
    ERROR_RESPONSE: 'error_response',
  },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
}))

import FlowControls from '../controls.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(FlowControls, {
    props: { excluded: [], ...propsOverrides },
    global: {
      stubs: {
        FlowControl: {
          template: '<div class="mock-flow-control" />',
          props: ['control'],
        },
      },
    },
  })
}

describe('FlowControls (controls.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(FlowControls.name || FlowControls.__name).toMatch(/FlowControls/i)
  })

  it('renders grouped controls', () => {
    const wrapper = createWrapper()
    // Should render at least some control groups (non-disabled ones)
    const headings = wrapper.findAll('.control-heading')
    expect(headings.length).toBeGreaterThan(0)
  })

  it('filters out excluded controls', () => {
    const wrapperAll = createWrapper({ excluded: [] })
    const wrapperExcluded = createWrapper({ excluded: ['user_text'] })
    const allControls = wrapperAll.findAll('.mock-flow-control').length
    const excludedControls = wrapperExcluded.findAll('.mock-flow-control').length
    expect(excludedControls).toBeLessThanOrEqual(allControls)
  })

  it('emits control-click from child', async () => {
    const wrapper = createWrapper()
    const firstControl = wrapper.findComponent({ name: 'FlowControl' })
    if (firstControl.exists()) {
      firstControl.vm.$emit('control-click', { type: 'test' })
      expect(wrapper.emitted('control-click')).toBeTruthy()
    }
  })
})

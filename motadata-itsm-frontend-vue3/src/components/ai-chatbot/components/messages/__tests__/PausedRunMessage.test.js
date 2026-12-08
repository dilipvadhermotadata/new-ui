import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import frames from '../../../composables/__tests__/fixtures/tool-confirmation-frames.json'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../composables/useAiChat', () => ({
  useAiChat: () => ({
    isStreaming: ref(false),
    availableTools: ref([{ id: 'reply_to_requester', name: 'Reply To Requester' }]),
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: ref('light_theme') }),
}))

import PausedRunMessage from '../PausedRunMessage.vue'

const confirmation = frames.team.pause.at(-1).requirements[0]

function mountRecord(metadata) {
  return mount(PausedRunMessage, {
    props: { message: { id: 'm1', metadata } },
    global: {
      stubs: {
        MIcon: { template: '<i />' },
        MDivider: { template: '<hr />' },
        MTag: { template: '<span class="tag"><slot /></span>' },
        MButton: { template: '<button><slot /></button>' },
        StatusIcon: { props: ['status'], template: '<span class="status">{{ status }}</span>' },
        FlotoFormItemReadOnly: {
          props: ['label'],
          template: '<div class="field"><label>{{ label }}</label><slot /></div>',
        },
      },
    },
  })
}

describe('PausedRunMessage', () => {
  it('shows the call to answer, in the conversation, while the run waits', () => {
    const wrapper = mountRecord({ requirements: [confirmation], decisions: null })
    expect(wrapper.find('[data-test="pending-run-panel"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Hello requester')
    expect(wrapper.text()).toContain('accept')
  })

  it('shows nothing once the call is answered or skipped: the step in the trail carries the answer', () => {
    for (const decisions of [
      [{ id: confirmation.id, confirmed: true }],
      [{ id: confirmation.id, confirmed: false, note: 'x' }],
      [],
    ]) {
      expect(mountRecord({ requirements: [confirmation], decisions }).html()).toBe('<!--v-if-->')
    }
  })
})

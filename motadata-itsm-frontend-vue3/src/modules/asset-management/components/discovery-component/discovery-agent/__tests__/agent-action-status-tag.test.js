import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const { theme, getTagStyleFromColor } = vi.hoisted(() => ({
  theme: { value: 'light_theme' },
  getTagStyleFromColor: vi.fn((color, th) => ({ color, th })),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ tc: (k) => `tc:${k}` }) }))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: ref(theme.value) }),
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor,
  colors: {
    'neutral-lighter': 'C-neutral-lighter',
    'warning-light': 'C-warning-light',
    primary: 'C-primary',
    success: 'C-success',
    'success-partial': 'C-success-partial',
    'neutral-regular': 'C-neutral-regular',
    'neutral-light': 'C-neutral-light',
    error: 'C-error',
  },
}))

import AgentActionStatusTag from '../agent-action-status-tag.vue'

const mountTag = (status) =>
  mount(AgentActionStatusTag, {
    props: { status },
    global: {
      stubs: { MTag: { template: '<span class="m-tag"><slot /></span>' } },
    },
  })

describe('AgentActionStatusTag', () => {
  beforeEach(() => {
    getTagStyleFromColor.mockClear()
    theme.value = 'light_theme'
  })

  it('shows a placeholder and no tag when there is no status', () => {
    const w = mountTag(undefined)
    expect(w.text()).toBe('---')
    expect(w.find('.m-tag').exists()).toBe(false)
  })

  it('shows a placeholder for an empty status string', () => {
    expect(mountTag('').text()).toBe('---')
  })

  it('renders the translated status label', () => {
    expect(mountTag('completed').text()).toBe('tc:completed')
  })

  it.each([
    ['draft', 'C-neutral-lighter'],
    ['ready_to_deploy', 'C-warning-light'],
    ['in_progress', 'C-primary'],
    ['completed', 'C-success'],
    ['partial_completed', 'C-success-partial'],
    ['cancelled', 'C-neutral-regular'],
    ['expired', 'C-neutral-light'],
    ['awaiting_endpoint_delivery', 'C-warning-light'],
    ['queued_on_endpoint', 'C-warning-light'],
    ['installing', 'C-primary'],
    ['successful', 'C-success'],
    ['failed', 'C-error'],
  ])('maps %s to its colour', (status, color) => {
    mountTag(status)
    expect(getTagStyleFromColor).toHaveBeenCalledWith(color, 'light_theme')
  })

  it('falls back to the neutral colour for an unknown status', () => {
    const w = mountTag('something_new')
    expect(getTagStyleFromColor).toHaveBeenCalledWith('C-neutral-lighter', 'light_theme')
    expect(w.text()).toBe('tc:something_new')
  })

  it('passes the current theme so the tag stays readable in dark mode', () => {
    theme.value = 'dark_theme'
    mountTag('failed')
    expect(getTagStyleFromColor).toHaveBeenCalledWith('C-error', 'dark_theme')
  })
})

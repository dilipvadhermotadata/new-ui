import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import DetailTourTrigger from '../detail-tour-trigger.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

// The global MTooltip stub renders only its default slot; the button lives in #trigger.
const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /><span class="tip"><slot /></span></div>' },
  MButton: {
    props: ['variant', 'shadow'],
    emits: ['click'],
    template: '<button v-bind="$attrs" @click="$emit(\'click\')"><slot name="icon" /></button>',
  },
  MIcon: { props: ['name', 'size'], template: '<i :data-name="name" />' },
}

const build = (provide = {}) => mount(DetailTourTrigger, { global: { stubs, provide } })

describe('detail-tour-trigger', () => {
  it('renders nothing where no tour is provided', () => {
    expect(build().find('button').exists()).toBe(false)
  })

  it('replays the tour on click and is skipped by the tour itself', async () => {
    const startDetailTour = vi.fn()
    const w = build({ startDetailTour })
    const button = w.find('button')
    expect(button.attributes('aria-label')).toBe('in_app_user_guide')
    expect(button.attributes()).toHaveProperty('data-tour-skip')
    expect(button.classes()).toContain('sidebar-v2-shell-icon-btn')
    expect(w.find('i').attributes('data-name')).toBe('lucide-book-open')
    await button.trigger('click')
    expect(startDetailTour).toHaveBeenCalledTimes(1)
  })
})

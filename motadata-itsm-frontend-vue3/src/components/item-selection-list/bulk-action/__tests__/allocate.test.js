import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

import Allocate from '../allocate.vue'

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {} } })

const mountComp = (props = {}) =>
  mount(Allocate, {
    props: { ...props },
    global: { plugins: [i18n] },
  })

describe('Allocate', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays the allocate text', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('allocate')
  })

  it('renders a FlotoAnchorLink stub', () => {
    const wrapper = mountComp()
    const anchor = wrapper.find('.stub-FlotoAnchorLink')
    expect(anchor.exists()).toBe(true)
  })
})

import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('aieditor/dist/style.css', () => ({}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))

import FreeTextContent from '../free-text-content.vue'

describe('FreeTextContent', () => {
  it('renders the note as HTML with scripts stripped', () => {
    const wrapper = mount(FreeTextContent, {
      props: { note: { content: '<p>Hello <b>team</b></p><script>alert(1)</script>' } },
    })
    expect(wrapper.find('b').text()).toBe('team')
    expect(wrapper.html()).not.toContain('<script')
  })

  it.each([[{ content: '' }], [{}]])('shows the placeholder for an empty note %j', (note) => {
    const wrapper = mount(FreeTextContent, { props: { note } })
    expect(wrapper.text()).toBe('nothing_written_yet')
  })
})

import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EmailHtmlView from '../email-html-view.vue'

const shadowOf = (wrapper) => wrapper.find('.email-html-view').element.shadowRoot

describe('EmailHtmlView', () => {
  it('renders the email HTML inside a shadow root so page CSS cannot restyle it', () => {
    const wrapper = mount(EmailHtmlView, { props: { html: '<p>Hi <b>team</b></p>' } })
    expect(shadowOf(wrapper).querySelector('p b').textContent).toBe('team')
  })

  it('inherits font and line-height from the app, overriding the all:initial reset', () => {
    const wrapper = mount(EmailHtmlView, { props: { html: '<p>Portal reply</p>' } })
    const root = shadowOf(wrapper)
    expect(root.querySelector('.reset').classList).toContain('inherit-font')
    // jsdom computes no shadow styles, so pin the cascade order: inherit must come after all:initial.
    expect(root.querySelector('style').textContent).toMatch(
      /\.reset\{all:initial[^}]*\}.*\.inherit-font\{font:inherit;line-height:inherit\}/
    )
  })

  it("keeps the email's own inline font size", () => {
    const wrapper = mount(EmailHtmlView, {
      props: { html: '<p style="font-size: 20px">mail</p>' },
    })
    expect(shadowOf(wrapper).querySelector('p').style.fontSize).toBe('20px')
  })

  it("keeps the email's own inline font", () => {
    const wrapper = mount(EmailHtmlView, {
      props: { html: '<p style="font-family: Arial">mail</p>' },
    })
    expect(shadowOf(wrapper).querySelector('p').style.fontFamily).toBe('Arial')
  })

  it('strips script tags before rendering received mail', () => {
    const wrapper = mount(EmailHtmlView, {
      props: { html: '<p>ok</p><script>alert(1)</script>' },
    })
    expect(shadowOf(wrapper).querySelector('script')).toBeNull()
  })

  it('re-renders when the html prop changes', async () => {
    const wrapper = mount(EmailHtmlView, { props: { html: '<p>first</p>' } })
    await wrapper.setProps({ html: '<p>second</p>' })
    expect(shadowOf(wrapper).textContent).toContain('second')
    expect(shadowOf(wrapper).textContent).not.toContain('first')
  })

  it('opens the image preview with the image source on double-click', async () => {
    const wrapper = mount(EmailHtmlView, {
      props: { html: '<img src="https://files.test/logo.png">' },
      global: { stubs: { Teleport: true } },
    })
    const img = shadowOf(wrapper).querySelector('img')
    img.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }))
    await nextTick()
    const modal = wrapper.findComponent({ name: 'ImagePreviewModal' })
    expect(modal.props('open')).toBe(true)
    expect(modal.props('imageSrc')).toBe('https://files.test/logo.png')
  })
})

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useEditorFullscreen } from '@composables/useEditorFullscreen'

function setFullscreenElement(el) {
  Object.defineProperty(document, 'fullscreenElement', {
    value: el,
    configurable: true,
    writable: true,
  })
}

// Mounted so the composable's onMounted/onBeforeUnmount hooks actually run.
// The inner node stands in for the rich editor's own (hidden) toolbar button.
function mountWith({ withButton = true } = {}) {
  let api
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useEditorFullscreen()
        return () =>
          h(
            'div',
            { ref: api.elementRef },
            withButton ? [h('div', { class: 'fullscreen-button' })] : []
          )
      },
    }),
    { attachTo: document.body }
  )
  const button = wrapper.element.querySelector('.fullscreen-button')
  const clicks = vi.fn()
  button?.addEventListener('click', clicks)
  return { wrapper, api, button, clicks }
}

describe('useEditorFullscreen', () => {
  beforeEach(() => {
    setFullscreenElement(null)
    document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
  })

  // Only the editor expands, so the toggle drives the editor's own button
  // instead of requesting fullscreen on the card.
  it('clicks the rich editor fullscreen button', () => {
    const { api, clicks } = mountWith()
    api.toggle()
    expect(clicks).toHaveBeenCalled()
  })

  it('does nothing when no editor button is rendered', () => {
    const { api } = mountWith({ withButton: false })
    expect(() => api.toggle()).not.toThrow()
  })

  // The flag is mirrored from the event, not set by toggle — Esc exits without
  // telling us, and the header icon has to follow.
  it('tracks fullscreenchange rather than the toggle', () => {
    const { api, button } = mountWith()
    api.toggle()
    expect(api.isFullscreen.value).toBe(false)

    setFullscreenElement(button)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(true)

    setFullscreenElement(null)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(false)
  })

  // Fullscreen owned by something else on the page must not light up this header.
  it('ignores fullscreen outside the bound card', () => {
    const { api } = mountWith()
    setFullscreenElement(document.body)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(false)
  })

  it('exitIfActive only exits when the card owns fullscreen', async () => {
    const { api, button, clicks } = mountWith()
    await api.exitIfActive()
    expect(clicks).not.toHaveBeenCalled()

    setFullscreenElement(button)
    await api.exitIfActive()
    expect(clicks).toHaveBeenCalled()
  })

  // No button to click (editor already gone) — fall back to the browser API so
  // the page never unmounts while still fullscreen.
  it('exitIfActive falls back to exitFullscreen without a button', async () => {
    const { wrapper, api } = mountWith({ withButton: false })
    setFullscreenElement(wrapper.element)
    await api.exitIfActive()
    expect(document.exitFullscreen).toHaveBeenCalled()
  })

  it('stops listening after unmount', () => {
    const { wrapper, api, button } = mountWith()
    wrapper.unmount()
    setFullscreenElement(button)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(false)
  })
})

import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h, shallowRef as ref } from 'vue'
import { mount } from '@vue/test-utils'

import { useTileFullscreen } from '../useTileFullscreen'

const setFullscreenElement = (el) =>
  Object.defineProperty(document, 'fullscreenElement', { value: el, configurable: true })

const mountHost = (elRef) => {
  let api
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useTileFullscreen(elRef)
        return () => h('div')
      },
    })
  )
  return { api, wrapper }
}

describe('useTileFullscreen', () => {
  afterEach(() => {
    setFullscreenElement(null)
    delete document.exitFullscreen
  })

  it('requests fullscreen on the tile element', () => {
    const el = { requestFullscreen: vi.fn() }
    const { api, wrapper } = mountHost(ref(el))
    api.toggle()
    expect(el.requestFullscreen).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('falls back to the webkit-prefixed request', () => {
    const el = { webkitRequestFullscreen: vi.fn() }
    const { api, wrapper } = mountHost(ref(el))
    api.toggle()
    expect(el.webkitRequestFullscreen).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('does nothing when the element has no fullscreen api or no element is bound', () => {
    const noApi = mountHost(ref({}))
    expect(() => noApi.api.toggle()).not.toThrow()
    noApi.wrapper.unmount()
    const empty = mountHost(ref(null))
    expect(() => empty.api.toggle()).not.toThrow()
    empty.wrapper.unmount()
  })

  it('exits fullscreen when something is already fullscreen', () => {
    document.exitFullscreen = vi.fn()
    const el = { requestFullscreen: vi.fn() }
    setFullscreenElement(el)
    const { api, wrapper } = mountHost(ref(el))
    api.toggle()
    expect(document.exitFullscreen).toHaveBeenCalledTimes(1)
    expect(el.requestFullscreen).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('tracks fullscreenchange for its own element and stops after unmount', () => {
    const el = {}
    const { api, wrapper } = mountHost(ref(el))
    expect(api.isFullscreen.value).toBe(false)

    setFullscreenElement(el)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(true)

    setFullscreenElement({})
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(false)

    wrapper.unmount()
    setFullscreenElement(el)
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(api.isFullscreen.value).toBe(false)
  })
})

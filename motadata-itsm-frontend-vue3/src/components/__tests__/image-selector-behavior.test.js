import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({ post: vi.fn(), errorNotification: vi.fn() }))

vi.mock('@api', () => ({ default: { post: (...a) => h.post(...a) } }))
vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: h.errorNotification }),
}))
vi.mock('@composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))

import ImageSelector from '@components/image-selector.vue'

const stubs = {
  FlotoAnchorLink: { emits: ['click'], template: '<a @click="$emit(\'click\')"><slot /></a>' },
}

let wrapper
const mountIt = (props = {}) => {
  wrapper = mount(ImageSelector, { props, global: { stubs }, attachTo: document.body })
  return wrapper
}
const pick = async (file) => {
  const input = wrapper.find('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: file ? [file] : [], configurable: true })
  await input.trigger('change')
}
const png = (name = 'a.png', type = 'image/png') => new File(['x'], name, { type })

let created
beforeEach(() => {
  vi.clearAllMocks()
  created = 0
  URL.createObjectURL = vi.fn(() => `blob:${++created}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
})

describe('ImageSelector behavior', () => {
  it('shows placeholder text and opens the file dialog on click when empty', async () => {
    mountIt()
    expect(wrapper.text()).toContain('select_image')
    const click = vi.spyOn(wrapper.find('input[type="file"]').element, 'click')
    await wrapper.find('.profile-picture-container').trigger('mousedown')
    expect(click).toHaveBeenCalled()
  })

  it('"change" link opens the file dialog even when an image exists', async () => {
    mountIt({ modelValue: '/a.png' })
    const click = vi.spyOn(wrapper.find('input[type="file"]').element, 'click')
    await wrapper.findAll('a')[0].trigger('click')
    expect(click).toHaveBeenCalled()
  })

  it.each([
    ['image/jpeg', true],
    ['image/jpg', true],
    ['image/png', true],
    ['image/svg+xml', true],
    ['image/gif', false],
    ['application/pdf', false],
  ])('file type %s accepted=%s', async (type, ok) => {
    mountIt()
    await pick(png('f', type))
    if (ok) {
      expect(wrapper.find('img').attributes('src')).toBe('blob:1')
      expect(h.errorNotification).not.toHaveBeenCalled()
    } else {
      expect(wrapper.find('img').exists()).toBe(false)
      expect(h.errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'unsupported_file_type' })
      )
      expect(URL.createObjectURL).not.toHaveBeenCalled()
    }
  })

  it('ignores a cancelled file dialog', async () => {
    mountIt()
    await pick(null)
    expect(h.errorNotification).not.toHaveBeenCalled()
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('revokes the previous blob when a new file replaces it, and resets zoom', async () => {
    mountIt()
    await pick(png())
    await wrapper.find('.profile-picture-container').trigger('wheel', { deltaY: -1 })
    await pick(png('b.png'))
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1')
    expect(wrapper.find('img').attributes('src')).toBe('blob:2')
    expect(wrapper.find('img').attributes('style')).toContain('scale(1)')
  })

  it('does not revoke a non-blob model image when replaced', async () => {
    mountIt({ modelValue: '/a.png' })
    await pick(png())
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
  })

  it('remove emits events, clears preview, blob and file input', async () => {
    mountIt({
      modelValue: '/a.png',
      'onUpdate:modelValue': (v) => wrapper.setProps({ modelValue: v }),
    })
    await pick(png())
    await wrapper.findAll('a')[1].trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([''])
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(await wrapper.vm.getFile()).toBeUndefined()
  })

  it('follows modelValue changes until the user edits', async () => {
    mountIt({ modelValue: '/a.png' })
    await wrapper.setProps({ modelValue: '/b.png' })
    expect(wrapper.find('img').attributes('src')).toBe('/b.png')
    await pick(png())
    await wrapper.setProps({ modelValue: '/c.png' })
    expect(wrapper.find('img').attributes('src')).toBe('blob:1')
  })

  describe('zoom and drag', () => {
    const container = () => wrapper.find('.profile-picture-container')
    const style = () => wrapper.find('img').attributes('style')

    it('wheel zooms in/out with limits and ignores empty state', async () => {
      mountIt()
      await container().trigger('wheel', { deltaY: -1 })
      expect(wrapper.vm.$.setupState.scale).toBe(1)

      wrapper.unmount()
      mountIt({ modelValue: '/a.png' })
      await container().trigger('wheel', { deltaY: -1 })
      expect(style()).toContain('scale(1.01)')
      await container().trigger('wheel', { deltaY: 1 })
      await container().trigger('wheel', { deltaY: 1 })
      expect(style()).toContain('scale(0.99)')

      wrapper.vm.$.setupState.scale = 0.2
      await container().trigger('wheel', { deltaY: 1 })
      expect(wrapper.vm.$.setupState.scale).toBe(0.2)
      wrapper.vm.$.setupState.scale = 5
      await container().trigger('wheel', { deltaY: -1 })
      expect(wrapper.vm.$.setupState.scale).toBe(5)
    })

    it('mouse drag moves the image and stops on mouseup', async () => {
      mountIt({ modelValue: '/a.png' })
      await container().trigger('mousedown', { clientX: 10, clientY: 10 })
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 30, clientY: 25 }))
      await flushPromises()
      expect(style()).toContain('translate(20px, 15px)')
      expect(style()).toContain('grabbing')

      document.dispatchEvent(new MouseEvent('mouseup'))
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 99, clientY: 99 }))
      await flushPromises()
      expect(style()).toContain('translate(20px, 15px)')
      expect(style()).toContain('grab')
    })

    it('touch drag works and unmount removes listeners', async () => {
      mountIt({ modelValue: '/a.png' })
      await container().trigger('touchstart', { touches: [{ clientX: 0, clientY: 0 }] })
      const state = wrapper.vm.$.setupState
      const ev = new Event('touchmove', { cancelable: true })
      ev.touches = [{ clientX: 5, clientY: 6 }]
      document.dispatchEvent(ev)
      expect(state.position).toEqual({ x: 5, y: 6 })
      wrapper.unmount()
      const ev2 = new Event('touchmove', { cancelable: true })
      ev2.touches = [{ clientX: 50, clientY: 60 }]
      document.dispatchEvent(ev2)
      expect(state.position).toEqual({ x: 5, y: 6 })
    })
  })

  describe('getFile', () => {
    it('is undefined when nothing was edited', async () => {
      mountIt({ modelValue: '/a.png' })
      expect(await wrapper.vm.getFile()).toBeUndefined()
    })

    let drawImage
    const fakeCanvas = (blob) => {
      drawImage = vi.fn()
      const real = document.createElement.bind(document)
      vi.spyOn(document, 'createElement').mockImplementation((tag) =>
        tag === 'canvas'
          ? { getContext: () => ({ drawImage }), toBlob: (cb) => cb(blob) }
          : real(tag)
      )
    }
    const fakeImage = (w, h2, fail = false) => {
      global.Image = class {
        set src(_) {
          this.naturalWidth = w
          this.naturalHeight = h2
          setTimeout(() => (fail ? this.onerror() : this.onload()))
        }
      }
    }
    const sizeContainer = () => {
      const el = wrapper.find('.profile-picture-container').element
      Object.defineProperty(el, 'offsetWidth', { value: 100 })
      Object.defineProperty(el, 'offsetHeight', { value: 100 })
    }

    it.each([
      ['wide', 200, 100],
      ['tall', 100, 200],
    ])('uploads the cropped %s blob and returns file refs', async (_n, w, hh) => {
      vi.useFakeTimers()
      fakeImage(w, hh)
      mountIt()
      await pick(png('me.png'))
      sizeContainer()
      const blob = new Blob(['b'])
      fakeCanvas(blob)
      h.post.mockResolvedValue({ realName: 'me.png', refFileName: 'r1', extra: 1 })

      const p = wrapper.vm.getFile()
      await vi.runAllTimersAsync()
      expect(await p).toEqual({ realName: 'me.png', refFileName: 'r1' })

      const [url, form, opts] = h.post.mock.calls[0]
      expect(url).toBe('upload/file')
      expect(form.get('file').name).toBe('me.png')
      expect(opts.notify).toBe(true)
      expect(opts.transformRequest[0]('raw')).toBe('raw')
      expect(drawImage).toHaveBeenCalledWith(
        expect.anything(),
        expect.any(Number),
        expect.any(Number),
        expect.any(Number),
        expect.any(Number),
        0,
        0,
        200,
        200
      )
      vi.useRealTimers()
    })

    it('falls back to profile.png when the file has no name', async () => {
      vi.useFakeTimers()
      fakeImage(100, 100)
      mountIt({ modelValue: '/a.png' })
      sizeContainer()
      fakeCanvas(new Blob(['b']))
      h.post.mockResolvedValue({})
      wrapper.vm.$.setupState.isDirty = true
      global.fetch = vi.fn().mockResolvedValue({ blob: () => Promise.resolve(new Blob(['i'])) })

      const p = wrapper.vm.getFile()
      await vi.runAllTimersAsync()
      await p
      expect(global.fetch).toHaveBeenCalledWith('/a.png', { credentials: 'include' })
      expect(h.post.mock.calls[0][1].get('file').name).toBe('profile.png')
      vi.useRealTimers()
    })

    it.each([
      ['image fails to load', () => fakeImage(0, 0, true)],
      ['image has no dimensions', () => fakeImage(0, 0)],
    ])('returns undefined without uploading when %s', async (_n, setup) => {
      vi.useFakeTimers()
      setup()
      mountIt()
      await pick(png())
      sizeContainer()
      const p = wrapper.vm.getFile()
      await vi.runAllTimersAsync()
      expect(await p).toBeUndefined()
      expect(h.post).not.toHaveBeenCalled()
      vi.useRealTimers()
    })

    it('returns undefined when remote fetch fails', async () => {
      mountIt({ modelValue: '/a.png' })
      wrapper.vm.$.setupState.isDirty = true
      global.fetch = vi.fn().mockRejectedValue(new Error('net'))
      expect(await wrapper.vm.getFile()).toBeUndefined()
      expect(h.post).not.toHaveBeenCalled()
    })

    it('returns undefined when canvas yields no blob', async () => {
      vi.useFakeTimers()
      fakeImage(100, 100)
      mountIt()
      await pick(png())
      sizeContainer()
      fakeCanvas(null)
      const p = wrapper.vm.getFile()
      await vi.runAllTimersAsync()
      expect(await p).toBeUndefined()
      expect(h.post).not.toHaveBeenCalled()
      vi.useRealTimers()
    })

    it('propagates upload API failure to the caller', async () => {
      vi.useFakeTimers()
      fakeImage(100, 100)
      mountIt()
      await pick(png())
      sizeContainer()
      fakeCanvas(new Blob(['b']))
      h.post.mockRejectedValue(new Error('500'))
      const p = wrapper.vm.getFile()
      const assertion = expect(p).rejects.toThrow('500')
      await vi.runAllTimersAsync()
      await assertion
      vi.useRealTimers()
    })
  })
})

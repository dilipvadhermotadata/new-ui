import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@api', () => ({
  default: { post: vi.fn().mockResolvedValue({ realName: 'test.png', refFileName: 'ref123' }) },
}))

import ImageSelector from '@components/image-selector.vue'

describe('ImageSelector', () => {
  const wrap = (props = {}) =>
    mount(ImageSelector, {
      props: { modelValue: undefined, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders change and remove links', () => {
    const w = wrap()
    expect(w.text()).toContain('change')
    expect(w.text()).toContain('remove')
  })

  it('renders hidden file input', () => {
    const w = wrap()
    const input = w.find('input[type="file"]')
    expect(input.exists()).toBe(true)
    expect(input.attributes('style')).toContain('display: none')
  })

  it('shows image when modelValue is provided', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('img').attributes('src')).toBe('/img/avatar.png')
  })

  it('does not show image when no value', () => {
    const w = wrap()
    expect(w.find('.profile-picture-image').exists()).toBe(false)
  })

  it('emits remove and update:modelValue on remove', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    w.vm.$.setupState.handleRemoveProfilePicture()
    expect(w.emitted('remove')).toBeTruthy()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([''])
  })

  it('applies circle class when circle prop is true', () => {
    const w = wrap({ circle: true })
    expect(w.find('.circle').exists()).toBe(true)
  })

  it('applies bordered class when bordered prop is true', () => {
    const w = wrap({ bordered: true })
    expect(w.find('.bordered-image').exists()).toBe(true)
  })

  it('isDirty initializes to false', () => {
    const w = wrap()
    expect(w.vm.$.setupState.isDirty).toBe(false)
  })

  it('isDragging initializes to false', () => {
    const w = wrap()
    expect(w.vm.$.setupState.isDragging).toBe(false)
  })

  it('position initializes to {x: 0, y: 0}', () => {
    const w = wrap()
    expect(w.vm.$.setupState.position).toEqual({ x: 0, y: 0 })
  })

  it('displayImage returns modelValue when no currentImage', () => {
    const w = wrap({ modelValue: '/img/test.png' })
    expect(w.vm.$.setupState.displayImage).toBe('/img/test.png')
  })

  it('displayImage is falsy when no modelValue and no currentImage', () => {
    const w = wrap()
    expect(w.vm.$.setupState.displayImage).toBeFalsy()
  })

  it('handleRemoveProfilePicture sets isDirty to false', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    w.vm.$.setupState.isDirty = true
    w.vm.$.setupState.handleRemoveProfilePicture()
    expect(w.vm.$.setupState.isDirty).toBe(false)
  })

  it('handleRemoveProfilePicture clears currentImage', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    w.vm.$.setupState.currentImage = '/img/avatar.png'
    w.vm.$.setupState.handleRemoveProfilePicture()
    expect(w.vm.$.setupState.currentImage).toBeNull()
  })

  it('stopDrag sets isDragging to false', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    w.vm.$.setupState.isDragging = true
    w.vm.$.setupState.stopDrag()
    expect(w.vm.$.setupState.isDragging).toBe(false)
  })

  it('imageStyle contains translate with initial zero position', () => {
    const w = wrap()
    const style = w.vm.$.setupState.imageStyle
    expect(style.transform).toBe('translate(0px, 0px) scale(1)')
  })

  it('getFile resolves undefined when isDirty is false', async () => {
    const w = wrap()
    const result = await w.vm.$.setupState.getFile()
    expect(result).toBeUndefined()
  })

  it('startDrag does nothing when no image', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.startDrag({ clientX: 5, clientY: 5 })
    expect(state.isDragging).toBe(false)
  })

  it('startDrag enables dragging when image present', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    const state = w.vm.$.setupState
    state.startDrag({ clientX: 10, clientY: 20 })
    expect(state.isDragging).toBe(true)
    state.stopDrag()
  })

  it('onDrag is a no-op when not dragging', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    const initial = { ...state.position }
    state.onDrag({ preventDefault: () => {}, clientX: 99, clientY: 99 })
    expect(state.position).toEqual(initial)
  })

  it('onDrag updates position when dragging', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    const state = w.vm.$.setupState
    state.startDrag({ clientX: 0, clientY: 0 })
    state.onDrag({ preventDefault: () => {}, clientX: 30, clientY: 40 })
    expect(state.position.x).toBe(30)
    expect(state.position.y).toBe(40)
    expect(state.isDirty).toBe(true)
    state.stopDrag()
  })

  it('handleWheel zooms in on wheel up', () => {
    const w = wrap({ modelValue: '/img/avatar.png' })
    const state = w.vm.$.setupState
    // Provide a containerRef so handleWheel proceeds
    state.containerRef = {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    }
    const before = state.scale
    state.handleWheel({ deltaY: -1, clientX: 50, clientY: 50 })
    expect(state.scale).toBeGreaterThan(before)
    expect(state.isDirty).toBe(true)
  })

  it('handleWheel does nothing when displayImage is falsy', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    const before = state.scale
    state.handleWheel({ deltaY: -1, clientX: 50, clientY: 50 })
    expect(state.scale).toBe(before)
  })

  it('handleSelectFile clicks the file input', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    const click = vi.fn()
    state.fileInput = { click }
    state.handleSelectFile()
    expect(click).toHaveBeenCalled()
  })

  it('handleFileSelect ignores empty file list', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.handleFileSelect({ target: { files: [] } })
    expect(state.isDirty).toBe(false)
  })

  it('handleFileSelect rejects unsupported file types', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    const file = new File(['x'], 'doc.txt', { type: 'text/plain' })
    state.handleFileSelect({ target: { files: [file] } })
    expect(state.isDirty).toBe(false)
  })

  it('handleFileSelect accepts png file', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    // Stub URL.createObjectURL
    global.URL.createObjectURL = vi.fn(() => 'blob:fake')
    const file = new File(['x'], 'p.png', { type: 'image/png' })
    state.handleFileSelect({ target: { files: [file] } })
    expect(state.isDirty).toBe(true)
    expect(state.filename).toBe('p.png')
  })

  it('handleRemoveProfilePicture revokes blob URL', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.currentImage = 'blob:fake-url'
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    state.handleRemoveProfilePicture()
    expect(revokeSpy).toHaveBeenCalledWith('blob:fake-url')
    revokeSpy.mockRestore()
  })

  it('displayImage prefers currentImage over modelValue', () => {
    const w = wrap({ modelValue: '/x.png' })
    const state = w.vm.$.setupState
    state.currentImage = 'blob:something'
    expect(state.displayImage).toBe('blob:something')
  })

  it('resetTransform via remove resets scale and position', () => {
    const w = wrap({ modelValue: '/x.png' })
    const state = w.vm.$.setupState
    state.scale = 2
    state.position = { x: 100, y: 100 }
    state.handleRemoveProfilePicture()
    expect(state.scale).toBe(1)
    expect(state.position).toEqual({ x: 0, y: 0 })
  })

  it('imageStyle reflects scale value', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.scale = 1.5
    expect(state.imageStyle.transform).toContain('scale(1.5)')
  })

  it('imageStyle uses grabbing cursor when dragging', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    state.isDragging = true
    expect(state.imageStyle.cursor).toBe('grabbing')
  })

  it('startDrag supports touch events', () => {
    const w = wrap({ modelValue: '/img.png' })
    const state = w.vm.$.setupState
    state.startDrag({ touches: [{ clientX: 10, clientY: 20 }] })
    expect(state.isDragging).toBe(true)
    state.stopDrag()
  })

  it('does not update currentImage from modelValue if isDirty', async () => {
    const w = wrap({ modelValue: '/a.png' })
    const state = w.vm.$.setupState
    state.isDirty = true
    state.currentImage = 'blob:custom'
    await w.setProps({ modelValue: '/b.png' })
    expect(state.currentImage).toBe('blob:custom')
  })
})

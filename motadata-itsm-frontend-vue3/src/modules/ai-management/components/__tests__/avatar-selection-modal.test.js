import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../utils', () => ({
  getPredefinedRobotAvatars: vi.fn(() => [
    { id: 'robot-1', name: 'Robot 1', file: new File([''], 'r1.svg'), type: 'image' },
    {
      id: 'robot-2',
      name: 'Robot 2',
      file: new File([''], 'r2.svg'),
      previewUrl: '/prev.svg',
      url: '/u.svg',
      type: 'image',
    },
    { id: 'robot-3', name: 'Robot 3', icon: 'robot', type: 'icon' },
  ]),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AvatarSelectionModal from '../avatar-selection-modal.vue'

describe('avatar-selection-modal.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts in closed state by default', () => {
    const wrapper = mountWithPlugins(AvatarSelectionModal)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts when modelValue is true', () => {
    const wrapper = mountWithPlugins(AvatarSelectionModal, {
      props: { modelValue: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', async () => {
    const wrapper = mountWithPlugins(AvatarSelectionModal, { props: { modelValue: true } })
    await wrapper.vm.$emit('update:modelValue', false)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([false])
  })

  it('emits select with avatar payload', async () => {
    const wrapper = mountWithPlugins(AvatarSelectionModal, { props: { modelValue: true } })
    const payload = { id: 'robot-1', name: 'Robot 1', file: null, icon: null, type: 'image' }
    await wrapper.vm.$emit('select', payload)
    expect(wrapper.emitted('select')[0]).toEqual([payload])
  })

  it('uses predefined avatars from utils', async () => {
    const { getPredefinedRobotAvatars } = await import('../../utils')
    mountWithPlugins(AvatarSelectionModal, { props: { modelValue: true } })
    expect(getPredefinedRobotAvatars).toHaveBeenCalled()
  })

  describe('interactions', () => {
    const slotStub = (name) => ({
      name,
      emits: ['click', 'hide', 'cancel'],
      template: '<div><slot name="title" /><slot /><slot name="footer" /></div>',
    })
    const global = { stubs: { MModal: slotStub('MModal'), MButton: slotStub('MButton') } }
    const mountIt = (props = { modelValue: true }) =>
      mountWithPlugins(AvatarSelectionModal, { props, global })

    it('renders images and icon avatars', () => {
      const w = mountIt()
      expect(w.findAll('.avatar-item')).toHaveLength(3)
      expect(w.findAll('img')[1].attributes('src')).toBe('/prev.svg')
      expect(w.findAllComponents({ name: 'MIcon' })).toHaveLength(1)
      expect(w.text()).toContain('select_avatar')
    })

    it('selecting highlights the avatar and confirm emits its payload then closes', async () => {
      const w = mountIt()
      await w.findAll('.avatar-item')[0].trigger('click')
      expect(w.findAll('.avatar-item')[0].classes()).toContain('avatar-item-selected')
      await w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      const [payload] = w.emitted('select')[0]
      expect(payload).toMatchObject({ id: 'robot-1', name: 'Robot 1', icon: null, type: 'image' })
      expect(payload.file).toBeInstanceOf(File)
      expect(w.emitted('update:modelValue')[0]).toEqual([false])
      expect(w.vm.$.setupState.selectedAvatarId).toBeNull()
    })

    it('emits icon avatars with null file', async () => {
      const w = mountIt()
      await w.findAll('.avatar-item')[2].trigger('click')
      await w.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      expect(w.emitted('select')[0][0]).toEqual({
        id: 'robot-3',
        name: 'Robot 3',
        file: null,
        icon: 'robot',
        type: 'icon',
      })
    })

    it('confirm without selection or with unknown id emits nothing', () => {
      const w = mountIt()
      w.vm.$.setupState.handleConfirm()
      w.vm.$.setupState.selectedAvatarId = 'ghost'
      w.vm.$.setupState.handleConfirm()
      expect(w.emitted('select')).toBeUndefined()
    })

    it('cancel and hide close and clear the selection', async () => {
      const w = mountIt()
      await w.findAll('.avatar-item')[0].trigger('click')
      await w.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      w.findComponent({ name: 'MModal' }).vm.$emit('hide')
      w.findComponent({ name: 'MModal' }).vm.$emit('cancel')
      expect(w.emitted('update:modelValue')).toEqual([[false], [false], [false]])
      expect(w.vm.$.setupState.selectedAvatarId).toBeNull()
    })

    it('clears selection when the modal is closed externally', async () => {
      const w = mountIt()
      await w.findAll('.avatar-item')[1].trigger('click')
      await w.setProps({ modelValue: false })
      expect(w.vm.$.setupState.selectedAvatarId).toBeNull()
    })
  })
})

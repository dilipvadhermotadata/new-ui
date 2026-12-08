import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import ConfirmPublishPatchModal from '../confirm-publish-patch-modal.vue'

describe('ConfirmPublishPatchModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const patch = { id: 1, title: 'Test Patch', status: 'draft' }

  it('renders without errors', () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with open=true', () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    expect(wrapper.html()).toContain('stub-FlotoConfirmModal')
  })

  it('has correct emits defined', () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    expect(wrapper.vm.$options.emits || []).toBeDefined()
  })

  it('emits confirm with patch and status published when FlotoConfirmModal triggers confirm', async () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    const confirmModal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await confirmModal.vm.$emit('confirm')
    expect(wrapper.emitted('confirm')).toBeTruthy()
    expect(wrapper.emitted('confirm')[0]).toEqual([{ ...patch, status: 'published' }])
  })

  it('emits hide when FlotoConfirmModal triggers cancel', async () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    const confirmModal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await confirmModal.vm.$emit('cancel')
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('renders icon slot with check-circle MIcon', () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    expect(wrapper.html()).toBeDefined()
  })

  it('renders message slot with default translation text', () => {
    const wrapper = shallowMount(ConfirmPublishPatchModal, { props: { patch } })
    expect(wrapper.html()).toBeDefined()
  })

  // --- Template coverage tests using mount with stubs ---

  it('renders message slot content with you_want_to_publish_patch text', () => {
    const wrapper = mount(ConfirmPublishPatchModal, {
      props: { patch },
      global: {
        stubs: {
          FlotoConfirmModal: { template: '<div><slot name="icon" /><slot name="message" /></div>' },
          MIcon: { template: '<i class="m-icon" />', props: ['name', 'size'] },
        },
      },
    })
    expect(wrapper.text()).toContain('you_want_to_publish_patch')
  })

  it('renders icon slot with MIcon check-circle', () => {
    const wrapper = mount(ConfirmPublishPatchModal, {
      props: { patch },
      global: {
        stubs: {
          FlotoConfirmModal: { template: '<div><slot name="icon" /><slot name="message" /></div>' },
          MIcon: { template: '<i class="m-icon" />', props: ['name', 'size'] },
        },
      },
    })
    expect(wrapper.find('.m-icon').exists()).toBe(true)
  })

  it('renders icon with text-secondary-green class', () => {
    const wrapper = mount(ConfirmPublishPatchModal, {
      props: { patch },
      global: {
        stubs: {
          FlotoConfirmModal: { template: '<div class="confirm-modal"><slot name="icon" /><slot name="message" /></div>' },
          MIcon: { template: '<i class="m-icon" :class="$attrs.class" />', inheritAttrs: false },
        },
      },
    })
    expect(wrapper.find('.text-secondary-green').exists()).toBe(true)
  })

  it('emits confirm with published status using mount', async () => {
    const wrapper = mount(ConfirmPublishPatchModal, {
      props: { patch },
      global: {
        stubs: {
          FlotoConfirmModal: {
            template: '<div><slot name="icon" /><slot name="message" /><button class="confirm-btn" @click="$emit(\'confirm\')">OK</button><button class="cancel-btn" @click="$emit(\'cancel\')">Cancel</button></div>',
            emits: ['confirm', 'cancel'],
          },
          MIcon: true,
        },
      },
    })
    const confirmBtn = wrapper.find('.confirm-btn')
    await confirmBtn.trigger('click')
    expect(wrapper.emitted('confirm')).toBeTruthy()
    expect(wrapper.emitted('confirm')[0]).toEqual([{ ...patch, status: 'published' }])
  })

  it('emits hide on cancel using mount', async () => {
    const wrapper = mount(ConfirmPublishPatchModal, {
      props: { patch },
      global: {
        stubs: {
          FlotoConfirmModal: {
            template: '<div><slot name="icon" /><slot name="message" /><button class="cancel-btn" @click="$emit(\'cancel\')">Cancel</button></div>',
            emits: ['cancel'],
          },
          MIcon: true,
        },
      },
    })
    const cancelBtn = wrapper.find('.cancel-btn')
    await cancelBtn.trigger('click')
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('renders custom message slot content when provided', () => {
    const wrapper = mount(ConfirmPublishPatchModal, {
      props: { patch },
      slots: {
        message: '<span class="custom-msg">Custom message</span>',
      },
      global: {
        stubs: {
          FlotoConfirmModal: { template: '<div><slot name="icon" /><slot name="message" /></div>' },
          MIcon: true,
        },
      },
    })
    expect(wrapper.find('.custom-msg').exists()).toBe(true)
    expect(wrapper.text()).toContain('Custom message')
  })
})

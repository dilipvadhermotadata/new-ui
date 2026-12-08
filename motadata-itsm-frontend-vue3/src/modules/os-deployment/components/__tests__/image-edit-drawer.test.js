import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: {
    name: 'PollerConfigPicker',
    props: {
      modelValue: { type: null, default: undefined },
      disabled: { type: Boolean, default: false },
    },
    emits: ['update:modelValue'],
    template: '<div class="poller-picker" />',
  },
}))

vi.mock('@/components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: {
      modelValue: { type: String, default: '' },
      label: { type: String, default: '' },
      validationLabel: { type: String, default: '' },
      rules: { type: String, default: '' },
      placeholder: { type: String, default: '' },
      enabledEncryption: { type: Boolean, default: true },
    },
    emits: ['update:modelValue'],
    template: '<div class="password-input" />',
  },
}))

import ImageEditDrawer from '../image-edit-drawer.vue'

const stubs = {
  FlotoDrawer: {
    name: 'FlotoDrawer',
    props: { open: { type: Boolean, default: false } },
    emits: ['hide'],
    template: `
      <div class="drawer">
        <div class="dt"><slot name="title" /></div>
        <slot name="trigger" />
        <slot />
        <div class="da"><slot name="actions" :hide="hide" /></div>
      </div>
    `,
    setup: (_, { attrs }) => ({ hide: attrs.testHide || (() => {}) }),
  },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /><slot name="submit" /></form>',
    methods: {
      submit() {
        this.$emit('submit')
      },
    },
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: {
      modelValue: { type: null, default: undefined },
      label: { type: String, default: '' },
      rules: { type: String, default: '' },
      placeholder: { type: String, default: '' },
      disabled: { type: Boolean, default: false },
    },
    emits: ['update:modelValue'],
    template: '<div class="fi"><slot /></div>',
  },
  MRadioGroup: {
    name: 'MRadioGroup',
    props: {
      modelValue: { type: String, default: '' },
      options: { type: Array, default: () => [] },
      disabled: { type: Boolean, default: false },
      asButton: { type: Boolean, default: false },
    },
    emits: ['update:modelValue'],
    template: '<div class="rg" />',
  },
  MButton: {
    name: 'MButton',
    props: {
      loading: { type: Boolean, default: false },
      type: { type: String, default: '' },
      variant: { type: String, default: '' },
    },
    template: '<button v-bind="$attrs"><slot /></button>',
  },
}

const editItem = {
  id: 9,
  displayName: 'Win11 Gold',
  imagePath: '\\\\share\\images\\win11',
  pathType: 'public',
  pollerId: 3,
  sharedDriveUsername: 'corp\\deploy',
}

const mountDrawer = (props = {}, attrs = {}) =>
  shallowMount(ImageEditDrawer, {
    props: { open: false, editItem: null, loading: false, ...props },
    attrs,
    global: { stubs },
  })

/** The form item carrying a given label. */
const itemByLabel = (wrapper, label) =>
  wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

describe('ImageEditDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('titles the drawer as an image edit', () => {
    expect(mountDrawer().find('.dt').text()).toBe('edit_module')
  })

  it('mirrors the open prop onto the drawer', async () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)

    await wrapper.setProps({ open: true })

    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
  })

  it('starts from an empty public-path draft', () => {
    const wrapper = mountDrawer()

    expect(wrapper.vm.$.setupState.formData).toEqual({
      id: undefined,
      displayName: '',
      imagePath: '',
      pathType: 'public',
      pollerId: undefined,
      sharedDriveUsername: '',
      sharedDrivePassword: '',
    })
  })

  it('loads the selected image when the drawer opens', async () => {
    const wrapper = mountDrawer({ editItem })

    await wrapper.setProps({ open: true })

    expect(wrapper.vm.$.setupState.formData).toMatchObject({
      id: 9,
      displayName: 'Win11 Gold',
      pathType: 'public',
      pollerId: 3,
    })
  })

  it('blanks the password on every open, since the server never returns it', async () => {
    const wrapper = mountDrawer({
      editItem: { ...editItem, pathType: 'private', sharedDrivePassword: 'should-not-survive' },
    })

    await wrapper.setProps({ open: true })

    expect(wrapper.vm.$.setupState.formData.sharedDrivePassword).toBe('')
    expect(wrapper.vm.$.setupState.formData.sharedDriveUsername).toBe('corp\\deploy')
  })

  it('does not load anything when opened without a selection', async () => {
    const wrapper = mountDrawer({ editItem: null })

    await wrapper.setProps({ open: true })

    expect(wrapper.vm.$.setupState.formData.displayName).toBe('')
  })

  it('does not reload the form while the drawer stays open', async () => {
    const wrapper = mountDrawer({ editItem })
    await wrapper.setProps({ open: true })
    wrapper.vm.$.setupState.formData.displayName = 'Edited in place'

    await wrapper.setProps({ loading: true })

    expect(wrapper.vm.$.setupState.formData.displayName).toBe('Edited in place')
  })

  it('reloads from the item when the drawer is reopened', async () => {
    const wrapper = mountDrawer({ editItem })
    await wrapper.setProps({ open: true })
    wrapper.vm.$.setupState.formData.displayName = 'Edited in place'

    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })

    expect(wrapper.vm.$.setupState.formData.displayName).toBe('Win11 Gold')
  })

  describe('field bindings', () => {
    it('requires an image name and updates it from the v-model', async () => {
      const wrapper = mountDrawer()
      const item = itemByLabel(wrapper, 'image_name')
      expect(item.props('rules')).toBe('required')

      await item.vm.$emit('update:modelValue', 'Win11 Slim')

      expect(wrapper.vm.$.setupState.formData.displayName).toBe('Win11 Slim')
    })

    it('updates pollerId from the form item v-model', async () => {
      const wrapper = mountDrawer()

      await itemByLabel(wrapper, 'poller').vm.$emit('update:modelValue', 12)

      expect(wrapper.vm.$.setupState.formData.pollerId).toBe(12)
    })

    it('updates pollerId from the inner poller picker v-model', async () => {
      const wrapper = mountDrawer()

      await wrapper.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('update:modelValue', 21)

      expect(wrapper.vm.$.setupState.formData.pollerId).toBe(21)
    })

    it('shows the poller picker as read-only', () => {
      expect(mountDrawer().findComponent({ name: 'PollerConfigPicker' }).props('disabled')).toBe(
        true
      )
    })

    it('shows the storage path as read-only and updates it from the v-model', async () => {
      const wrapper = mountDrawer()
      const item = itemByLabel(wrapper, 'image_storage_path')
      expect(item.props('disabled')).toBe(true)

      await item.vm.$emit('update:modelValue', '\\\\other\\path')

      expect(wrapper.vm.$.setupState.formData.imagePath).toBe('\\\\other\\path')
    })

    it('updates pathType from the form item v-model', async () => {
      const wrapper = mountDrawer()

      await itemByLabel(wrapper, 'path_type').vm.$emit('update:modelValue', 'private')

      expect(wrapper.vm.$.setupState.formData.pathType).toBe('private')
    })

    it('updates pathType from the radio group v-model', async () => {
      const wrapper = mountDrawer()

      await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'private')

      expect(wrapper.vm.$.setupState.formData.pathType).toBe('private')
    })

    it('offers public and private as the path types, and locks the choice', () => {
      const radio = mountDrawer().findComponent({ name: 'MRadioGroup' })
      expect(radio.props('options')).toEqual([
        { text: 'public', key: 'public', value: 'public' },
        { text: 'private', key: 'private', value: 'private' },
      ])
      expect(radio.props('disabled')).toBe(true)
    })
  })

  describe('credentials for a private path', () => {
    it('hides the credential fields for a public path', () => {
      const wrapper = mountDrawer()

      expect(itemByLabel(wrapper, 'domain_username')).toBeUndefined()
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
    })

    it('reveals required credential fields for a private path', async () => {
      const wrapper = mountDrawer()

      wrapper.vm.$.setupState.formData.pathType = 'private'
      await wrapper.vm.$nextTick()

      expect(itemByLabel(wrapper, 'domain_username').props('rules')).toBe('required')
      const password = wrapper.findComponent({ name: 'PasswordInput' })
      expect(password.exists()).toBe(true)
      expect(password.props('rules')).toBe('required')
      // the drawer sends the password to the server itself, unencrypted by the input
      expect(password.props('enabledEncryption')).toBe(false)
    })

    it('updates the username from its v-model', async () => {
      const wrapper = mountDrawer()
      wrapper.vm.$.setupState.formData.pathType = 'private'
      await wrapper.vm.$nextTick()

      await itemByLabel(wrapper, 'domain_username').vm.$emit('update:modelValue', 'corp\\svc')

      expect(wrapper.vm.$.setupState.formData.sharedDriveUsername).toBe('corp\\svc')
    })

    it('updates the password from its v-model', async () => {
      const wrapper = mountDrawer()
      wrapper.vm.$.setupState.formData.pathType = 'private'
      await wrapper.vm.$nextTick()

      await wrapper
        .findComponent({ name: 'PasswordInput' })
        .vm.$emit('update:modelValue', 'hunter2')

      expect(wrapper.vm.$.setupState.formData.sharedDrivePassword).toBe('hunter2')
    })
  })

  describe('actions', () => {
    it('submits the form when save is pressed', async () => {
      const wrapper = mountDrawer({ editItem })
      await wrapper.setProps({ open: true })

      await wrapper.findAllComponents({ name: 'MButton' })[0].trigger('click')

      expect(wrapper.emitted('save')).toHaveLength(1)
      expect(wrapper.emitted('save')[0][0]).toMatchObject({ id: 9, displayName: 'Win11 Gold' })
    })

    it('emits save with the edited values, not the originals', async () => {
      const wrapper = mountDrawer({ editItem })
      await wrapper.setProps({ open: true })
      await itemByLabel(wrapper, 'image_name').vm.$emit('update:modelValue', 'Renamed')

      await wrapper.findAllComponents({ name: 'MButton' })[0].trigger('click')

      expect(wrapper.emitted('save')[0][0].displayName).toBe('Renamed')
    })

    it('shows the save button as loading while the parent saves', () => {
      const wrapper = mountDrawer({ loading: true })
      expect(wrapper.findAllComponents({ name: 'MButton' })[0].props('loading')).toBe(true)
    })

    it('closes and hides the drawer from the cancel button', async () => {
      const hide = vi.fn()
      const wrapper = mountDrawer({}, { testHide: hide })

      await wrapper.findAllComponents({ name: 'MButton' })[1].trigger('click')

      expect(wrapper.emitted('close')).toHaveLength(1)
      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('reports a close when the drawer hides itself', async () => {
      const wrapper = mountDrawer()

      await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')

      expect(wrapper.emitted('close')).toHaveLength(1)
    })
  })
})

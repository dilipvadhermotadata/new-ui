/**
 * Test type: Component — digital-signature-provider-drawer.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v ?? ''}`),
  getDecryptedPassword: vi.fn((v) => (v ? String(v).replace('enc_', '') : v)),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))

vi.mock('@/components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template:
      '<input class="stub-PasswordInput" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
}))

import Drawer from '../digital-signature-provider-drawer.vue'

function build(props = {}) {
  return mount(Drawer, {
    props: { open: true, ...props },
  })
}

describe('digital-signature-provider-drawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts in create mode with default form data', async () => {
    const wrapper = build()
    await nextTick()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.vm.formData.name).toBe('')
    expect(wrapper.vm.formData.provider).toBe('docusign')
  })

  it('isEdit is true when editItem has an id', async () => {
    const wrapper = build({
      editItem: { id: 7, name: 'P', provider: 'docusign' },
    })
    await nextTick()
    expect(wrapper.vm.isEdit).toBe(true)
  })

  it('isEdit is false for new items even if editItem is non-null but has no id', async () => {
    const wrapper = build({ editItem: { name: 'X' } })
    await nextTick()
    expect(wrapper.vm.isEdit).toBe(false)
  })

  it('opening with editItem hydrates the form from the item', async () => {
    const wrapper = mount(Drawer, { props: { open: false } })
    await wrapper.setProps({
      open: true,
      editItem: {
        id: 1,
        name: 'Existing',
        description: 'desc',
        provider: 'docusign',
        userId: 'uid',
        apiAccountId: 'acc',
      },
    })
    await nextTick()
    expect(wrapper.vm.formData.name).toBe('Existing')
    expect(wrapper.vm.formData.userId).toBe('uid')
    expect(wrapper.vm.formData.apiAccountId).toBe('acc')
  })

  it('reopening without an editItem resets form data to defaults', async () => {
    const wrapper = mount(Drawer, { props: { open: false } })
    await wrapper.setProps({ open: true, editItem: { id: 1, name: 'A' } })
    await nextTick()
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true, editItem: null })
    await nextTick()
    expect(wrapper.vm.formData.name).toBe('')
    expect(wrapper.vm.formData.provider).toBe('docusign')
  })

  it('rsaKeyValue setter encrypts before storing', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.rsaKeyValue = 'mysecret'
    await nextTick()
    expect(wrapper.vm.formData.rsaPrivateKey).toBe('enc_mysecret')
  })

  it('rsaKeyValue getter decrypts the stored value', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.formData.rsaPrivateKey = 'enc_abc'
    await nextTick()
    expect(wrapper.vm.rsaKeyValue).toBe('abc')
  })

  it('rsaKeyVisible toggles independently of value', async () => {
    const wrapper = build()
    await nextTick()
    expect(wrapper.vm.rsaKeyVisible).toBe(false)
    wrapper.vm.rsaKeyVisible = true
    await nextTick()
    expect(wrapper.vm.rsaKeyVisible).toBe(true)
  })

  it('handleSubmit emits "save" with current formData', async () => {
    const wrapper = build({ editItem: null })
    await nextTick()
    wrapper.vm.formData.name = 'New'
    wrapper.vm.handleSubmit()
    expect(wrapper.emitted('save')).toHaveLength(1)
    expect(wrapper.emitted('save')[0][0].name).toBe('New')
  })

  it('triggerSubmit calls formRef.submit() if available', async () => {
    const wrapper = build()
    await nextTick()
    const submitSpy = vi.fn()
    wrapper.vm.formRef = { submit: submitSpy }
    wrapper.vm.triggerSubmit()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('emits "close" when its FlotoDrawer fires hide', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('respects loading prop', async () => {
    const wrapper = build({ loading: true })
    await nextTick()
    expect(wrapper.props('loading')).toBe(true)
  })
})

/**
 * The drawer chrome and every field. The global Floto/M stubs render no named
 * slots, so the title, the form fields, the RSA reveal and the action buttons
 * were all unreachable.
 */
describe('digital-signature-provider-drawer fields and chrome', () => {
  const stubs = {
    FlotoDrawer: {
      name: 'FlotoDrawer',
      props: { open: { type: Boolean, default: false } },
      emits: ['hide'],
      template: `
        <div class="drawer">
          <div class="dt"><slot name="title" /></div>
          <div class="dg"><slot name="trigger" /></div>
          <slot />
          <div class="da"><slot name="actions" :hide="hide" /></div>
        </div>
      `,
      setup: () => ({ hide: hideSpy }),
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
        type: { type: String, default: '' },
        placeholder: { type: String, default: '' },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi"><slot /></div>',
    },
    MSelect: {
      name: 'MSelect',
      props: {
        value: { type: String, default: '' },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:value'],
      template: '<div class="sel"><slot /></div>',
    },
    MSelectOption: {
      name: 'MSelectOption',
      props: ['value', 'label'],
      template: '<div class="opt"><slot /></div>',
    },
    MInput: {
      name: 'MInput',
      props: { modelValue: { type: String, default: '' }, type: { type: String, default: '' } },
      emits: ['update:modelValue'],
      template: '<textarea class="rsa" />',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false }, type: { type: String, default: '' } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
  }

  let hideSpy

  const mountDrawer = (props = {}) => {
    hideSpy = vi.fn()
    return mount(Drawer, { props: { open: true, ...props }, global: { stubs } })
  }

  const itemByLabel = (w, label) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  beforeEach(() => vi.clearAllMocks())

  describe('chrome', () => {
    it('titles the drawer for a new provider', () => {
      expect(mountDrawer({ editItem: null }).find('.dt').text()).toBe('add_provider')
    })

    it('titles the drawer for an existing provider', () => {
      expect(
        mountDrawer({ editItem: { id: 4, name: 'DocuSign' } })
          .find('.dt')
          .text()
      ).toBe('edit_provider')
    })

    it('treats an item without an id as a new provider', () => {
      expect(
        mountDrawer({ editItem: { name: 'no id yet' } })
          .find('.dt')
          .text()
      ).toBe('add_provider')
    })

    it('renders an empty trigger', () => {
      expect(mountDrawer().find('.dg span').exists()).toBe(true)
    })

    it('reports a close when the drawer hides itself', async () => {
      const wrapper = mountDrawer()

      await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')

      expect(wrapper.emitted('close')).toHaveLength(1)
    })

    it('closes and hides from the cancel button', async () => {
      const wrapper = mountDrawer()

      await wrapper.find('.da').findAll('button')[1].trigger('click')

      expect(wrapper.emitted('close')).toHaveLength(1)
      expect(hideSpy).toHaveBeenCalledTimes(1)
    })

    it('shows the save button as busy while the parent saves', () => {
      const wrapper = mountDrawer({ loading: true })
      expect(wrapper.find('.da').findAllComponents({ name: 'MButton' })[0].props('loading')).toBe(
        true
      )
    })
  })

  describe('fields', () => {
    it.each([
      ['name', 'name', 'DocuSign Prod'],
      ['description', 'description', 'Production account'],
      ['user_id', 'userId', 'user-123'],
      ['api_account_id', 'apiAccountId', 'acct-456'],
    ])('updates %s from its v-model', async (label, key, value) => {
      const wrapper = mountDrawer()

      await itemByLabel(wrapper, label).vm.$emit('update:modelValue', value)

      expect(wrapper.vm.$.setupState.formData[key]).toBe(value)
    })

    it('requires a name, user id and api account id', () => {
      const wrapper = mountDrawer()
      expect(itemByLabel(wrapper, 'name').props('rules')).toBe('required')
      expect(itemByLabel(wrapper, 'user_id').props('rules')).toBe('required')
      expect(itemByLabel(wrapper, 'api_account_id').props('rules')).toBe('required')
      expect(itemByLabel(wrapper, 'description').props('rules')).toBe('')
    })

    it('offers docusign as the only provider, and locks it when editing', () => {
      const create = mountDrawer({ editItem: null })
      expect(create.findComponent({ name: 'MSelectOption' }).props('value')).toBe('docusign')
      expect(create.findComponent({ name: 'MSelect' }).props('disabled')).toBe(false)

      const edit = mountDrawer({ editItem: { id: 4 } })
      expect(edit.findComponent({ name: 'MSelect' }).props('disabled')).toBe(true)
    })

    it('updates the provider from the select v-model', async () => {
      const wrapper = mountDrawer()

      await wrapper.findComponent({ name: 'MSelect' }).vm.$emit('update:value', 'docusign')

      expect(wrapper.vm.$.setupState.formData.provider).toBe('docusign')
    })

    it('updates the integration key and hmac secret from their password inputs', async () => {
      const wrapper = mountDrawer()
      const [integration, hmac] = wrapper.findAllComponents({ name: 'PasswordInput' })

      await integration.vm.$emit('update:modelValue', 'int-key')
      await hmac.vm.$emit('update:modelValue', 'hmac-key')

      expect(wrapper.vm.$.setupState.formData.integrationKey).toBe('int-key')
      expect(wrapper.vm.$.setupState.formData.hmacSecret).toBe('hmac-key')
    })
  })

  describe('rsa private key', () => {
    it('stores the key encrypted but shows it decrypted', async () => {
      const wrapper = mountDrawer()

      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'PRIVATE')

      expect(wrapper.vm.$.setupState.formData.rsaPrivateKey).toBe('enc_PRIVATE')
      expect(wrapper.vm.$.setupState.rsaKeyValue).toBe('PRIVATE')
    })

    it('masks the key until the eye is clicked', async () => {
      const wrapper = mountDrawer()
      expect(wrapper.find('.rsa-masked').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'MIcon' }).props('name')).toBe('eye')

      await wrapper.find('span.absolute').trigger('click')

      expect(wrapper.vm.$.setupState.rsaKeyVisible).toBe(true)
      expect(wrapper.find('.rsa-masked').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MIcon' }).props('name')).toBe('eye-slash')
    })

    it('re-masks the key when the eye is clicked twice', async () => {
      const wrapper = mountDrawer()

      await wrapper.find('span.absolute').trigger('click')
      await wrapper.find('span.absolute').trigger('click')

      expect(wrapper.vm.$.setupState.rsaKeyVisible).toBe(false)
    })
  })

  describe('submitting', () => {
    it('submits the form from the save button', async () => {
      const wrapper = mountDrawer()

      await wrapper.find('.da').findAll('button')[0].trigger('click')

      expect(wrapper.emitted('save')).toHaveLength(1)
    })

    it('emits the edited form data, not the original item', async () => {
      // the drawer loads the item on the closed -> open transition, which is how
      // provider-list drives it (:open="!!editingItem")
      const wrapper = mountDrawer({ open: false, editItem: { id: 4, name: 'Old' } })
      await wrapper.setProps({ open: true })
      await nextTick()
      expect(wrapper.vm.$.setupState.formData).toMatchObject({ id: 4, name: 'Old' })

      await itemByLabel(wrapper, 'name').vm.$emit('update:modelValue', 'New')
      await wrapper.find('.da').findAll('button')[0].trigger('click')

      expect(wrapper.emitted('save')[0][0]).toMatchObject({ id: 4, name: 'New' })
    })

    it('resets to a blank form when reopened to add a provider', async () => {
      const wrapper = mountDrawer({ open: false, editItem: { id: 4, name: 'Old' } })
      await wrapper.setProps({ open: true })
      await wrapper.setProps({ open: false })

      await wrapper.setProps({ editItem: null, open: true })

      expect(wrapper.vm.$.setupState.formData).toEqual({
        name: '',
        description: '',
        provider: 'docusign',
        userId: '',
        apiAccountId: '',
        integrationKey: '',
        rsaPrivateKey: '',
        hmacSecret: '',
      })
    })
  })
})

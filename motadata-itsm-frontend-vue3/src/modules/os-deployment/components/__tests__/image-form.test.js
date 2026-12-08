import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, name) => ({ name: `${mod}.${name}` }),
  }),
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<div />' },
}))

import ImageForm from '../image-form.vue'

const baseProps = (over = {}) => ({
  defaultValue: { name: '', imagePath: '', pollerId: undefined },
  processing: false,
  ...over,
})

describe('components/image-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(ImageForm, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('mounts with prefilled defaultValue', () => {
    const w = shallowMountWithPlugins(ImageForm, {
      props: baseProps({
        defaultValue: {
          name: 'Img',
          imagePath: '/path',
          pollerId: 7,
          sharedDriveUsername: 'CORP\\svc',
        },
      }),
    })
    expect(w.vm.$.setupState.formData.name).toBe('Img')
    expect(w.vm.$.setupState.formData.imagePath).toBe('/path')
    expect(w.vm.$.setupState.formData.pollerId).toBe(7)
    expect(w.vm.$.setupState.formData.sharedDriveUsername).toBe('CORP\\svc')
  })

  it('initialises credential fields (password always blank)', () => {
    const w = shallowMountWithPlugins(ImageForm, { props: baseProps() })
    expect(w.vm.$.setupState.formData.sharedDriveUsername).toBe('')
    expect(w.vm.$.setupState.formData.sharedDrivePassword).toBe('')
  })

  it('mounts with processing=true', () => {
    const w = shallowMountWithPlugins(ImageForm, { props: baseProps({ processing: true }) })
    expect(w.exists()).toBe(true)
  })

  it('handleSubmit calls submit on formRef', () => {
    const w = shallowMountWithPlugins(ImageForm, { props: baseProps() })
    const submitSpy = vi.fn()
    w.vm.$.setupState.formRef = { submit: submitSpy }
    w.vm.$.setupState.handleSubmit()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('handleSubmit no-ops when formRef is null', () => {
    const w = shallowMountWithPlugins(ImageForm, { props: baseProps() })
    w.vm.$.setupState.formRef = null
    expect(() => w.vm.$.setupState.handleSubmit()).not.toThrow()
  })

  it('defaults pathType to PUBLIC and hides credential fields', () => {
    const w = shallowMountWithPlugins(ImageForm, { props: baseProps() })
    expect(w.vm.$.setupState.formData.pathType).toBe('public')
    expect(w.vm.$.setupState.isPrivatePath).toBe(false)
  })

  it('onFormValid keeps credentials when pathType is PRIVATE', () => {
    const w = shallowMountWithPlugins(ImageForm, {
      props: baseProps({
        defaultValue: {
          name: 'Img',
          imagePath: '/path',
          pollerId: 7,
          pathType: 'private',
          sharedDriveUsername: 'CORP\\svc',
        },
      }),
    })
    w.vm.$.setupState.formData.sharedDrivePassword = 'pw123'
    w.vm.$.setupState.onFormValid()
    const emitted = w.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      name: 'Img',
      imagePath: '/path',
      pollerId: 7,
      pathType: 'private',
      sharedDriveUsername: 'CORP\\svc',
      sharedDrivePassword: 'pw123',
    })
  })

  it('onFormValid clears credentials when pathType is PUBLIC', () => {
    const w = shallowMountWithPlugins(ImageForm, {
      props: baseProps({
        defaultValue: {
          name: 'Img',
          imagePath: '/path',
          pollerId: 7,
          sharedDriveUsername: 'CORP\\svc',
        },
      }),
    })
    w.vm.$.setupState.formData.sharedDrivePassword = 'pw123'
    w.vm.$.setupState.onFormValid()
    const emitted = w.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      name: 'Img',
      imagePath: '/path',
      pollerId: 7,
      pathType: 'public',
      sharedDriveUsername: '',
      sharedDrivePassword: '',
    })
  })
})

/** The rendered form: custom label slots, every v-model, and the footer buttons. */
describe('components/image-form.vue rendered form', () => {
  const stubs = {
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoScrollView: { template: '<div><slot /></div>' },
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
        validationLabel: { type: String, default: '' },
        placeholder: { type: String, default: '' },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi"><slot name="label" /><slot /></div>',
    },
    FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a class="cancel"><slot /></a>' },
    PasswordInput: {
      name: 'PasswordInput',
      props: {
        modelValue: { type: String, default: '' },
        rules: { type: String, default: '' },
        enabledEncryption: { type: Boolean, default: true },
      },
      emits: ['update:modelValue'],
      template: '<div class="pw" />',
    },
    PollerConfigPicker: {
      name: 'PollerConfigPicker',
      props: {
        modelValue: { type: null, default: undefined },
        mandatory: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="poller" />',
    },
    MRadioGroup: {
      name: 'MRadioGroup',
      props: {
        modelValue: { type: String, default: '' },
        options: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue'],
      template: '<div class="rg" />',
    },
    ImagingGuidelines: {
      name: 'ImagingGuidelines',
      props: ['type'],
      template: '<div class="ig" />',
    },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
    MDivider: { template: '<hr />' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  }

  const mountForm = (over = {}) =>
    shallowMountWithPlugins(ImageForm, { props: baseProps(over), global: { stubs } })

  const itemByValidationLabel = (w, label) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('validationLabel') === label)
  const itemByLabel = (w, label) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  beforeEach(() => vi.clearAllMocks())

  it('introduces the page as an image add', () => {
    const w = mountForm()
    expect(w.text()).toContain('add_module')
    expect(w.text()).toContain('add_image_description')
  })

  it('renders the custom storage-path label with its info tooltip', () => {
    const w = mountForm()
    expect(w.text()).toContain('image_storage_path')
    expect(w.text()).toContain('image_storage_path_info')
  })

  it('shows the imaging guidelines panel for images', () => {
    expect(mountForm().findComponent({ name: 'ImagingGuidelines' }).props('type')).toBe('image')
  })

  it('points cancel at the image list', () => {
    expect(mountForm().findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
      name: 'os-deployment.image-list',
    })
  })

  it('updates the image name from its v-model', async () => {
    const w = mountForm()

    await itemByLabel(w, 'image_name').vm.$emit('update:modelValue', 'Win11')

    expect(w.vm.$.setupState.formData.name).toBe('Win11')
  })

  it('updates pollerId from the form item and from the picker', async () => {
    const w = mountForm()

    await itemByLabel(w, 'poller').vm.$emit('update:modelValue', 3)
    expect(w.vm.$.setupState.formData.pollerId).toBe(3)

    await w.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('update:modelValue', 9)
    expect(w.vm.$.setupState.formData.pollerId).toBe(9)
  })

  it('marks the poller picker mandatory', () => {
    expect(mountForm().findComponent({ name: 'PollerConfigPicker' }).props('mandatory')).toBe(true)
  })

  it('updates the storage path from its v-model', async () => {
    const w = mountForm()

    await itemByValidationLabel(w, 'image_storage_path').vm.$emit(
      'update:modelValue',
      '\\\\srv\\img'
    )

    expect(w.vm.$.setupState.formData.imagePath).toBe('\\\\srv\\img')
  })

  it('updates pathType from the form item and from the radio group', async () => {
    const w = mountForm()

    await itemByLabel(w, 'path_type').vm.$emit('update:modelValue', 'private')
    expect(w.vm.$.setupState.formData.pathType).toBe('private')

    await w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'public')
    expect(w.vm.$.setupState.formData.pathType).toBe('public')
  })

  it('offers public and private path types', () => {
    expect(mountForm().findComponent({ name: 'MRadioGroup' }).props('options')).toEqual([
      { text: 'public', key: 'public', value: 'public' },
      { text: 'private', key: 'private', value: 'private' },
    ])
  })

  describe('private path credentials', () => {
    const mountPrivate = async () => {
      const w = mountForm()
      w.vm.$.setupState.formData.pathType = 'private'
      await w.vm.$nextTick()
      return w
    }

    it('hides the credential row for a public path', () => {
      const w = mountForm()
      expect(w.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
      expect(itemByValidationLabel(w, 'domain_username')).toBeUndefined()
    })

    it('reveals the credential row with its info tooltip for a private path', async () => {
      const w = await mountPrivate()
      expect(w.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
      expect(w.text()).toContain('shared_drive_username_info')
      expect(w.text()).toContain('domain_username')
    })

    it('updates the username from its v-model', async () => {
      const w = await mountPrivate()

      await itemByValidationLabel(w, 'domain_username').vm.$emit('update:modelValue', 'corp\\svc')

      expect(w.vm.$.setupState.formData.sharedDriveUsername).toBe('corp\\svc')
    })

    it('updates the password from its v-model and never encrypts it in the input', async () => {
      const w = await mountPrivate()
      const password = w.findComponent({ name: 'PasswordInput' })
      expect(password.props('enabledEncryption')).toBe(false)

      await password.vm.$emit('update:modelValue', 'hunter2')

      expect(w.vm.$.setupState.formData.sharedDrivePassword).toBe('hunter2')
    })
  })

  describe('submitting', () => {
    it('submits the form from the add button', async () => {
      const w = mountForm()

      await w.find('button').trigger('click')

      expect(w.emitted('submit')).toHaveLength(1)
    })

    it('emits the edited values, blanking credentials on a public path', async () => {
      const w = mountForm()
      await itemByLabel(w, 'image_name').vm.$emit('update:modelValue', 'Win11')
      w.vm.$.setupState.formData.sharedDriveUsername = 'left-over'
      w.vm.$.setupState.formData.sharedDrivePassword = 'left-over'

      await w.find('button').trigger('click')

      expect(w.emitted('submit')[0][0]).toMatchObject({
        name: 'Win11',
        pathType: 'public',
        sharedDriveUsername: '',
        sharedDrivePassword: '',
      })
    })

    it('keeps the credentials on a private path', async () => {
      const w = mountForm()
      w.vm.$.setupState.formData.pathType = 'private'
      w.vm.$.setupState.formData.sharedDriveUsername = 'corp\\svc'
      w.vm.$.setupState.formData.sharedDrivePassword = 'hunter2'
      await w.vm.$nextTick()

      await w.find('button').trigger('click')

      expect(w.emitted('submit')[0][0]).toMatchObject({
        sharedDriveUsername: 'corp\\svc',
        sharedDrivePassword: 'hunter2',
      })
    })

    it('shows the add button as busy while the parent saves', () => {
      const w = mountForm({ processing: true })
      expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(true)
    })
  })
})

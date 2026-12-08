import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, name) => ({ name: `${mod}.${name}` }),
  }),
}))

import DeploymentForm from '../deployment-form.vue'

const baseProps = (over = {}) => ({
  defaultValue: {
    deploymentName: '',
    imageId: undefined,
    startDate: '',
    expiresOn: '',
  },
  processing: false,
  ...over,
})

describe('components/deployment-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('mounts with prefilled defaultValue', () => {
    const w = shallowMountWithPlugins(DeploymentForm, {
      props: baseProps({
        defaultValue: {
          deploymentName: 'My Deployment',
          imageId: 5,
          startDate: 1700000000000,
          expiresOn: 1700003600000,
        },
      }),
    })
    expect(w.vm.$.setupState.formData.deploymentName).toBe('My Deployment')
    expect(w.vm.$.setupState.formData.imageId).toBe(5)
  })

  it('mounts with processing flag', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps({ processing: true }) })
    expect(w.exists()).toBe(true)
  })

  it('handleNext calls submit on imageFormRef', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps() })
    const submitSpy = vi.fn()
    w.vm.$.setupState.imageFormRef = { submit: submitSpy }
    w.vm.$.setupState.handleNext()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('onImageStepValid advances currentStep to 1', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps() })
    expect(w.vm.$.setupState.currentStep).toBe(0)
    w.vm.$.setupState.onImageStepValid()
    expect(w.vm.$.setupState.currentStep).toBe(1)
  })

  it('handleSubmit calls submit on scheduleFormRef', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps() })
    const submitSpy = vi.fn()
    w.vm.$.setupState.scheduleFormRef = { submit: submitSpy }
    w.vm.$.setupState.handleSubmit()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('onScheduleStepValid emits "submit" with payload', () => {
    const w = shallowMountWithPlugins(DeploymentForm, {
      props: baseProps({
        defaultValue: {
          deploymentName: 'Test',
          imageId: 7,
          startDate: 1700000000000,
          expiresOn: 1700003600000,
        },
      }),
    })
    w.vm.$.setupState.onScheduleStepValid()
    const emitted = w.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({
      displayName: 'Test',
      imageId: 7,
      deploymentType: 'manual',
    })
    expect(emitted[0][0].startTime).toBe(1700000000000)
    expect(emitted[0][0].expiryTime).toBe(1700003600000)
  })

  it('onScheduleStepValid uses Date.now() when startDate empty', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps() })
    w.vm.$.setupState.onScheduleStepValid()
    const emitted = w.emitted('submit')
    expect(emitted[0][0].startTime).toBeGreaterThan(0)
    expect(emitted[0][0].expiryTime).toBe(0)
  })

  it('minExpiryTime computed reflects 1h after startDate', () => {
    const w = shallowMountWithPlugins(DeploymentForm, {
      props: baseProps({
        defaultValue: { deploymentName: '', imageId: 1, startDate: 1700000000000, expiresOn: '' },
      }),
    })
    expect(w.vm.$.setupState.minExpiryTime).toBe(1700000000000 + 3600 * 1000)
  })

  it('disabledStartTime returns true for past dates', () => {
    const w = shallowMountWithPlugins(DeploymentForm, { props: baseProps() })
    const fn = w.vm.$.setupState.disabledStartTime
    const past = new Date(Date.now() - 100000)
    expect(fn(past)).toBe(true)
  })

  it('watcher resets expiresOn when below minExpiryTime', async () => {
    const w = shallowMountWithPlugins(DeploymentForm, {
      props: baseProps({
        defaultValue: {
          deploymentName: '',
          imageId: 1,
          startDate: 1700000000000,
          expiresOn: 1700003600000,
        },
      }),
    })
    w.vm.$.setupState.formData.startDate = 1700100000000
    await flushPromises()
    expect(w.vm.$.setupState.formData.expiresOn).toBe(0)
  })
})

/** The rendered two-step wizard: stepper, both step forms, every v-model, footer. */
describe('components/deployment-form.vue rendered wizard', () => {
  const stubs = {
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoScrollView: { template: '<div><slot /></div>' },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      template: '<form class="ff"><slot /><slot name="submit" /></form>',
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
        rules: { type: null, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi"><slot /></div>',
    },
    FlotoDatePicker: {
      name: 'FlotoDatePicker',
      props: {
        modelValue: { type: null, default: undefined },
        showTime: { type: Boolean, default: false },
        minDate: { type: Number, default: undefined },
        disabledTime: { type: Function, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="dp" />',
    },
    FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a class="cancel"><slot /></a>' },
    OsImagePicker: {
      name: 'OsImagePicker',
      props: {
        modelValue: { type: null, default: undefined },
        asInput: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="oip" />',
    },
    ImagingGuidelines: {
      name: 'ImagingGuidelines',
      props: ['type'],
      template: '<div class="ig" />',
    },
    MSteps: {
      name: 'MSteps',
      props: { current: { type: Number, default: 0 } },
      template: '<div class="steps"><slot /></div>',
    },
    MStep: { name: 'MStep', template: '<div class="step"><slot name="title" /></div>' },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  }

  const mountWizard = (over = {}) =>
    shallowMountWithPlugins(DeploymentForm, { props: baseProps(over), global: { stubs } })

  const itemByLabel = (w, label) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  const goToStep2 = async (w) => {
    await w.find('button').trigger('click')
    await w.vm.$nextTick()
    return w
  }

  beforeEach(() => vi.clearAllMocks())

  describe('stepper', () => {
    it('introduces the page and both steps', () => {
      const w = mountWizard()
      expect(w.text()).toContain('create_module')
      expect(w.text()).toContain('create_deployment_task_desc')
      expect(w.text()).toContain('image_selection')
      expect(w.text()).toContain('schedule_deployment')
    })

    it('starts on the image step and bolds only its title', () => {
      const w = mountWizard()
      expect(w.findComponent({ name: 'MSteps' }).props('current')).toBe(0)
      const titles = w.findAll('.step p')
      expect(titles[0].classes()).toContain('font-bold')
      expect(titles[1].classes()).toContain('text-neutral-darker')
    })

    it('moves the bold to the schedule step after advancing', async () => {
      const w = await goToStep2(mountWizard())

      expect(w.findComponent({ name: 'MSteps' }).props('current')).toBe(1)
      const titles = w.findAll('.step p')
      expect(titles[0].classes()).toContain('text-neutral-darker')
      expect(titles[1].classes()).toContain('font-bold')
    })

    it('shows the deployment guidelines panel', () => {
      expect(mountWizard().findComponent({ name: 'ImagingGuidelines' }).props('type')).toBe(
        'deployment'
      )
    })

    it('points cancel at the deployment list', () => {
      expect(mountWizard().findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
        name: 'os-deployment.deployment-list',
      })
    })
  })

  describe('step 1 — image selection', () => {
    it('requires a deployment name and updates it from the v-model', async () => {
      const w = mountWizard()
      const item = itemByLabel(w, 'deployment_name')
      expect(item.props('rules')).toBe('required')

      await item.vm.$emit('update:modelValue', 'Lab rollout')

      expect(w.vm.$.setupState.formData.deploymentName).toBe('Lab rollout')
    })

    it('updates the image from the form item and from the picker', async () => {
      const w = mountWizard()

      await itemByLabel(w, 'image_singular').vm.$emit('update:modelValue', 4)
      expect(w.vm.$.setupState.formData.imageId).toBe(4)

      await w.findComponent({ name: 'OsImagePicker' }).vm.$emit('update:modelValue', 8)
      expect(w.vm.$.setupState.formData.imageId).toBe(8)
    })

    it('advances only once the image form validates', async () => {
      const w = mountWizard()
      expect(w.vm.$.setupState.currentStep).toBe(0)

      await w.find('button').trigger('click')

      expect(w.vm.$.setupState.currentStep).toBe(1)
      expect(w.vm.$.setupState.validatingImage).toBe(false)
    })

    it('swaps the next button for save on the schedule step', async () => {
      const w = mountWizard()
      expect(w.find('button').text()).toBe('next')

      await goToStep2(w)

      expect(w.find('button').text()).toBe('save')
    })

    it('shows the save button as busy while the parent saves', async () => {
      const w = await goToStep2(mountWizard())
      await w.setProps({ processing: true })

      expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(true)
    })
  })

  describe('step 2 — schedule', () => {
    it('explains the passcode deployment and machine scope', async () => {
      const w = await goToStep2(mountWizard())
      expect(w.text()).toContain('passcode_based_deployment_desc')
      expect(w.text()).toContain('all_machines_desc')
      expect(w.text()).toContain('passcode_validity_info')
    })

    it('requires a non-zero start date and updates it from both v-models', async () => {
      const w = await goToStep2(mountWizard())
      const item = itemByLabel(w, 'start_date')
      expect(item.props('rules')).toBe('required|nonzero')

      await item.vm.$emit('update:modelValue', 1000)
      expect(w.vm.$.setupState.formData.startDate).toBe(1000)

      await w.findAllComponents({ name: 'FlotoDatePicker' })[0].vm.$emit('update:modelValue', 2000)
      expect(w.vm.$.setupState.formData.startDate).toBe(2000)
    })

    it('updates the expiry from both v-models', async () => {
      const w = await goToStep2(mountWizard())
      const future = Date.now() + 10 * 60 * 60 * 1000

      await itemByLabel(w, 'expires_on').vm.$emit('update:modelValue', future)
      expect(w.vm.$.setupState.formData.expiresOn).toBe(future)

      await w
        .findAllComponents({ name: 'FlotoDatePicker' })[1]
        .vm.$emit('update:modelValue', future + 1000)
      expect(w.vm.$.setupState.formData.expiresOn).toBe(future + 1000)
    })

    it('validates the expiry only once one has been picked', async () => {
      const w = await goToStep2(mountWizard())
      expect(itemByLabel(w, 'expires_on').props('rules')).toEqual({})

      await itemByLabel(w, 'expires_on').vm.$emit('update:modelValue', Date.now() + 7200000)
      await w.vm.$nextTick()

      expect(itemByLabel(w, 'expires_on').props('rules')).toHaveProperty('min_date')
    })

    it('rejects a start time in the past', async () => {
      const w = await goToStep2(mountWizard())
      const disabledTime = w.findAllComponents({ name: 'FlotoDatePicker' })[0].props('disabledTime')

      expect(disabledTime(new Date(Date.now() - 60000))).toBe(true)
      expect(disabledTime(new Date(Date.now() + 60000))).toBe(false)
    })

    it('clears an expiry that a later start date would invalidate', async () => {
      const w = await goToStep2(mountWizard())
      const base = Date.now()
      w.vm.$.setupState.formData.expiresOn = base + 30 * 60 * 1000
      await w.vm.$nextTick()

      w.vm.$.setupState.formData.startDate = base + 5 * 60 * 60 * 1000
      await w.vm.$nextTick()

      expect(w.vm.$.setupState.formData.expiresOn).toBe(0)
    })

    it('keeps an expiry that still clears the one-hour minimum', async () => {
      const w = await goToStep2(mountWizard())
      const base = Date.now()
      const farFuture = base + 10 * 60 * 60 * 1000
      w.vm.$.setupState.formData.expiresOn = farFuture
      await w.vm.$nextTick()

      w.vm.$.setupState.formData.startDate = base
      await w.vm.$nextTick()

      expect(w.vm.$.setupState.formData.expiresOn).toBe(farFuture)
    })

    it('submits the deployment payload from the save button', async () => {
      const w = mountWizard()
      await itemByLabel(w, 'deployment_name').vm.$emit('update:modelValue', 'Lab rollout')
      await itemByLabel(w, 'image_singular').vm.$emit('update:modelValue', 4)
      await goToStep2(w)
      const start = Date.now() + 60000
      const end = start + 7200000
      w.vm.$.setupState.formData.startDate = start
      w.vm.$.setupState.formData.expiresOn = end
      await w.vm.$nextTick()

      await w.find('button').trigger('click')

      expect(w.emitted('submit')[0][0]).toEqual({
        displayName: 'Lab rollout',
        imageId: 4,
        deploymentType: 'manual',
        startTime: start,
        expiryTime: end,
      })
    })

    it('defaults an unset expiry to zero, meaning never', async () => {
      const w = await goToStep2(mountWizard())
      w.vm.$.setupState.formData.startDate = 5000
      await w.vm.$nextTick()

      await w.find('button').trigger('click')

      expect(w.emitted('submit')[0][0]).toMatchObject({ startTime: 5000, expiryTime: 0 })
    })

    it('falls back to now when no start date was picked', async () => {
      const w = await goToStep2(mountWizard())
      const before = Date.now()

      await w.find('button').trigger('click')

      const { startTime } = w.emitted('submit')[0][0]
      expect(startTime).toBeGreaterThanOrEqual(before)
    })
  })
})

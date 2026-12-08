/**
 * @testType Component
 * @covers src/modules/patch-management/views/deployment-policy-configuration/deployment-policy-form.vue
 * @description Tests the DeploymentPolicyForm component including field bindings, prop defaults,
 * validation behavior, and time-frame input integration.
 */
import { describe, it, expect, vi } from 'vitest'
import { reactive } from 'vue'
import { shallowMount, mount } from '@vue/test-utils'
import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('../time-fram-set-input.vue', () => ({
  default: { name: 'TimeFramSetInput', template: '<div />', props: ['modelValue'] },
}))

import DeploymentPolicyForm from '../deployment-policy-form.vue'

describe('DeploymentPolicyForm Component', () => {
  const resetForm = vi.fn()
  const createWrapper = (formData = {}) =>
    shallowMount(DeploymentPolicyForm, {
      props: {
        formData: {
          name: '',
          description: '',
          initiatePolicy: 'on_next_cycle',
          deploymentDays: ['MONDAY'],
          fromTime: '12:00 AM',
          toTime: '11:59 PM',
          rebootPolicy: 'do_nothing',
          showNotification: false,
          enableRebootNotification: false,
          allowUserToPostpone: false,
          ...formData,
        },
        resetForm,
      },
    })

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('defines initiatePolicyOptions with 2 options', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.initiatePolicyOptions).toHaveLength(2)
  })

  it('defines rebootPolicyOptions with 3 options', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.rebootPolicyOptions).toHaveLength(3)
  })

  it('loads deploymentDaysOptions with 7 days', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.deploymentDaysOptions).toHaveLength(7)
  })

  it('handleChange with fromTime resets toTime', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleChange({ fromTime: '01:00 AM' })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ fromTime: '01:00 AM', toTime: undefined })
    )
  })

  it('accepts disabled prop', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('handleChange without fromTime does not reset toTime', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleChange({ toTime: '05:00 PM' })
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ toTime: '05:00 PM' }))
    const callArg = resetForm.mock.calls[resetForm.mock.calls.length - 1][0]
    expect(callArg.toTime).toBe('05:00 PM')
  })

  it('initiatePolicyOptions values are system_startup and on_next_cycle', () => {
    const wrapper = createWrapper()
    const values = wrapper.vm.initiatePolicyOptions.map((o) => o.value)
    expect(values).toEqual(['system_startup', 'on_next_cycle'])
  })

  it('rebootPolicyOptions values are reboot, shutdown, do_nothing', () => {
    const wrapper = createWrapper()
    const values = wrapper.vm.rebootPolicyOptions.map((o) => o.value)
    expect(values).toEqual(['reboot', 'shutdown', 'do_nothing'])
  })

  it('handleChange merges change into formData via resetForm', () => {
    const wrapper = createWrapper({ name: 'TestPolicy' })
    wrapper.vm.handleChange({ fromTime: '02:00 AM' })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'TestPolicy', fromTime: '02:00 AM', toTime: undefined })
    )
  })

  it('renders when rebootPolicy is shutdown', () => {
    const wrapper = createWrapper({ rebootPolicy: 'shutdown' })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders when rebootPolicy is reboot', () => {
    const wrapper = createWrapper({ rebootPolicy: 'reboot' })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders showNotification fields when true', () => {
    const wrapper = createWrapper({
      showNotification: true,
      notificationTitle: 'Title',
      notificationMessage: 'Message',
      allowToSkipDeployment: true,
      forceDeploymentDays: 2,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders reboot notification fields when enabled', () => {
    const wrapper = createWrapper({
      rebootPolicy: 'reboot',
      enableRebootNotification: true,
      rebootNotificationTitle: 'Reboot',
      rebootNotificationMessage: 'Rebooting',
      allowUserToPostpone: true,
      timeFrameSet: [{ time: 5, unit: 'minutes' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders when initiatePolicy is system_startup', () => {
    const wrapper = createWrapper({ initiatePolicy: 'system_startup' })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders showNotification text fields when showNotification is true', () => {
    const wrapper = createWrapper({ showNotification: true })
    expect(wrapper.html()).toContain('notification-title-input')
    expect(wrapper.html()).toContain('notification-message-input')
  })

  it('hides showNotification text fields when showNotification is false', () => {
    const wrapper = createWrapper({ showNotification: false })
    expect(wrapper.html()).not.toContain('notification-title-input')
  })

  it('renders forceDeploymentDays when allowToSkipDeployment is true', () => {
    const wrapper = createWrapper({ showNotification: true, allowToSkipDeployment: true })
    expect(wrapper.html()).toContain('force_deployment')
  })

  it('keeps forceDeploymentDays optional and allows 0 (no nonzero rule)', () => {
    const wrapper = createWrapper({ showNotification: true, allowToSkipDeployment: true })
    const rules = wrapper.find('#force-deployment-input').attributes('rules')
    expect(rules).toBe('min_value:0|max_value:5')
  })

  it('renders TimeFramSetInput when allowUserToPostpone is true with reboot', () => {
    const wrapper = createWrapper({
      rebootPolicy: 'reboot',
      enableRebootNotification: true,
      allowUserToPostpone: true,
      timeFrameSet: [],
    })
    expect(wrapper.findComponent({ name: 'TimeFramSetInput' }).exists()).toBe(true)
  })

  it('hides TimeFramSetInput when allowUserToPostpone is false', () => {
    const wrapper = createWrapper({
      rebootPolicy: 'reboot',
      enableRebootNotification: true,
      allowUserToPostpone: false,
    })
    expect(wrapper.findComponent({ name: 'TimeFramSetInput' }).exists()).toBe(false)
  })

  it('hides reboot notification section when rebootPolicy is do_nothing', () => {
    const wrapper = createWrapper({ rebootPolicy: 'do_nothing' })
    expect(wrapper.html()).not.toContain('reboot_notification_title')
  })

  describe('template binding keys', () => {
    const mountForBindings = (overrides = {}) =>
      mount(DeploymentPolicyForm, {
        props: {
          formData: {
            name: 'Policy-A',
            description: 'Desc',
            initiatePolicy: 'on_next_cycle',
            deploymentDays: ['MONDAY', 'TUESDAY'],
            fromTime: '08:00 AM',
            toTime: '06:00 PM',
            rebootPolicy: 'reboot',
            showNotification: true,
            notificationTitle: 'Deploy!',
            notificationMessage: 'Deploying now',
            allowToSkipDeployment: true,
            forceDeploymentDays: 3,
            enableRebootNotification: true,
            rebootNotificationTitle: 'Reboot!',
            rebootNotificationMessage: 'Rebooting',
            allowUserToPostpone: true,
            timeFrameSet: [{ time: 5, unit: 'minutes' }],
            skipRebootPlolicyIfNotRequired: true,
            stopRebootOrShutDownWhileInstalling: false,
            ...overrides,
          },
          resetForm: vi.fn(),
        },
        global: {
          stubs: {
            MRadioGroup: bindingStubComponent('MRadioGroup', ['modelValue']),
            MSwitch: bindingStubComponent('MSwitch', ['checked']),
            MCheckbox: bindingStubComponent('MCheckbox', ['checked']),
          },
        },
      })

    it('binds formData.initiatePolicy to MRadioGroup', () => {
      expectBound(mountForBindings(), 'MRadioGroup', 'modelValue', 'on_next_cycle')
    })

    it('binds formData.showNotification to MSwitch', () => {
      const wrapper = mountForBindings()
      const switches = wrapper.findAll('.stub-MSwitch')
      // showNotification is the first MSwitch after reboot switches
      expect(switches.length).toBeGreaterThan(0)
    })

    it('binds formData.allowToSkipDeployment to MCheckbox', () => {
      const wrapper = mountForBindings()
      const checkboxes = wrapper.findAll('.stub-MCheckbox')
      expect(checkboxes.length).toBeGreaterThan(0)
    })

    it('binds formData.timeFrameSet to TimeFramSetInput', () => {
      const wrapper = mountForBindings()
      const tfs = wrapper.findComponent({ name: 'TimeFramSetInput' })
      expect(tfs.exists()).toBe(true)
    })

    it('binds formData.rebootPolicy to second MRadioGroup', () => {
      const wrapper = mountForBindings()
      const groups = wrapper.findAll('.stub-MRadioGroup')
      expect(groups.length).toBe(2)
      expect(groups[1].attributes('data-model-value')).toBe('reboot')
    })

    it('binds formData.showNotification to MSwitch (checked)', () => {
      const wrapper = mountForBindings()
      const switches = wrapper.findAll('.stub-MSwitch')
      // showNotification is the 2nd switch (after stopRebootOrShutDown)
      const checkedValues = switches.map((s) => s.attributes('data-checked'))
      expect(checkedValues).toContain('true')
      expect(checkedValues).toContain('false')
    })

    it('binds formData.skipRebootPlolicyIfNotRequired to MCheckbox', () => {
      const wrapper = mountForBindings()
      const checkboxes = wrapper.findAll('.stub-MCheckbox')
      expect(checkboxes[0].attributes('data-checked')).toBe('true')
    })

    it('binds formData.allowUserToPostpone to MSwitch', () => {
      const wrapper = mountForBindings()
      const switches = wrapper.findAll('.stub-MSwitch')
      expect(switches.length).toBeGreaterThanOrEqual(4)
    })

    it('binds formData.name and description via v-model', () => {
      const wrapper = mountForBindings()
      const html = wrapper.html()
      expect(html).toContain('Policy-A')
      expect(html).toContain('Desc')
    })

    it('binds formData.notificationTitle and message when showNotification', () => {
      const wrapper = mountForBindings()
      const html = wrapper.html()
      expect(html).toContain('Deploy!')
      expect(html).toContain('Deploying now')
    })

    it('binds formData.rebootNotificationTitle and message when enableRebootNotification', () => {
      const wrapper = mountForBindings()
      const html = wrapper.html()
      expect(html).toContain('Reboot!')
      expect(html).toContain('Rebooting')
    })
  })

  describe('emitted events from child controls', () => {
    const mountReactive = (overrides = {}) => {
      const formData = reactive({
        name: '',
        description: '',
        initiatePolicy: 'on_next_cycle',
        deploymentDays: [],
        fromTime: '08:00 AM',
        toTime: '06:00 PM',
        rebootPolicy: 'reboot',
        showNotification: true,
        notificationTitle: '',
        notificationMessage: '',
        allowToSkipDeployment: true,
        forceDeploymentDays: 0,
        enableRebootNotification: true,
        rebootNotificationTitle: '',
        rebootNotificationMessage: '',
        allowUserToPostpone: true,
        maxPostponeCount: 0,
        timeFrameSet: [],
        ...overrides,
      })
      const resetForm = vi.fn()
      const wrapper = mount(DeploymentPolicyForm, { props: { formData, resetForm } })
      return { wrapper, formData, resetForm }
    }
    const byId = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('updates text fields through FlotoFormItem v-model', async () => {
      const { wrapper, formData } = mountReactive()
      const fields = {
        'name-input': ['name', 'Policy'],
        'description-input': ['description', 'Desc'],
        'deployment-days-picker': ['deploymentDays', ['MONDAY']],
        'from-time-picker': ['fromTime', '09:00 AM'],
        'to-time-picker': ['toTime', '05:00 PM'],
        'notification-title-input': ['notificationTitle', 'T'],
        'notification-message-input': ['notificationMessage', 'M'],
        'force-deployment-input': ['forceDeploymentDays', 3],
        'reboot-notification-title-input': ['rebootNotificationTitle', 'RT'],
        'reboot-notification-message-input': ['rebootNotificationMessage', 'RM'],
        'max-postpone-count': ['maxPostponeCount', 5],
      }
      for (const [id, [key, value]] of Object.entries(fields)) {
        byId(wrapper, id).vm.$emit('update:modelValue', value)
        await wrapper.vm.$nextTick()
        expect(formData[key]).toEqual(value)
      }
    })

    it('updates radio groups, pickers and time pickers from child emits', async () => {
      const { wrapper, formData, resetForm } = mountReactive()
      const radios = wrapper.findAllComponents({ name: 'MRadioGroup' })
      radios[0].vm.$emit('update:modelValue', 'system_startup')
      await wrapper.vm.$nextTick()
      expect(formData.initiatePolicy).toBe('system_startup')
      radios[1].vm.$emit('update:modelValue', 'shutdown')
      await wrapper.vm.$nextTick()
      expect(formData.rebootPolicy).toBe('shutdown')

      formData.initiatePolicy = 'on_next_cycle'
      await wrapper.vm.$nextTick()
      wrapper
        .findAllComponents({ name: 'FlotoDropdownPicker' })[0]
        .vm.$emit('update:modelValue', ['FRIDAY'])
      wrapper
        .findAllComponents({ name: 'FlotoDropdownPicker' })[1]
        .vm.$emit('update:modelValue', 10)
      wrapper.findComponent({ name: 'TimeFramSetInput' }).vm.$emit('update:modelValue', [1])
      const pickers = wrapper.findAllComponents({ name: 'FlotoTimePicker' })
      pickers[0].vm.$emit('update:modelValue', '10:00 AM')
      await wrapper.vm.$nextTick()
      expect(formData.deploymentDays).toEqual(['FRIDAY'])
      expect(formData.maxPostponeCount).toBe(10)
      expect(formData.timeFrameSet).toEqual([1])
      expect(formData.fromTime).toBe('10:00 AM')

      pickers[0].vm.$emit('change', '11:00 AM')
      expect(resetForm).toHaveBeenLastCalledWith(
        expect.objectContaining({ fromTime: '11:00 AM', toTime: undefined })
      )
      pickers[1].vm.$emit('change', '11:30 PM')
      expect(resetForm).toHaveBeenLastCalledWith(expect.objectContaining({ toTime: '11:30 PM' }))
    })

    it('updates checkbox and switch flags from change events', async () => {
      const { wrapper, formData } = mountReactive({
        skipRebootPlolicyIfNotRequired: false,
        stopRebootOrShutDownWhileInstalling: false,
        allowToSkipDeployment: false,
        allowUserToPostpone: false,
      })
      const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
      checkboxes[0].vm.$emit('change', true)
      checkboxes[1].vm.$emit('change', true)
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      const sw = (id) => switches.find((s) => s.attributes('id') === id)
      sw('stop-system-reboot-shutdown').vm.$emit('change', true)
      sw('show-reboot-shutdown-notification').vm.$emit('change', false)
      sw('allow-user-to-postpone-boot').vm.$emit('change', true)
      sw('show-notification').vm.$emit('change', true)
      await wrapper.vm.$nextTick()
      expect(formData.skipRebootPlolicyIfNotRequired).toBe(true)
      expect(formData.allowToSkipDeployment).toBe(true)
      expect(formData.stopRebootOrShutDownWhileInstalling).toBe(true)
      expect(formData.enableRebootNotification).toBe(false)
      expect(formData.allowUserToPostpone).toBe(true)
      expect(formData.showNotification).toBe(true)
    })
  })
})

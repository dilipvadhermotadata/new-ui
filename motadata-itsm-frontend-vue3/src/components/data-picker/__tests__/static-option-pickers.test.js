import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    CHANGE: 'change',
    RELEASE: 'release',
    USER_SURVEY: 'USER_SURVEY',
    USER_SURVEY_SCHEDULE: 'USER_SURVEY_SCHEDULE',
  },
}))

vi.mock('@/modules/remote-deployment/helpers/options-map', () => ({
  remoteDeployStageOptions: () => [
    { key: 'download', text: 'Download' },
    { key: 'install', text: 'Install' },
  ],
}))

import TechnicianFormPicker from '@components/data-picker/technician-from-picker.vue'
import TechnicianFromPicker from '@components/data-picker/technician-from-picker.vue'
import SurveyStatusPicker from '@components/data-picker/survey-status-picker.vue'
import DeploymentStagePicker from '@components/data-picker/deployment-stage-picker.vue'

describe('TechnicianFormPicker', () => {
  it('renders 3 change options by default', () => {
    const opts = mount(TechnicianFormPicker).vm.$.setupState.options
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.key)).toEqual(['changeImplementor', 'changeManager', 'changeReviewer'])
  })

  it('renders 4 release options when moduleName is release', () => {
    const opts = mount(TechnicianFormPicker, {
      props: { moduleName: 'release' },
    }).vm.$.setupState.options
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.key)).toEqual([
      'releaseEngineer',
      'releaseManager',
      'qaManager',
      'releaseReviewer',
    ])
  })

  it('has unassignedValue of null', () => {
    expect(mount(TechnicianFormPicker).vm.$.setupState.unassignedValue).toBeNull()
  })
})

describe('TechnicianFromPicker', () => {
  it('renders 3 change options by default', () => {
    const opts = mount(TechnicianFromPicker).vm.$.setupState.options
    expect(opts).toHaveLength(3)
    expect(opts[0].key).toBe('changeImplementor')
  })

  it('renders 4 release options for release module', () => {
    const opts = mount(TechnicianFromPicker, {
      props: { moduleName: 'release' },
    }).vm.$.setupState.options
    expect(opts).toHaveLength(4)
    expect(opts[0].key).toBe('releaseEngineer')
  })

  it('selectedValue setter emits both update:modelValue and change', () => {
    const wrapper = mount(TechnicianFromPicker)
    wrapper.vm.$.setupState.selectedValue = 'changeManager'
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['changeManager'])
    expect(wrapper.emitted('change')[0]).toEqual(['changeManager'])
  })
})

describe('SurveyStatusPicker', () => {
  it('renders 6 survey status options by default', () => {
    const opts = mount(SurveyStatusPicker).vm.$.setupState.options
    expect(opts).toHaveLength(6)
    expect(opts.map((o) => o.key)).toEqual([
      'design',
      'readytolaunch',
      'live',
      'expired',
      'closed',
      'cancelled',
    ])
  })

  it('renders 2 schedule status options for USER_SURVEY_SCHEDULE', () => {
    const opts = mount(SurveyStatusPicker, {
      props: { moduleName: 'USER_SURVEY_SCHEDULE' },
    }).vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts.map((o) => o.key)).toEqual(['design', 'launched'])
  })

  it('handleChange emits change event', () => {
    const wrapper = mount(SurveyStatusPicker)
    wrapper.vm.$.setupState.handleChange('live')
    expect(wrapper.emitted('change')[0]).toEqual(['live'])
  })
})

describe('DeploymentStagePicker', () => {
  it('renders deep-cloned options from remoteDeployStageOptions', () => {
    const opts = mount(DeploymentStagePicker).vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'download', text: 'Download' })
  })

  it('has unassignedValue of null', () => {
    expect(mount(DeploymentStagePicker).vm.$.setupState.unassignedValue).toBeNull()
  })
})

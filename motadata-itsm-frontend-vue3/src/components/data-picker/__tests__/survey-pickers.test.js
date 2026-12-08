import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    USER_SURVEY: 'USER_SURVEY',
    USER_SURVEY_SCHEDULE: 'USER_SURVEY_SCHEDULE',
    ASSET_NON_IT: 'ASSET_NON_IT',
  },
}))

import SurveySourcePicker from '@components/data-picker/survey-source-picker.vue'

describe('SurveySourcePicker', () => {
  const wrap = (props = {}) => mount(SurveySourcePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has 2 source options', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('emits change on handleChange', () => {
    const w = wrap()
    w.vm.$.setupState.handleChange('manual')
    expect(w.emitted('change')[0][0]).toBe('manual')
  })
})

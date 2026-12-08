import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/status', () => ({
  changeStages: () => [
    { key: 'planning', text: 'Planning' },
    { key: 'approval', text: 'Approval' },
    { key: 'implementation', text: 'Implementation' },
    { key: 'review', text: 'Review' },
  ],
  releaseStages: () => [
    { key: 'planning', text: 'Planning' },
    { key: 'approval', text: 'Approval' },
    { key: 'deployment', text: 'Deployment' },
  ],
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    RELEASE: 'release',
  }),
}))

import ChangeStagePicker from '@components/data-picker/change-stage-picker.vue'

describe('ChangeStagePicker', () => {
  const wrap = (props = {}) =>
    mount(ChangeStagePicker, {
      props,
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('uses changeStages for change module', () => {
    const w = wrap({ moduleName: 'change' })
    const options = w.vm.$.setupState.options
    expect(options[0].key).toBe('all')
    expect(options.find((o) => o.key === 'planning')).toBeDefined()
  })

  it('filters out approval stage', () => {
    const w = wrap({ moduleName: 'change' })
    const options = w.vm.$.setupState.options
    expect(options.find((o) => o.key === 'approval')).toBeUndefined()
  })

  it('uses releaseStages for release module', () => {
    const w = wrap({ moduleName: 'release' })
    const options = w.vm.$.setupState.options
    expect(options.find((o) => o.key === 'deployment')).toBeDefined()
  })

  it('prepends "all" option', () => {
    const w = wrap()
    expect(w.vm.$.setupState.options[0]).toEqual({ text: 'all', key: 'all' })
  })

  it('emits change on handleChange', () => {
    const w = wrap()
    w.vm.$.setupState.handleChange('planning')
    const changes = w.emitted('update:modelValue')
    const last = changes[changes.length - 1]
    expect(last[0]).toBe('planning')
  })
})

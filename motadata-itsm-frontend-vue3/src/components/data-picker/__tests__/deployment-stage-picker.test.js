import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/remote-deployment/helpers/options-map', () => ({
  remoteDeployStageOptions: () => [
    { key: 'stage1', text: 'Stage 1' },
    { key: 'stage2', text: 'Stage 2' },
  ],
}))

import DeploymentStagePicker from '@components/data-picker/deployment-stage-picker.vue'

describe('DeploymentStagePicker', () => {
  const wrap = (props = {}) => mount(DeploymentStagePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from remoteDeployStageOptions', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'stage1', text: 'Stage 1' })
  })
})

import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@modules/remote-deployment/remote-deployment-api', () => ({
  getSupportDataApi: vi.fn().mockResolvedValue({ qualifications: [] }),
}))

vi.mock('@components/table/resizable-table.vue', () => ({
  default: { name: 'ResizableTable', template: '<div><slot /></div>' },
}))

vi.mock('../remote-office-qualification-drawer.vue', () => ({
  default: { name: 'RemoteOfficeQaulificationDrawer', template: '<div />' },
}))

import SelectedDeploymentTargets from '../selected-deployment-targets.vue'

describe('SelectedDeploymentTargets', () => {
  it('renders without errors', () => {
    const wrapper = mount(SelectedDeploymentTargets)
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(SelectedDeploymentTargets)
    expect(wrapper.props('items')).toEqual([])
    expect(wrapper.props('remoteOffices')).toEqual([])
  })

  it('defines three columns', () => {
    const wrapper = mount(SelectedDeploymentTargets)
    const ss = wrapper.vm.$.setupState
    expect(ss.columns).toHaveLength(3)
    expect(ss.columns[0].key).toBe('remoteOfficeName')
  })
})

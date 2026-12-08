import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { updateApi } = vi.hoisted(() => ({ updateApi: vi.fn() }))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  updateApi: (...a) => updateApi(...a),
}))

import UpdateConfiguration from '../update-configuration.vue'

const baseProps = (over = {}) => ({
  moduleName: 'patch_remote_deployment',
  show: false,
  resource: { id: 1, name: 'rd-1' },
  ...over,
})

describe('action-menu-items/update-configuration.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateApi.mockResolvedValue({ id: 1, name: 'rd-1' })
  })

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('initializes formData from resource', () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, { props: baseProps() })
    expect(w.vm.$.setupState.formData).toMatchObject({ id: 1, name: 'rd-1' })
  })

  it('formData updates when resource prop changes (deep clone)', async () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, { props: baseProps() })
    await w.setProps({ resource: { id: 2, name: 'rd-2' } })
    await flushPromises()
    expect(w.vm.$.setupState.formData).toMatchObject({ id: 2, name: 'rd-2' })
  })

  it('cancelAction emits "update:show" false and resets formData', async () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, {
      props: baseProps({ show: true }),
    })
    w.vm.$.setupState.formData = { id: 999, name: 'edited' }
    w.vm.$.setupState.cancelAction()
    expect(w.emitted('update:show')[0]).toEqual([false])
    expect(w.vm.$.setupState.formData).toMatchObject({ id: 1, name: 'rd-1' })
  })

  it('cancelAction handles undefined resource (clones to {})', () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, {
      props: baseProps({ resource: undefined }),
    })
    w.vm.$.setupState.cancelAction()
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('handleUpdateConfiguration calls updateApi with formData and module', async () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, { props: baseProps() })
    w.vm.$.setupState.formData = { id: 1, name: 'rd-updated' }
    await w.vm.$.setupState.handleUpdateConfiguration()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, name: 'rd-updated' }),
      'patch_remote_deployment'
    )
  })

  it('handleUpdateConfiguration emits "update:show" false and "refresh" on success', async () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, {
      props: baseProps({ show: true }),
    })
    await w.vm.$.setupState.handleUpdateConfiguration()
    expect(w.emitted('update:show')[0]).toEqual([false])
    expect(w.emitted('refresh')).toBeTruthy()
  })

  it('handleUpdateConfiguration toggles updateConfiguration flag', async () => {
    const w = shallowMountWithPlugins(UpdateConfiguration, { props: baseProps() })
    expect(w.vm.$.setupState.updateConfiguration).toBe(false)
    const p = w.vm.$.setupState.handleUpdateConfiguration()
    expect(w.vm.$.setupState.updateConfiguration).toBe(true)
    await p
    await flushPromises()
    expect(w.vm.$.setupState.updateConfiguration).toBe(false)
  })
})

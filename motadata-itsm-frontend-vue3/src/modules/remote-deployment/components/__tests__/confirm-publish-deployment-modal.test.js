import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConfirmPublishDeploymentModal from '../confirm-publish-deployment-modal.vue'

describe('components/confirm-publish-deployment-modal.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(ConfirmPublishDeploymentModal)
    expect(w.exists()).toBe(true)
  })

  it('emits "hide"', () => {
    const w = shallowMountWithPlugins(ConfirmPublishDeploymentModal)
    w.vm.$emit('hide')
    expect(w.emitted('hide')).toBeTruthy()
  })

  it('emits "confirm"', () => {
    const w = shallowMountWithPlugins(ConfirmPublishDeploymentModal)
    w.vm.$emit('confirm')
    expect(w.emitted('confirm')).toBeTruthy()
  })
})

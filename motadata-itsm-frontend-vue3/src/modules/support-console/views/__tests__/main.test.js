import { describe, it, expect, vi, beforeEach } from 'vitest'

const replace = vi.fn()
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, useRouter: () => ({ replace, push: vi.fn() }) }
})

const setCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))

let allowedModules = ['admin.organization']
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: allowedModules } }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Main from '../main.vue'

describe('views/main.vue (permission gate)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    allowedModules = ['admin.organization']
  })

  it('mounts when admin.organization is in allowed modules', () => {
    const w = shallowMountWithPlugins(Main)
    expect(w.exists()).toBe(true)
    expect(replace).not.toHaveBeenCalled()
  })

  it('redirects to 404 when permission is missing', () => {
    allowedModules = ['admin.user']
    shallowMountWithPlugins(Main)
    expect(replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets the current module to support-console on mount', () => {
    shallowMountWithPlugins(Main)
    expect(setCurrentModule).toHaveBeenCalledWith('support-console')
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockReplace = vi.fn()
const routeState = { name: 'ai-models', fullPath: '/ai' }

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ replace: mockReplace }),
    useRoute: () => routeState,
  }
})

const licenseState = {
  aiEnabled: { value: true },
  availableModules: { value: [] },
}
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => licenseState,
}))

const prefState = {
  myAllowedModules: { value: ['admin.ai'] },
}
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => prefState,
}))

vi.mock('@constants', () => ({
  default: {
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
    AI_STUDIO: 'ai_studio',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Main from '../main.vue'

const reset = () => {
  routeState.name = 'ai-models'
  routeState.fullPath = '/ai'
  licenseState.aiEnabled.value = true
  licenseState.availableModules.value = []
  prefState.myAllowedModules.value = ['admin.ai']
  mockReplace.mockClear()
}

describe('ai-management/views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reset()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(Main)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name AiManagementModule', () => {
    const wrapper = shallowMountWithPlugins(Main)
    expect(wrapper.vm.$options.name).toBe('AiManagementModule')
  })

  describe('AI text intelligence routes', () => {
    it('redirects to 404 when admin.ai.text_intelligence is missing', () => {
      routeState.name = 'admin.ai-text-intelligence'
      prefState.myAllowedModules.value = ['admin.ai']
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when AI_TEXT_INTELLIGENCE license is missing', () => {
      routeState.name = 'admin.ai-text-intelligence'
      prefState.myAllowedModules.value = ['admin.ai.text_intelligence']
      licenseState.availableModules.value = []
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows access when both permission and license present', () => {
      routeState.name = 'admin.ai-text-intelligence'
      prefState.myAllowedModules.value = ['admin.ai.text_intelligence']
      licenseState.availableModules.value = ['ai_text_intelligence']
      shallowMountWithPlugins(Main)
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })

  describe('governance route', () => {
    it('redirects to 404 when admin.ai.governance is missing even with license', () => {
      routeState.name = 'admin.governance'
      prefState.myAllowedModules.value = ['admin.ai']
      licenseState.availableModules.value = ['ai_studio', 'ai_text_intelligence']
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when neither AI_STUDIO nor AI_TEXT_INTELLIGENCE license present', () => {
      routeState.name = 'admin.governance'
      prefState.myAllowedModules.value = ['admin.ai.governance']
      licenseState.availableModules.value = []
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows access when AI_STUDIO license present', () => {
      routeState.name = 'admin.governance'
      prefState.myAllowedModules.value = ['admin.ai.governance']
      licenseState.availableModules.value = ['ai_studio']
      shallowMountWithPlugins(Main)
      expect(mockReplace).not.toHaveBeenCalled()
    })

    it('allows access when AI_TEXT_INTELLIGENCE license present', () => {
      routeState.name = 'admin.governance'
      prefState.myAllowedModules.value = ['admin.ai.governance']
      licenseState.availableModules.value = ['ai_text_intelligence']
      shallowMountWithPlugins(Main)
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })

  describe('ai-studio / knowledge routes', () => {
    it('redirects to 404 when AI_STUDIO license missing for ai-studio', () => {
      routeState.name = 'admin.ai-studio'
      prefState.myAllowedModules.value = ['admin.ai.studio']
      licenseState.availableModules.value = []
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when AI_STUDIO license missing for knowledge', () => {
      routeState.name = 'admin.knowledge'
      prefState.myAllowedModules.value = ['admin.ai.knowledge']
      licenseState.availableModules.value = []
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it.each(['admin.ai-studio', 'admin.ai-studio.view', 'admin.ai-studio.edit-team'])(
      'redirects %s to 404 when admin.ai.studio is missing even with license',
      (name) => {
        routeState.name = name
        prefState.myAllowedModules.value = ['admin.ai', 'admin.ai.knowledge']
        licenseState.availableModules.value = ['ai_studio']
        shallowMountWithPlugins(Main)
        expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
      }
    )

    it.each([
      'admin.knowledge',
      'admin.knowledge.knowledge-detail',
      'admin.knowledge.collection-element',
    ])('redirects %s to 404 when admin.ai.knowledge is missing even with license', (name) => {
      routeState.name = name
      prefState.myAllowedModules.value = ['admin.ai', 'admin.ai.studio']
      licenseState.availableModules.value = ['ai_studio']
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows ai-studio route when admin.ai.studio and AI_STUDIO license present', () => {
      routeState.name = 'admin.ai-studio'
      prefState.myAllowedModules.value = ['admin.ai.studio']
      licenseState.availableModules.value = ['ai_studio']
      shallowMountWithPlugins(Main)
      expect(mockReplace).not.toHaveBeenCalled()
    })

    it('allows knowledge route when admin.ai.knowledge and AI_STUDIO license present', () => {
      routeState.name = 'admin.knowledge'
      prefState.myAllowedModules.value = ['admin.ai.knowledge']
      licenseState.availableModules.value = ['ai_studio']
      shallowMountWithPlugins(Main)
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })

  describe('legacy AI routes', () => {
    it('redirects to 404 when admin.ai permission missing', () => {
      routeState.name = 'admin.ai-models'
      prefState.myAllowedModules.value = []
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when aiEnabled is false', () => {
      routeState.name = 'admin.ai-models'
      prefState.myAllowedModules.value = ['admin.ai']
      licenseState.aiEnabled.value = false
      shallowMountWithPlugins(Main)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows access when admin.ai permission and aiEnabled both set', () => {
      routeState.name = 'admin.ai-models'
      prefState.myAllowedModules.value = ['admin.ai']
      licenseState.aiEnabled.value = true
      shallowMountWithPlugins(Main)
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })
})

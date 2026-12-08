import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { mockReplace, mockRouterPush } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockRouterPush: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ replace: mockReplace, push: mockRouterPush })),
  useRoute: vi.fn(() => ({ query: { type: 'request' }, params: {} })),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: {
      value: [
        'admin.request_management',
        'admin.problem_management',
        'admin.change_management',
        'admin.release_management',
      ],
    },
  })),
}))

vi.mock('../../templates-api', () => ({
  getTemplatesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteTemplateApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({ id: 1, enabled: true }),
}))

import TemplatesList from '../list.vue'
import { getTemplatesApi, deleteTemplateApi, toggleEnableApi } from '../../templates-api'
import { useRoute } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'

describe('views/list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountList = (routeQuery = { type: 'request' }, allowedModules = null) => {
    useRoute.mockReturnValue({ query: routeQuery, params: {} })
    if (allowedModules) {
      usePreferenceComputed.mockReturnValue({
        myAllowedModules: { value: allowedModules },
      })
    }
    return shallowMount(TemplatesList, {
      global: {
        stubs: {
          AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['fetchFn', 'updateFn', 'deleteFn', 'columns'],
            template: '<div />',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('redirects to 404 when no currentModule (no query.type)', () => {
    mountList({ type: undefined })
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when request module is not permitted', () => {
    mountList({ type: 'request' }, ['admin.problem_management'])
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when problem module is not permitted', () => {
    mountList({ type: 'problem' }, ['admin.request_management'])
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when change module is not permitted', () => {
    mountList({ type: 'change' }, ['admin.request_management'])
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when release module is not permitted', () => {
    mountList({ type: 'release' }, ['admin.request_management'])
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('builds availableModules from allowed permissions', () => {
    const wrapper = mountList({ type: 'request' }, ['admin.request_management', 'admin.change_management'])
    const modules = wrapper.vm.$.setupState.availableModules
    expect(modules).toContain('request')
    expect(modules).toContain('change')
    expect(modules).not.toContain('problem')
    expect(modules).not.toContain('release')
  })

  it('getTemplates delegates to getTemplatesApi with currentModule', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getTemplates(10, 0)
    expect(getTemplatesApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'request' }),
      10,
      0
    )
  })

  it('updateTemplate delegates to toggleEnableApi', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updateTemplate({ id: 5, disabled: false })
    expect(toggleEnableApi).toHaveBeenCalledWith('request', 5, { disabled: false })
  })

  it('deleteTemplate delegates to deleteTemplateApi', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deleteTemplate({ id: 7 })
    expect(deleteTemplateApi).toHaveBeenCalledWith('request', 7)
  })

  it('handleModuleChange does nothing when module is the same', () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.handleModuleChange('request', vi.fn())
    expect(mockReplace).not.toHaveBeenCalled()
  })
})

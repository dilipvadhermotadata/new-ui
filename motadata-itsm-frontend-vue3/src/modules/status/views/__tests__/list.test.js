import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, reactive, h } from 'vue'

const routerReplace = vi.fn()
// Reactive so the component's watch on route.query.type fires on sidebar navigation.
const mockRoute = reactive({ query: {} })
const allowedModulesRef = ref([])

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ replace: routerReplace }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: allowedModulesRef,
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(),
  }),
}))

vi.mock('../../components/statuses.vue', () => ({
  default: {
    name: 'Statuses',
    props: ['moduleName'],
    render() {
      return h('div', {
        class: 'stub-Statuses',
        'data-module-name': this.moduleName,
      })
    },
  },
}))
vi.mock('../../components/change-statuses.vue', () => ({
  default: {
    name: 'ChangeStatuses',
    props: ['moduleName'],
    render() {
      return h('div', {
        class: 'stub-ChangeStatuses',
        'data-module-name': this.moduleName,
      })
    },
  },
}))
vi.mock('../../components/asset-statuses.vue', () => ({
  default: {
    name: 'AssetStatuses',
    props: ['moduleName'],
    render() {
      return h('div', {
        class: 'stub-AssetStatuses',
        'data-module-name': this.moduleName,
      })
    },
  },
}))

import List from '../list.vue'

function mountList() {
  return mount(List, {
    global: {
      stubs: {
        AdminPage: { template: '<div class="admin-page"><slot /></div>' },
        FlotoModuleTabs: {
          name: 'FlotoModuleTabs',
          props: ['availableModules', 'modelValue', 'excludedModules'],
          emits: ['change'],
          template:
            '<div class="floto-module-tabs" :data-modules="JSON.stringify(availableModules)" :data-active="modelValue" @click="$emit(\'change\', $attrs[\'data-next\'])"></div>',
        },
      },
    },
  })
}

describe('views/list.vue', () => {
  beforeEach(() => {
    routerReplace.mockClear()
    mockRoute.query = {}
    allowedModulesRef.value = []
  })

  describe('permission guards', () => {
    it('redirects to 404 when route.query.type is missing', () => {
      mockRoute.query = {}
      mountList()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when type=request but request_management permission is absent', () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = []
      mountList()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when type=problem but problem_management permission is absent', () => {
      mockRoute.query = { type: 'problem' }
      allowedModulesRef.value = []
      mountList()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when type=change but change_management permission is absent', () => {
      mockRoute.query = { type: 'change' }
      allowedModulesRef.value = []
      mountList()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when type=asset but asset_management permission is absent', () => {
      mockRoute.query = { type: 'asset' }
      allowedModulesRef.value = []
      mountList()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when type=release but release_management permission is absent', () => {
      mockRoute.query = { type: 'release' }
      allowedModulesRef.value = []
      mountList()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('does not redirect when permission is present', () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management']
      mountList()
      expect(routerReplace).not.toHaveBeenCalled()
    })
  })

  describe('availableModules computation', () => {
    it('includes only modules whose admin permission is in myAllowedModules', () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = [
        'admin.request_management',
        'admin.problem_management',
        'admin.task_management',
      ]
      const wrapper = mountList()
      const tabs = wrapper.find('.floto-module-tabs')
      expect(JSON.parse(tabs.attributes('data-modules'))).toEqual(['request', 'problem', 'task'])
    })

    it('builds a complete list when every module permission is present', () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = [
        'admin.request_management',
        'admin.problem_management',
        'admin.change_management',
        'admin.asset_management',
        'admin.cmdb_management',
        'admin.release_management',
        'admin.task_management',
      ]
      const wrapper = mountList()
      const modules = JSON.parse(wrapper.find('.floto-module-tabs').attributes('data-modules'))
      expect(modules).toEqual(['request', 'problem', 'change', 'asset', 'cmdb', 'release', 'task'])
    })
  })

  describe('conditional sub-component rendering', () => {
    it('renders ChangeStatuses for type=change', () => {
      mockRoute.query = { type: 'change' }
      allowedModulesRef.value = ['admin.change_management']
      const wrapper = mountList()
      expect(wrapper.find('.stub-ChangeStatuses').exists()).toBe(true)
      expect(wrapper.find('.stub-AssetStatuses').exists()).toBe(false)
      expect(wrapper.find('.stub-Statuses').exists()).toBe(false)
    })

    it('renders ChangeStatuses for type=release', () => {
      mockRoute.query = { type: 'release' }
      allowedModulesRef.value = ['admin.release_management']
      const wrapper = mountList()
      expect(wrapper.find('.stub-ChangeStatuses').exists()).toBe(true)
    })

    it('renders AssetStatuses for type=asset', () => {
      mockRoute.query = { type: 'asset' }
      allowedModulesRef.value = ['admin.asset_management']
      const wrapper = mountList()
      expect(wrapper.find('.stub-AssetStatuses').exists()).toBe(true)
      expect(wrapper.find('.stub-ChangeStatuses').exists()).toBe(false)
    })

    it('renders AssetStatuses for type=cmdb (no admin permission required)', () => {
      mockRoute.query = { type: 'cmdb' }
      allowedModulesRef.value = []
      const wrapper = mountList()
      expect(wrapper.find('.stub-AssetStatuses').exists()).toBe(true)
    })

    it('renders generic Statuses for type=request', () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management']
      const wrapper = mountList()
      expect(wrapper.find('.stub-Statuses').exists()).toBe(true)
      expect(wrapper.find('.stub-ChangeStatuses').exists()).toBe(false)
      expect(wrapper.find('.stub-AssetStatuses').exists()).toBe(false)
    })

    it('passes moduleName down to the active sub-component', () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management']
      const wrapper = mountList()
      expect(wrapper.find('.stub-Statuses').attributes('data-module-name')).toBe('request')
    })
  })

  describe('handleModuleChange', () => {
    it('calls router.replace with the new query type when a different tab is selected', async () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management', 'admin.problem_management']
      const wrapper = mountList()
      // Construction-time replace is not relevant; we want the change-driven one.
      routerReplace.mockClear()

      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'problem')

      expect(routerReplace).toHaveBeenCalledWith({ query: { type: 'problem' } })
    })

    it('does not navigate when the selected tab matches the current module', async () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management']
      const wrapper = mountList()
      routerReplace.mockClear()

      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'request')

      expect(routerReplace).not.toHaveBeenCalled()
    })
  })

  // Bug 43153-followup: navigating between status pages via the left sidebar changes only
  // ?type on the same route, so setup doesn't re-run — the view must react to the change.
  describe('reacts to route.query.type changes (sidebar navigation)', () => {
    it('switches the active tab and child list when type changes', async () => {
      mockRoute.query = { type: 'problem' }
      allowedModulesRef.value = ['admin.problem_management', 'admin.request_management']
      const wrapper = mountList()
      expect(wrapper.find('.floto-module-tabs').attributes('data-active')).toBe('problem')

      // Sidebar navigation to Request Status — same route, query only.
      mockRoute.query = { type: 'request' }
      await flushPromises()

      expect(wrapper.find('.floto-module-tabs').attributes('data-active')).toBe('request')
      expect(wrapper.find('.stub-Statuses').attributes('data-module-name')).toBe('request')
    })

    it('switches to the asset list component when type changes to asset', async () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management', 'admin.asset_management']
      const wrapper = mountList()
      expect(wrapper.find('.stub-Statuses').exists()).toBe(true)

      mockRoute.query = { type: 'asset' }
      await flushPromises()

      expect(wrapper.find('.stub-AssetStatuses').exists()).toBe(true)
      expect(wrapper.find('.stub-Statuses').exists()).toBe(false)
    })

    it('ignores an unknown type (keeps the current module)', async () => {
      mockRoute.query = { type: 'request' }
      allowedModulesRef.value = ['admin.request_management']
      const wrapper = mountList()

      mockRoute.query = { type: 'not-a-module' }
      await flushPromises()

      expect(wrapper.find('.floto-module-tabs').attributes('data-active')).toBe('request')
    })
  })
})

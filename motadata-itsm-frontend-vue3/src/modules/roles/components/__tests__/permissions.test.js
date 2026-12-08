import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Use hoisted so we can mutate route inside tests
const { mockRoute, mockUseRoute } = vi.hoisted(() => {
  const mockRoute = { query: {} }
  return {
    mockRoute,
    mockUseRoute: vi.fn(() => mockRoute),
  }
})

vi.mock('vue-router', () => ({
  useRoute: mockUseRoute,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { mockFindValueObject, mockFlattenRecursive } = vi.hoisted(() => ({
  mockFindValueObject: vi.fn((tree, key) => ({ permissionKey: key, children: [] })),
  mockFlattenRecursive: vi.fn(() => []),
}))

vi.mock('@/data/recursive', () => ({
  findValueObject: (...args) => mockFindValueObject(...args),
  flattenRecursive: (...args) => mockFlattenRecursive(...args),
}))

const { mockGetSupportedPerissionsApi } = vi.hoisted(() => ({
  mockGetSupportedPerissionsApi: vi.fn(),
}))

vi.mock('../../roles-api', () => ({
  getSupportedPerissionsApi: (...args) => mockGetSupportedPerissionsApi(...args),
}))

vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: { name: 'HierarchyExplorer', template: '<div />' },
}))

import Permissions from '../permissions.vue'

describe('Permissions component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
    mockGetSupportedPerissionsApi.mockResolvedValue({
      incident: [{ permissionKey: 'incident_view', name: 'View Incident', children: [] }],
      change: [{ permissionKey: 'change_view', name: 'View Change', children: [] }],
    })
  })

  function mountPermissions(props = {}) {
    return shallowMount(Permissions, {
      props: {
        modelValue: [],
        disabled: false,
        ...props,
      },
      global: {
        stubs: {
          FlotoContentLoader: {
            props: ['loading'],
            template: '<div><slot /></div>',
          },
          MTab: {
            props: ['value', 'position'],
            emits: ['change'],
            template: '<div><slot /></div>',
          },
          MTabPane: {
            props: ['tab'],
            template: '<div><slot /></div>',
          },
          FlotoScrollView: { template: '<div><slot /></div>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          HierarchyExplorer: { name: 'HierarchyExplorer', template: '<div />' },
          MCheckbox: {
            props: ['checked', 'disabled'],
            emits: ['change'],
            template:
              '<input type="checkbox" :checked="checked" @change="$emit(\'change\', $event.target.checked)" />',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountPermissions()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with loadingPermissions=true', () => {
    const wrapper = mountPermissions()
    expect(wrapper.vm.$.setupState.loadingPermissions).toBe(true)
  })

  it('calls getSupportedPerissionsApi on mount with null when no moduleName', () => {
    mountPermissions()
    expect(mockGetSupportedPerissionsApi).toHaveBeenCalledWith(null)
  })

  it('calls getSupportedPerissionsApi with moduleName from route query', () => {
    mockRoute.query = { moduleName: 'project' }
    mountPermissions()
    expect(mockGetSupportedPerissionsApi).toHaveBeenCalledWith('project')
  })

  it('sets permissions and sets loadingPermissions=false after API resolves', async () => {
    const wrapper = mountPermissions()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.loadingPermissions).toBe(false)
    expect(wrapper.vm.$.setupState.permissions).toHaveProperty('incident')
    expect(wrapper.vm.$.setupState.permissions).toHaveProperty('change')
  })

  it('sets currentModuleTab to first key after API resolves', async () => {
    const wrapper = mountPermissions()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentModuleTab).toBe('incident')
  })

  it('permissionTabs computed returns keys of permissions', async () => {
    const wrapper = mountPermissions()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.permissionTabs).toEqual(['incident', 'change'])
  })

  it('permissionTabs is empty array when permissions is empty', () => {
    mockGetSupportedPerissionsApi.mockResolvedValue({})
    const wrapper = mountPermissions()
    expect(wrapper.vm.$.setupState.permissionTabs).toEqual([])
  })

  it('handles empty API response gracefully', async () => {
    mockGetSupportedPerissionsApi.mockResolvedValue({})
    const wrapper = mountPermissions()
    await vi.dynamicImportSettled()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentModuleTab).toBe('')
    expect(wrapper.vm.$.setupState.loadingPermissions).toBe(false)
  })

  describe('handlePermissionToggle', () => {
    it('emits remove with filtered permissions when disabled (isEnabled=false)', async () => {
      mockFindValueObject.mockReturnValue({ permissionKey: 'incident_view', children: [] })
      mockFlattenRecursive.mockReturnValue([])
      const wrapper = mountPermissions({ modelValue: ['incident_view', 'incident_create'] })
      wrapper.vm.$.setupState.handlePermissionToggle(false, 'incident_view', 'incident', null)
      expect(wrapper.emitted('remove')).toBeTruthy()
      const emittedValue = wrapper.emitted('remove')[0][0]
      expect(emittedValue).not.toContain('incident_view')
      expect(emittedValue).toContain('incident_create')
    })

    it('emits add with permission key when enabled (isEnabled=true)', () => {
      const wrapper = mountPermissions({ modelValue: [] })
      wrapper.vm.$.setupState.handlePermissionToggle(true, 'incident_view', 'incident', null)
      expect(wrapper.emitted('add')).toBeTruthy()
      expect(wrapper.emitted('add')[0]).toEqual(['incident_view', 'incident'])
    })

    it('calls toggle when enabled and toggle is provided', () => {
      const mockToggle = vi.fn()
      const wrapper = mountPermissions({ modelValue: [] })
      wrapper.vm.$.setupState.handlePermissionToggle(true, 'incident_view', 'incident', mockToggle)
      expect(mockToggle).toHaveBeenCalledTimes(1)
    })

    it('does not call toggle when isEnabled is false', () => {
      mockFindValueObject.mockReturnValue({ permissionKey: 'incident_view', children: [] })
      mockFlattenRecursive.mockReturnValue([])
      const mockToggle = vi.fn()
      const wrapper = mountPermissions({ modelValue: ['incident_view'] })
      wrapper.vm.$.setupState.handlePermissionToggle(false, 'incident_view', 'incident', mockToggle)
      expect(mockToggle).not.toHaveBeenCalled()
    })

    it('removes child permissions recursively when disabling parent', () => {
      mockFindValueObject.mockReturnValue({
        permissionKey: 'incident_view',
        children: [{ permissionKey: 'incident_create' }],
      })
      mockFlattenRecursive.mockReturnValue([{ permissionKey: 'incident_create' }])
      const wrapper = mountPermissions({
        modelValue: ['incident_view', 'incident_create', 'other_perm'],
      })
      wrapper.vm.$.setupState.handlePermissionToggle(false, 'incident_view', 'incident', null)
      const emittedValue = wrapper.emitted('remove')[0][0]
      expect(emittedValue).not.toContain('incident_view')
      expect(emittedValue).not.toContain('incident_create')
      expect(emittedValue).toContain('other_perm')
    })
  })

  describe('isManageComputerPermissionSupported', () => {
    it('returns true when deployment_can_manage_computers is in value and is permission key', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.isManageComputerPermissionSupported(
        ['deployment_can_manage_computers'],
        'deployment_can_manage_computers'
      )
      expect(result).toBe(true)
    })

    it('returns true when patch_can_manage_computers is in value and is permission key', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.isManageComputerPermissionSupported(
        ['patch_can_manage_computers'],
        'patch_can_manage_computers'
      )
      expect(result).toBe(true)
    })

    it('returns undefined when permission key is not computer-related', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.isManageComputerPermissionSupported(
        ['deployment_can_manage_computers'],
        'some_other_key'
      )
      expect(result).toBeUndefined()
    })

    it('returns undefined when value does not include the permission key', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.isManageComputerPermissionSupported(
        [],
        'deployment_can_manage_computers'
      )
      expect(result).toBeUndefined()
    })
  })

  describe('showManageComputerPermissionNote', () => {
    it('returns patch note when only deployment_can_manage_computers present', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.showManageComputerPermissionNote([
        'deployment_can_manage_computers',
      ])
      expect(result).toBe('manage_computer_patch_permission_note')
    })

    it('returns deployment note when only patch_can_manage_computers present', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.showManageComputerPermissionNote([
        'patch_can_manage_computers',
      ])
      expect(result).toBe('manage_computer_deployment_permission_note')
    })

    it('returns undefined when both computer permissions are present', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.showManageComputerPermissionNote([
        'deployment_can_manage_computers',
        'patch_can_manage_computers',
      ])
      expect(result).toBeUndefined()
    })

    it('returns undefined when neither computer permission is present', () => {
      const wrapper = mountPermissions()
      const result = wrapper.vm.$.setupState.showManageComputerPermissionNote([])
      expect(result).toBeUndefined()
    })
  })

  describe('isManageEndpointDependencyWarning', () => {
    it('returns false when endpoint_view_can_manage is in value', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isManageEndpointDependencyWarning(
          ['endpoint_view_can_manage', 'patch_can_manage'],
          'patch_can_manage'
        )
      ).toBe(false)
    })

    it('returns true when patch_can_manage is in value and is the key', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isManageEndpointDependencyWarning(
          ['patch_can_manage'],
          'patch_can_manage'
        )
      ).toBe(true)
    })

    it('returns true when can_manage_vuln is in value and is the key', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isManageEndpointDependencyWarning(
          ['can_manage_vuln'],
          'can_manage_vuln'
        )
      ).toBe(true)
    })

    it('returns true when deployment_can_manage is in value and is the key', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isManageEndpointDependencyWarning(
          ['deployment_can_manage'],
          'deployment_can_manage'
        )
      ).toBe(true)
    })

    it('returns false when permission key is not in value', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isManageEndpointDependencyWarning([], 'patch_can_manage')
      ).toBe(false)
    })
  })

  describe('manageConversationsInfo', () => {
    it('names Reply, Forward and Collaborate for Request', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.manageConversationsInfo('request_can_manage_conversations')
      ).toBe('request_manage_conversations_info')
    })

    it.each(['problem', 'change', 'release', 'project'])(
      'names only Collaborate for %s',
      (moduleName) => {
        const wrapper = mountPermissions()
        expect(
          wrapper.vm.$.setupState.manageConversationsInfo(`${moduleName}_can_manage_conversations`)
        ).toBe('manage_conversations_info')
      }
    )

    it.each(['request_can_manage_notes', 'request_can_create_conversations', undefined])(
      'shows no info for %s',
      (permissionKey) => {
        const wrapper = mountPermissions()
        expect(wrapper.vm.$.setupState.manageConversationsInfo(permissionKey)).toBeUndefined()
      }
    )
  })

  describe('showManageEndpointDependencyNote', () => {
    it('returns patch dependency warning for patch_can_manage', () => {
      const wrapper = mountPermissions()
      expect(wrapper.vm.$.setupState.showManageEndpointDependencyNote('patch_can_manage')).toBe(
        'manage_endpoint_patch_dependency_warning'
      )
    })

    it('returns vulnerability dependency warning for can_manage_vuln', () => {
      const wrapper = mountPermissions()
      expect(wrapper.vm.$.setupState.showManageEndpointDependencyNote('can_manage_vuln')).toBe(
        'manage_endpoint_vulnerability_dependency_warning'
      )
    })

    it('returns deployment dependency warning for deployment_can_manage', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.showManageEndpointDependencyNote('deployment_can_manage')
      ).toBe('manage_endpoint_deployment_dependency_warning')
    })

    it('returns undefined for unknown permission key', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.showManageEndpointDependencyNote('some_other_perm')
      ).toBeUndefined()
    })
  })

  describe('isAdminEndpointDependencyWarning', () => {
    it('returns false when can_manage_endpoints is in value', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isAdminEndpointDependencyWarning(
          ['can_manage_endpoints', 'can_manage_vuln_mgmt'],
          'can_manage_vuln_mgmt'
        )
      ).toBe(false)
    })

    it('returns true when can_manage_vuln_mgmt is in value and is the key', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isAdminEndpointDependencyWarning(
          ['can_manage_vuln_mgmt'],
          'can_manage_vuln_mgmt'
        )
      ).toBe(true)
    })

    it('returns true when can_manage_patch_management is in value and is the key', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isAdminEndpointDependencyWarning(
          ['can_manage_patch_management'],
          'can_manage_patch_management'
        )
      ).toBe(true)
    })

    it('returns false when permission key is not in value', () => {
      const wrapper = mountPermissions()
      expect(
        wrapper.vm.$.setupState.isAdminEndpointDependencyWarning([], 'can_manage_vuln_mgmt')
      ).toBe(false)
    })
  })

  it('accepts and uses modelValue prop', () => {
    const wrapper = mountPermissions({ modelValue: ['perm1', 'perm2'] })
    expect(wrapper.props('modelValue')).toEqual(['perm1', 'perm2'])
  })

  it('accepts disabled prop', () => {
    const wrapper = mountPermissions({ disabled: true })
    expect(wrapper.props('disabled')).toBe(true)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGetGlobalUserApi = vi.fn().mockResolvedValue({
  id: 1,
  name: 'Test User',
  email: 'test@test.com',
})

vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: (...args) => mockGetGlobalUserApi(...args),
}))

vi.mock('./user-profile.vue', () => ({
  default: { name: 'UserProfile', template: '<div />', props: ['user'] },
}))

vi.mock('./user-assets.vue', () => ({
  default: { name: 'UserAssets', template: '<div />', props: ['moduleName', 'user'] },
}))

vi.mock('./recent-requests.vue', () => ({
  default: { name: 'RecentRequests', template: '<div />', props: ['user'] },
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'asset', 'cmdb'] },
  })),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianComputed: vi.fn(() => ({
    technician: { value: vi.fn(() => ({})) },
  })),
}))

// Controllable per-test: the branch added myAllowedModules as a second gate on
// hasAssetModule / hasCmdbModule. Mutate mockMyAllowedModules.value before factory().
const mockMyAllowedModules = vi.hoisted(() => ({ value: ['request', 'asset', 'cmdb'] }))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: vi.fn(() => ({ myAllowedModules: mockMyAllowedModules })),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', REQUEST: 'request' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k) => k,
    tc: (k) => k,
  })),
}))

import BaseUserDrawer from '../_base-user-drawer.vue'

describe('FlotoUserDrawer', () => {
  let wrapper

  const factory = (props = {}) => {
    return shallowMount(BaseUserDrawer, {
      props: {
        // Don't pass userId by default to avoid setup API call
        immediateApiCall: false,
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    // Reset myAllowedModules to the permissive default before each test
    mockMyAllowedModules.value = ['request', 'asset', 'cmdb']
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('disabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('disabled')).toBe(false)
    })

    it('user defaults to empty object', () => {
      wrapper = factory()
      expect(wrapper.props('user')).toEqual({})
    })

    it('triggerClass defaults to empty object', () => {
      wrapper = factory()
      expect(wrapper.props('triggerClass')).toEqual({})
    })

    it('userId defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('userId')).toBeUndefined()
    })

    it('immediateApiCall defaults to true', () => {
      wrapper = shallowMount(BaseUserDrawer, {
        props: {},
      })
      expect(wrapper.props('immediateApiCall')).toBe(true)
    })

    it('syncDataWithTrigger defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('syncDataWithTrigger')).toBe(true)
    })

    it('showAvatar defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('showAvatar')).toBe(false)
    })

    it('size defaults to medium', () => {
      wrapper = factory()
      expect(wrapper.props('size')).toBe('medium')
    })

    it('defaultText defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('defaultText')).toBeUndefined()
    })
  })

  // ── avatarSize ──
  describe('avatarSize', () => {
    it('returns 20 for default size', () => {
      wrapper = factory()
      expect(wrapper.vm.avatarSize).toBe(20)
    })

    it('returns 30 for large size', () => {
      wrapper = factory({ size: 'large' })
      expect(wrapper.vm.avatarSize).toBe(30)
    })

    it('returns numeric value for numeric string', () => {
      wrapper = factory({ size: '40' })
      expect(wrapper.vm.avatarSize).toBe('40')
    })
  })

  // ── mainUser ──
  describe('mainUser', () => {
    it('returns fullUser value', () => {
      wrapper = factory({ user: { id: 1, name: 'John' } })
      expect(wrapper.vm.mainUser.name).toBe('John')
    })
  })

  // ── Module checks ──
  describe('module availability', () => {
    it('hasAssetModule returns true when asset in availableModules', () => {
      wrapper = factory()
      expect(wrapper.vm.hasAssetModule).toBe(true)
    })

    it('hasCmdbModule returns true when cmdb in availableModules', () => {
      wrapper = factory()
      expect(wrapper.vm.hasCmdbModule).toBe(true)
    })

    it('hasRequestModule returns true when request in availableModules', () => {
      wrapper = factory()
      expect(wrapper.vm.hasRequestModule).toBe(true)
    })

    // ── myAllowedModules gating (branch change) ──
    it('hasAssetModule returns false when asset is licensed but not in myAllowedModules', () => {
      mockMyAllowedModules.value = ['request', 'cmdb'] // asset excluded
      wrapper = factory()
      expect(wrapper.vm.hasAssetModule).toBe(false)
    })

    it('hasCmdbModule returns false when cmdb is licensed but not in myAllowedModules', () => {
      mockMyAllowedModules.value = ['request', 'asset'] // cmdb excluded
      wrapper = factory()
      expect(wrapper.vm.hasCmdbModule).toBe(false)
    })

    it('hasAssetModule returns false when myAllowedModules is empty', () => {
      mockMyAllowedModules.value = []
      wrapper = factory()
      expect(wrapper.vm.hasAssetModule).toBe(false)
      expect(wrapper.vm.hasCmdbModule).toBe(false)
    })

    it('hasAssetModule requires asset in BOTH availableModules and myAllowedModules', () => {
      // asset present in both → true
      mockMyAllowedModules.value = ['asset']
      wrapper = factory()
      expect(wrapper.vm.hasAssetModule).toBe(true)
    })

    it('hasRequestModule is NOT gated by myAllowedModules', () => {
      // request absent from myAllowedModules must not affect hasRequestModule
      mockMyAllowedModules.value = []
      wrapper = factory()
      expect(wrapper.vm.hasRequestModule).toBe(true)
    })
  })

  // ── isAnonymizedUser ──
  describe('isAnonymizedUser', () => {
    it('returns false for normal user', () => {
      wrapper = factory({ user: { name: 'John Doe' } })
      expect(wrapper.vm.isAnonymizedUser).toBe(false)
    })

    it('detects anonymized user', () => {
      wrapper = factory({ user: { name: 'User (anonymized)' } })
      expect(wrapper.vm.isAnonymizedUser).toBe(true)
    })
  })

  // ── State ──
  describe('state', () => {
    it('isOpen starts false', () => {
      wrapper = factory()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('currentTab defaults to profile', () => {
      wrapper = factory()
      expect(wrapper.vm.currentTab).toBe('profile')
    })
  })

  // ── open method ──
  describe('open', () => {
    it('does nothing when disabled', () => {
      wrapper = factory({ disabled: true, user: { id: 1, name: 'Test' } })
      wrapper.vm.open()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('does nothing for system user', () => {
      wrapper = factory({ user: { id: 1, systemUser: true } })
      wrapper.vm.open()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('does nothing for systemUserId', () => {
      wrapper = factory({ userId: -93102 })
      wrapper.vm.open()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('does nothing for guestUserId', () => {
      wrapper = factory({ userId: -93103 })
      wrapper.vm.open()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('does nothing for anonymized user', () => {
      wrapper = factory({ user: { name: 'User (anonymized)' } })
      wrapper.vm.open()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('opens drawer for valid user', () => {
      wrapper = factory({ user: { id: 1, name: 'Valid User' } })
      wrapper.vm.open()
      expect(wrapper.vm.isOpen).toBe(true)
      expect(wrapper.vm.loading).toBe(true)
    })
  })

  // ── close method ──
  describe('close', () => {
    it('sets isOpen to false', () => {
      wrapper = factory({ user: { id: 1, name: 'Test' } })
      wrapper.vm.isOpen = true
      wrapper.vm.close()
      expect(wrapper.vm.isOpen).toBe(false)
    })
  })

  // ── User watch ──
  describe('user watch', () => {
    it('updates fullUser when syncDataWithTrigger is true', async () => {
      wrapper = factory({
        user: { id: 1, name: 'Original' },
        syncDataWithTrigger: true,
      })
      await wrapper.setProps({ user: { id: 1, name: 'Updated' } })
      expect(wrapper.vm.mainUser.name).toBe('Updated')
    })
  })

  // ── Setup user resolution ──
  describe('setup user resolution', () => {
    it('sets System name for systemUserId', () => {
      wrapper = shallowMount(BaseUserDrawer, {
        props: { userId: -93102, immediateApiCall: true },
      })
      expect(wrapper.vm.mainUser.name).toBe('System')
    })

    it('sets Guest User name for guestUserId', () => {
      wrapper = shallowMount(BaseUserDrawer, {
        props: { userId: -93103, immediateApiCall: true },
      })
      expect(wrapper.vm.mainUser.name).toBe('Guest User')
    })
  })

  // An unset user field would otherwise render the generic placeholder avatar
  // with no name beside it — see the patch detail "Approved By" regression.
  describe('avatar visibility', () => {
    const avatar = (w) => w.findComponent({ name: 'FlotoUserAvatar' })

    it('renders no avatar when there is no user at all', () => {
      wrapper = factory({ showAvatar: true })
      expect(avatar(wrapper).exists()).toBe(false)
    })

    it('falls back to defaultText when there is no user', () => {
      wrapper = factory({ showAvatar: true, defaultText: '---' })
      expect(wrapper.text()).toContain('---')
    })

    it('renders the avatar for a user passed by object', () => {
      wrapper = factory({ showAvatar: true, user: { id: 1, name: 'John' } })
      expect(avatar(wrapper).exists()).toBe(true)
    })

    it('renders the avatar as soon as a userId is given, before the lookup resolves', () => {
      wrapper = factory({ showAvatar: true, userId: 7 })
      expect(avatar(wrapper).exists()).toBe(true)
    })

    it('still renders no avatar when showAvatar is off but a user exists', () => {
      wrapper = factory({ user: { id: 1, name: 'John' } })
      expect(avatar(wrapper).exists()).toBe(false)
    })
  })
})

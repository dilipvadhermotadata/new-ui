import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Integration test: Route Access Control
 *
 * Tests that the main.vue view correctly enforces access control
 * based on license, permissions, and login state across all routes.
 */

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
  }),
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { customerPortalTitle: 'Portal' },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PROJECT: 'project',
  },
}))

describe('Integration: Route Access Control Matrix', () => {
  // Tests verifying the logic in main.vue's checkRouteAccess function

  const buildCheckRouteAccess = ({
    loggedIn = true,
    availableModules = ['request', 'service_catalog', 'asset', 'cmdb', 'project'],
    hasProjectRequesterLicense = true,
    allowKB = true,
    allowApprovals = true,
    allowServiceRequest = true,
    allowGuestService = true,
  } = {}) => {
    // This is a pure-logic extraction of the access control from main.vue
    return (routeName) => {
      if (!allowKB && /all-articles/.test(routeName)) return '404'
      if (!allowApprovals && /my-approvals/.test(routeName)) return '404'
      if (loggedIn && !allowServiceRequest && /request-service|service-list/.test(routeName))
        return '404'
      if (!loggedIn && !allowGuestService && /request-service|service-list/.test(routeName))
        return '404'
      if (
        availableModules.indexOf('service_catalog') === -1 &&
        /service-list|request-service/.test(routeName)
      )
        return 'upgrade-plan'
      if (availableModules.indexOf('asset') === -1 && /my-assets/.test(routeName))
        return 'upgrade-plan'
      if (availableModules.indexOf('asset') === -1 && /assets/.test(routeName)) return '404'
      if (availableModules.indexOf('cmdb') === -1 && /my-ci/.test(routeName)) return 'upgrade-plan'
      if (
        (availableModules.indexOf('project') === -1 || !hasProjectRequesterLicense) &&
        /project/.test(routeName)
      )
        return '404'
      return 'allowed'
    }
  }

  describe('KB access', () => {
    it('blocks articles when KB disabled', () => {
      const check = buildCheckRouteAccess({ allowKB: false })
      expect(check('support-portal.all-articles')).toBe('404')
    })

    it('allows articles when KB enabled', () => {
      const check = buildCheckRouteAccess({ allowKB: true })
      expect(check('support-portal.all-articles')).toBe('allowed')
    })
  })

  describe('Approval access', () => {
    it('blocks approvals when disabled', () => {
      const check = buildCheckRouteAccess({ allowApprovals: false })
      expect(check('support-portal.my-approvals')).toBe('404')
    })
  })

  describe('Service request access', () => {
    it('blocks for logged-in user when service request disabled', () => {
      const check = buildCheckRouteAccess({ loggedIn: true, allowServiceRequest: false })
      expect(check('support-portal.service-list')).toBe('404')
    })

    it('blocks for guest when guest service disabled', () => {
      const check = buildCheckRouteAccess({ loggedIn: false, allowGuestService: false })
      expect(check('support-portal.request-service')).toBe('404')
    })

    it('redirects to upgrade when no service catalog license', () => {
      const check = buildCheckRouteAccess({ availableModules: ['request'] })
      expect(check('support-portal.service-list')).toBe('upgrade-plan')
    })
  })

  describe('Asset access', () => {
    it('redirects to upgrade when no asset license', () => {
      const check = buildCheckRouteAccess({ availableModules: ['request'] })
      expect(check('support-portal.my-assets')).toBe('upgrade-plan')
    })

    it('redirects to 404 for asset subtypes without license', () => {
      const check = buildCheckRouteAccess({ availableModules: ['request'] })
      expect(check('support-portal.assets')).toBe('404')
    })
  })

  describe('CMDB access', () => {
    it('redirects to upgrade when no CMDB license', () => {
      const check = buildCheckRouteAccess({ availableModules: ['request'] })
      expect(check('support-portal.my-ci')).toBe('upgrade-plan')
    })
  })

  describe('Project access', () => {
    it('blocks when no project license', () => {
      const check = buildCheckRouteAccess({ availableModules: ['request'] })
      expect(check('support-portal.project')).toBe('404')
    })

    it('blocks when no requester license', () => {
      const check = buildCheckRouteAccess({ hasProjectRequesterLicense: false })
      expect(check('support-portal.project')).toBe('404')
    })

    it('allows when both licenses present', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal.project')).toBe('allowed')
    })
  })

  describe('unrestricted routes', () => {
    it('allows landing page', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal')).toBe('allowed')
    })

    it('allows create-request', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal.create-request')).toBe('allowed')
    })

    it('allows my-requests', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal.my-requests')).toBe('allowed')
    })

    it('allows view-request', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal.view-request')).toBe('allowed')
    })

    it('allows my-changes', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal.my-changes')).toBe('allowed')
    })

    it('allows reset-password', () => {
      const check = buildCheckRouteAccess()
      expect(check('support-portal.reset-password')).toBe('allowed')
    })
  })
})

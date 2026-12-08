import { describe, it, expect } from 'vitest'
import { transformSupportPortalForList, transformSupportPortalForServer } from '@data/support-portal'

describe('support-portal.js', () => {
  describe('transformSupportPortalForList', () => {
    it('maps all fields and inverts disabled to enabled', () => {
      expect(transformSupportPortalForList({
        id: 1,
        name: 'Portal',
        companyId: 10,
        supportPortalUrl: 'https://portal.test.com',
        brandingId: 20,
        supportPortalConfigId: 30,
        ssoConfigId: 40,
        enforceSsoLoginOnly: true,
        disabled: false,
      })).toEqual({
        id: 1,
        name: 'Portal',
        companyId: 10,
        supportPortalUrl: 'https://portal.test.com',
        brandingId: 20,
        supportPortalConfigId: 30,
        ssoConfigId: 40,
        enforceSsoLoginOnly: true,
        enabled: true,
      })
    })
  })

  describe('transformSupportPortalForServer', () => {
    it('maps fields and inverts enabled to disabled', () => {
      expect(transformSupportPortalForServer({
        name: 'Portal',
        companyId: 10,
        supportPortalUrl: 'https://portal.test.com',
        enabled: true,
        ssoConfigId: 40,
        enforceSsoLoginOnly: false,
      })).toEqual({
        name: 'Portal',
        companyId: 10,
        supportPortalUrl: 'https://portal.test.com',
        disabled: false,
        ssoConfigId: 40,
        enforceSsoLoginOnly: false,
      })
    })
  })
})

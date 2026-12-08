import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({ mockedServer: true })),
  transformFlotoSchedule: vi.fn((s) => ({ mockedSchedule: true })),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformLdapConfigurations,
  transformLdapHistory,
  transformLdapConfigurationsForServer,
  transformLdapSchedule,
  transformLdapScheduleForServer,
  transformLdapFailedUsers,
} from '@data/ldap-configurations'

describe('ldap-configurations.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformLdapConfigurations', () => {
    it('transforms ldap configuration with urls', () => {
      const result = transformLdapConfigurations({
        id: 1,
        name: 'LDAP 1',
        urls: ['ldap://server1', 'ldap://server2'],
        schedule: { cron: '0 0 * * *' },
        nextFireTime: 1000,
        lastFiredTime: 2000,
        status: 'success',
        disabled: false,
        baseList: ['dc=test,dc=com'],
        userDn: 'cn=admin',
        password: 'pass',
        firstNameField: 'givenName',
        lastNameField: 'sn',
        emailField: 'mail',
        groupBase: 'ou=groups',
        blockUnFoundUser: true,
        attributes: { attr1: 'val1' },
        notificationEmail: 'admin@test.com',
        deleteableOob: true,
        updatebleOob: false,
        serverType: 'active_directory',
        integrationConnectorId: 5,
      })
      expect(result.id).toBe(1)
      expect(result.urls).toHaveLength(2)
      expect(result.urls[0].url).toBe('ldap://server1')
      expect(result.urls[0].guid).toBe('mock-guid')
      expect(result.executionStatus).toBe('success')
      expect(result.status).toBe(false)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })

    it('handles empty urls', () => {
      const result = transformLdapConfigurations({ id: 1 })
      expect(result.urls).toEqual([])
    })
  })

  describe('transformLdapHistory', () => {
    it('transforms ldap history', () => {
      const result = transformLdapHistory({
        id: 1,
        createdTime: 1000,
        totalFetchedUsers: 100,
        totalCreatedUsers: 80,
        totalFailedUsers: 5,
        totalDeletedUsers: 3,
        totalUpdatedUsers: 12,
        totalUnblockedUsers: 2,
      })
      expect(result.id).toBe(1)
      expect(result.totalFetchedUsers).toBe(100)
      expect(result.totalUnblockUsers).toBe(2)
    })
  })

  describe('transformLdapConfigurationsForServer', () => {
    it('transforms for server extracting url strings', () => {
      const result = transformLdapConfigurationsForServer({
        id: 1,
        name: 'LDAP 1',
        urls: [{ url: 'ldap://server1', guid: 'g1' }],
        schedule: { cron: '0 0 * * *' },
        executionStatus: 'success',
        status: false,
        baseList: ['dc=test'],
        userDn: 'cn=admin',
        password: 'pass',
        firstNameField: 'givenName',
        lastNameField: 'sn',
        emailField: 'mail',
        groupBase: 'ou=groups',
        blockUnFoundUser: true,
        attributes: {},
        notificationEmail: 'admin@test.com',
        deleteableOob: true,
        updatebleOob: false,
        serverType: 'active_directory',
        integrationConnectorId: 5,
      })
      expect(result.urls).toEqual(['ldap://server1'])
      expect(result.status).toBe('success')
      expect(result.disabled).toBe(false)
    })
  })

  describe('transformLdapSchedule', () => {
    it('transforms ldap schedule', () => {
      const result = transformLdapSchedule({
        id: 1,
        objectId: 10,
        disabled: false,
        timeIntervalUnit: 'days',
      })
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.disabled).toBe(false)
      expect(result.timeIntervalUnit).toBe('days')
    })

    it('defaults timeIntervalUnit to hours', () => {
      const result = transformLdapSchedule({ id: 1, objectId: 10 })
      expect(result.timeIntervalUnit).toBe('hours')
    })
  })

  describe('transformLdapScheduleForServer', () => {
    it('transforms ldap schedule for server', () => {
      const result = transformLdapScheduleForServer({
        parentId: 10,
        disabled: false,
      })
      expect(result.objectId).toBe(10)
      expect(result.disabled).toBe(false)
      expect(result.flotoSchedule).toEqual({ mockedServer: true })
    })
  })

  describe('transformLdapFailedUsers', () => {
    it('transforms ldap failed users', () => {
      const result = transformLdapFailedUsers({
        id: 1,
        userName: 'user1',
        logonName: 'user1@test.com',
        email: 'user1@test.com',
        errorMessage: 'Failed',
      })
      expect(result.id).toBe(1)
      expect(result.userName).toBe('user1')
      expect(result.errorMessage).toBe('Failed')
    })
  })

  describe('transformLdapConfigurations - additional edge cases', () => {
    it('maps status to executionStatus and disabled to status', () => {
      const result = transformLdapConfigurations({
        id: 1,
        status: 'running',
        disabled: true,
      })
      expect(result.executionStatus).toBe('running')
      expect(result.status).toBe(true)
    })

    it('maps serverType and integrationConnectorId', () => {
      const result = transformLdapConfigurations({
        id: 1,
        serverType: 'open_ldap',
        integrationConnectorId: 7,
      })
      expect(result.serverType).toBe('open_ldap')
      expect(result.integrationConnectorId).toBe(7)
    })

    it('maps canDelete from deleteableOob and canEdit from updatebleOob', () => {
      const result = transformLdapConfigurations({
        id: 1,
        deleteableOob: false,
        updatebleOob: true,
      })
      expect(result.canDelete).toBe(false)
      expect(result.canEdit).toBe(true)
    })
  })

  describe('transformLdapHistory - additional edge cases', () => {
    it('maps totalUnblockedUsers to totalUnblockUsers', () => {
      const result = transformLdapHistory({
        id: 1,
        totalUnblockedUsers: 5,
      })
      expect(result.totalUnblockUsers).toBe(5)
    })

    it('maps all sync counts', () => {
      const result = transformLdapHistory({
        id: 2,
        totalFetchedUsers: 100,
        totalCreatedUsers: 80,
        totalFailedUsers: 5,
        totalDeletedUsers: 3,
        totalUpdatedUsers: 12,
        totalUnblockedUsers: 0,
      })
      expect(result.totalCreatedUsers).toBe(80)
      expect(result.totalDeletedUsers).toBe(3)
      expect(result.totalUpdatedUsers).toBe(12)
      expect(result.totalUnblockUsers).toBe(0)
    })
  })

  describe('transformLdapConfigurationsForServer - additional fields', () => {
    it('maps serverType and integrationConnectorId', () => {
      const result = transformLdapConfigurationsForServer({
        id: 1,
        name: 'LDAP',
        urls: [],
        serverType: 'open_ldap',
        integrationConnectorId: 3,
      })
      expect(result.serverType).toBe('open_ldap')
      expect(result.integrationConnectorId).toBe(3)
    })
  })

  describe('transformLdapSchedule - additional', () => {
    it('includes mockedSchedule from transformFlotoSchedule', () => {
      const result = transformLdapSchedule({ id: 5, objectId: 20 })
      expect(result.mockedSchedule).toBe(true)
    })
  })
})

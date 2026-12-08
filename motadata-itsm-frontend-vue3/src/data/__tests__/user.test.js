import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: vi.fn(() => ({})),
}))

vi.mock('@utils/auth', () => ({
  token: vi.fn(() => ''),
  publicToken: vi.fn(() => ''),
  isLoggedIn: vi.fn(() => false),
}))

vi.mock('moment', () => {
  const fn = {
    toMomentFormatString: vi.fn((v) => `moment_${v}`),
    toJDFString: vi.fn((v) => `jdf_${v}`),
  }
  const mockMoment = () => fn
  mockMoment.fn = fn
  mockMoment.prototype = fn
  return { default: mockMoment }
})

import {
  buildAvatar,
  transformUserNameWithArchiveAndAnonymize,
  transformTechnicianPickerOptions,
  transformFieldMappingItems,
  transformUserForVuex,
  transformSuperAdminForServer,
  transformUserForList,
  transformUser,
  transformUserForServer,
  transformUserSessions,
} from '@data/user'
import constants from '@/constants'

describe('user.js', () => {
  it('pins the system user id contract with the backend', () => {
    expect(constants.SYSTEM_USER_ID).toBe(-93102)
  })

  describe('buildAvatar', () => {
    it('returns undefined when no name and no email', () => {
      expect(buildAvatar({}, false)).toBeUndefined()
    })

    it('returns profilePic URL when profilePic has refFileName', () => {
      const user = {
        name: 'John',
        profilePic: { refFileName: 'pic123.jpg' },
      }
      const result = buildAvatar(user, false)
      expect(result).toBe('/api/public/renderImage/pic123.jpg')
    })

    it('generates avatar URL from name initials (technician)', () => {
      const user = { name: 'John Doe', email: 'john@test.com' }
      const result = buildAvatar(user, false)
      expect(result).toContain('/api/public/avatar/')
      expect(result).toContain('background=3279be')
      expect(result).toContain('name=JD')
    })

    it('uses orange background for requesters', () => {
      const user = { name: 'Jane Smith', email: 'jane@test.com' }
      const result = buildAvatar(user, true)
      expect(result).toContain('background=f58518')
    })

    it('uses email when name is not available', () => {
      const user = { email: 'test@example.com' }
      const result = buildAvatar(user, false)
      expect(result).toContain('name=TE')
    })

    it('uses first 2 chars when only single word name', () => {
      const user = { name: 'A' }
      const result = buildAvatar(user, false)
      expect(result).toContain('name=A')
    })
  })

  describe('transformUserNameWithArchiveAndAnonymize', () => {
    it('returns name with email', () => {
      const result = transformUserNameWithArchiveAndAnonymize({
        name: 'John',
        email: 'john@test.com',
      })
      expect(result.text).toBe('John (john@test.com)')
      expect(result.nameWithArchive).toBe('John')
    })

    it('appends (anonymized) for anonymized users', () => {
      const result = transformUserNameWithArchiveAndAnonymize({
        name: 'Jane',
        anonymizeStatus: 'completed',
      })
      expect(result.text).toContain('(anonymized)')
      expect(result.nameWithArchive).toContain('(anonymized)')
    })

    it('appends (archived) for removed users', () => {
      const result = transformUserNameWithArchiveAndAnonymize({
        name: 'Old User',
        removed: true,
      })
      expect(result.text).toContain('(archived)')
      expect(result.nameWithArchive).toContain('(archived)')
    })

    it('shows name only when no email or logOnName', () => {
      const result = transformUserNameWithArchiveAndAnonymize({
        name: 'Solo',
      })
      expect(result.text).toBe('Solo')
    })

    it('uses userLogOnName when email is absent', () => {
      const result = transformUserNameWithArchiveAndAnonymize({
        name: 'User',
        userLogOnName: 'user_login',
      })
      expect(result.text).toBe('User (user_login)')
    })
  })

  describe('transformFieldMappingItems', () => {
    it('extracts field mapping properties', () => {
      const user = {
        managerName: 'Boss',
        locationId: 1,
        departmentId: 2,
        fieldValueDetails: { custom: 'val' },
        extraField: 'ignored',
      }
      const result = transformFieldMappingItems(user)
      expect(result).toEqual({
        managerName: 'Boss',
        locationId: 1,
        departmentId: 2,
        fieldValueDetails: { custom: 'val' },
      })
    })
  })

  describe('transformUserForVuex', () => {
    it('transforms basic user properties', () => {
      const user = {
        id: 1,
        name: 'John',
        email: 'john@test.com',
        groups: [1],
        loadIndicator: 'medium',
        userType: 'technician',
      }

      const result = transformUserForVuex(user)
      expect(result.id).toBe(1)
      expect(result.name).toBe('John')
      expect(result.email).toBe('john@test.com')
      expect(result.systemUser).toBe(false)
      expect(result.requestLoadIndicator).toBe('medium')
      expect(result.userType).toBe('technician')
    })

    it('identifies system user by id', () => {
      const result = transformUserForVuex({ id: constants.SYSTEM_USER_ID })
      expect(result.systemUser).toBe(true)
    })

    it('does not identify system user by the legacy email', () => {
      const result = transformUserForVuex({ id: 5, email: 'system@flotomate.com' })
      expect(result.systemUser).toBe(false)
    })

    it('does not treat a user without an id as the system user', () => {
      expect(transformUserForVuex({}).systemUser).toBe(false)
    })

    it('defaults load indicators to low', () => {
      const result = transformUserForVuex({})
      expect(result.requestLoadIndicator).toBe('low')
      expect(result.problemLoadIndicator).toBe('low')
      expect(result.changeLoadIndicator).toBe('low')
      expect(result.releaseLoadIndicator).toBe('low')
    })

    it('maps removed to archived', () => {
      const result = transformUserForVuex({ removed: true })
      expect(result.archived).toBe(true)
    })

    it('maps disabled to blocked', () => {
      const result = transformUserForVuex({ disabled: true })
      expect(result.blocked).toBe(true)
    })

    it('maps deleteableOob === false to isTenant', () => {
      const result = transformUserForVuex({ deleteableOob: false })
      expect(result.isTenant).toBe(true)
    })

    it('maps companyIds to companyId', () => {
      const result = transformUserForVuex({ companyIds: [1, 2] })
      expect(result.companyId).toEqual([1, 2])
    })

    // Form rules read requester / logged-in-user Company via the qualification
    // key `user.companyIds`, so the array must survive under that name too.
    it('preserves companyIds under its original name', () => {
      const result = transformUserForVuex({ companyIds: [1, 2] })
      expect(result.companyIds).toEqual([1, 2])
    })

    // No company → resolve to [0] ("none" sentinel) so a "Company In None" form
    // rule matches the user while "Company In [realCompany]" does not.
    it('resolves empty companyIds to the [0] none sentinel', () => {
      expect(transformUserForVuex({ companyIds: [] }).companyIds).toEqual([0])
    })

    it('includes dndSchedule fields when present', () => {
      const result = transformUserForVuex({
        dndSchedule: { startAt: 100, endAt: 200 },
      })
      expect(result.startAt).toBe(100)
      expect(result.endAt).toBe(200)
    })

    it('defaults fieldValueDetails to empty object', () => {
      const result = transformUserForVuex({})
      expect(result.fieldValueDetails).toEqual({})
    })
  })

  describe('transformSuperAdminForServer', () => {
    it('extracts newUserId and archive', () => {
      const result = transformSuperAdminForServer({
        newUserId: 5,
        archive: true,
        extraField: 'ignored',
      })
      expect(result).toEqual({ newUserId: 5, archive: true })
    })
  })

  describe('transformUserForList', () => {
    it('transforms user for list view', () => {
      const user = {
        id: 1,
        name: 'John',
        email: 'john@test.com',
        userType: 'technician',
        removed: false,
        disabled: false,
        deleteableOob: true,
        updatebleOob: true,
        verified: true,
        roles: ['admin'],
        userLogOnName: 'jdoe',
        locked: false,
        fieldValueDetails: { custom: 'val' },
      }

      const result = transformUserForList(user)
      expect(result.id).toBe(1)
      expect(result.name).toBe('John')
      expect(result.archived).toBe(false)
      expect(result.blocked).toBe(false)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(true)
      expect(result.fieldValueDetails).toEqual({ custom: 'val' })
    })

    it('identifies system user by id', () => {
      const result = transformUserForList({ id: constants.SYSTEM_USER_ID })
      expect(result.systemUser).toBe(true)
    })

    it('does not identify system user by the legacy email', () => {
      const result = transformUserForList({ id: 5, email: 'system@flotomate.com' })
      expect(result.systemUser).toBe(false)
    })

    it('maps the held access scopes', () => {
      expect(transformUserForList({ accessScopes: [3, 4] }).accessScopes).toEqual([3, 4])
      expect(transformUserForList({}).accessScopes).toEqual([])
    })

    // One row per technician group, as the user-management list sends it.
    it('keeps the scopes each technician group grants', () => {
      const rows = [{ groupId: 10, scopes: [{ id: 2, name: 'Group Scope' }] }]

      expect(transformUserForList({ groupAccessScopes: rows }).groupAccessScopes).toEqual(rows)
      expect(transformUserForList({}).groupAccessScopes).toEqual([])
    })
  })

  describe('transformUser', () => {
    it('transforms full user detail', () => {
      const user = {
        id: 1,
        name: 'John',
        email: 'john@test.com',
        userType: 'technician',
        password: 'secret',
        timezone: 'UTC',
        signature: 'Best regards',
        groups: [1, 2],
        profilePic: { refFileName: 'pic.jpg' },
      }

      const result = transformUser(user)
      expect(result.id).toBe(1)
      expect(result.password).toBe('secret')
      expect(result.timezone).toBe('UTC')
      expect(result.signature).toBe('Best regards')
      expect(result.profilePic).toEqual({ refFileName: 'pic.jpg' })
      expect(result.groupId).toEqual([1, 2])
    })

    it('identifies system user by id', () => {
      expect(transformUser({ id: constants.SYSTEM_USER_ID }).systemUser).toBe(true)
      expect(transformUser({ id: 5, email: 'system@flotomate.com' }).systemUser).toBe(false)
    })

    it('uses nameWithArchive for name', () => {
      const user = { id: 1, name: 'John', removed: true }
      const result = transformUser(user)
      expect(result.name).toContain('(archived)')
    })

    it('omits password when not present', () => {
      const result = transformUser({ id: 1, name: 'User' })
      expect(result).not.toHaveProperty('password')
    })

    it('handles requester companyIds', () => {
      const user = {
        userType: 'requester',
        companyIds: [10, 20],
      }
      const result = transformUser(user)
      expect(result.companyId).toBe(10) // first element for requester
    })

    it('handles technician companyIds', () => {
      const user = {
        userType: 'technician',
        companyIds: [10, 20],
      }
      const result = transformUser(user)
      expect(result.companyId).toEqual([10, 20])
    })

    // companyIds (raw array) is what the form-rule engine reads for the requester
    // a technician selects (getGlobalUserApi → transformUser). No company collapses
    // to undefined so a "Company In None" condition matches that requester.
    it('preserves companyIds array for a requester with a company', () => {
      expect(transformUser({ userType: 'requester', companyIds: [10, 20] }).companyIds).toEqual([
        10, 20,
      ])
    })

    it('resolves empty companyIds to the [0] none sentinel', () => {
      expect(transformUser({ userType: 'requester', companyIds: [] }).companyIds).toEqual([0])
    })

    it('overrides groups with requesterGroupId for requester type', () => {
      const user = {
        userType: 'requester',
        groups: [1, 2],
        requesterGroupId: [3],
      }
      const result = transformUser(user, 'requester')
      expect(result.groups).toEqual([3])
      expect(result.groupId).toEqual([3])
    })
  })

  describe('transformUserForServer', () => {
    it('transforms basic user for server', () => {
      const user = {
        name: 'John',
        email: 'john@test.com',
        department: 1,
        location: 2,
        groups: [1],
        blocked: true,
      }

      const result = transformUserForServer(user)
      expect(result.name).toBe('John')
      expect(result.email).toBe('john@test.com')
      expect(result.departmentId).toBe(1)
      expect(result.locationId).toBe(2)
      expect(result.groups).toEqual([1])
      expect(result.disabled).toBe(true)
    })

    it('collects numeric keys into fieldValueDetails', () => {
      const result = transformUserForServer({ 123: 'val', name: 'User' })
      expect(result.fieldValueDetails).toEqual({ 123: 'val' })
    })

    it('handles groupId override', () => {
      const result = transformUserForServer({ groupId: [5, 6] })
      expect(result.groups).toEqual([5, 6])
    })

    it('sends accessScopes only when present', () => {
      expect(transformUserForServer({ accessScopes: [3, 4] }).accessScopes).toEqual([3, 4])
      expect(transformUserForServer({ accessScopes: null }).accessScopes).toEqual([])
      expect('accessScopes' in transformUserForServer({ name: 'User' })).toBe(false)
    })

    it('defaults locationId to 0 when explicitly set', () => {
      const result = transformUserForServer({ locationId: null })
      expect(result.locationId).toBe(0)
    })

    it('defaults departmentId to 0 when explicitly set', () => {
      const result = transformUserForServer({ departmentId: null })
      expect(result.departmentId).toBe(0)
    })

    it('wraps dndSchedule when enableDndSchedule is true', () => {
      const result = transformUserForServer({
        enableDndSchedule: true,
        startAt: 100,
        endAt: 200,
      })
      expect(result.dndSchedule).toEqual({
        type: 'FlotoTimeSpanScheduleRest',
        startAt: 100,
        endAt: 200,
      })
    })

    it('wraps requester companyId into array', () => {
      const result = transformUserForServer({
        companyId: 5,
        userType: 'requester',
      })
      expect(result.companyIds).toEqual([5])
    })

    it('passes technician companyId as-is', () => {
      const result = transformUserForServer({
        companyId: [1, 2],
        userType: 'technician',
      })
      expect(result.companyIds).toEqual([1, 2])
    })

    it('sets signature to null when empty', () => {
      const result = transformUserForServer({ signature: '' })
      expect(result.signature).toBeNull()
    })
  })

  describe('transformUserSessions', () => {
    it('transforms user session data', () => {
      const session = {
        id: 1,
        email: 'john@test.com',
        name: 'John',
        logonName: 'jdoe',
        userId: 42,
        extraField: 'ignored',
      }

      const result = transformUserSessions(session)
      expect(result).toEqual({
        id: 1,
        email: 'john@test.com',
        name: 'John',
        logonName: 'jdoe',
        userId: 42,
      })
    })
  })

  describe('transformTechnicianPickerOptions', () => {
    it('transforms technician picker options', () => {
      const result = transformTechnicianPickerOptions({
        id: 1,
        name: 'John',
        email: 'john@test.com',
        userLogOnName: 'jdoe',
        loadIndicator: 'medium',
        problemLoadIndicator: 'high',
        changeLoadIndicator: 'low',
        releaseLoadIndicator: 'low',
        groups: [1],
        isTenant: false,
        archived: false,
        blocked: false,
        allowToLogin: true,
        isSuperAdmin: false,
        superAdminRole: null,
        availabilityStatusId: 1,
        thresholdViolated: false,
        fieldValueDetails: { custom: 'val' },
      })
      expect(result.key).toBe(1)
      expect(result.requestLoadIndicator).toBe('medium')
      expect(result.problemLoadIndicator).toBe('high')
      expect(result.custom).toBe('val')
    })

    it('defaults loadIndicators to low', () => {
      const result = transformTechnicianPickerOptions({
        id: 1,
        name: 'User',
      })
      expect(result.requestLoadIndicator).toBe('low')
      expect(result.problemLoadIndicator).toBe('low')
      expect(result.changeLoadIndicator).toBe('low')
      expect(result.releaseLoadIndicator).toBe('low')
    })
  })

  describe('transformUserForVuex - date formatting', () => {
    it('transforms date formats when present', () => {
      const result = transformUserForVuex({
        id: 1,
        name: 'John',
        dateTimeFormat: 'yyyy-MM-dd HH:mm',
        dateFormat: 'yyyy-MM-dd',
        timeFormat: 'HH:mm',
      })
      // date formats are present (transformed by Moment().toMomentFormatString)
      expect(result.dateTimeFormat).toBeDefined()
      expect(result.dateFormat).toBeDefined()
      expect(result.timeFormat).toBeDefined()
    })

    it('omits date formats when not present', () => {
      const result = transformUserForVuex({ id: 1, name: 'John' })
      expect(result.dateTimeFormat).toBeUndefined()
      expect(result.dateFormat).toBeUndefined()
      expect(result.timeFormat).toBeUndefined()
    })
  })

  describe('transformUserForVuex - requester type override', () => {
    it('overrides groups with requesterGroupId for requester', () => {
      const result = transformUserForVuex({
        id: 1,
        name: 'Jane',
        userType: 'requester',
        groups: [1, 2],
        requesterGroupId: [3],
      })
      expect(result.groups).toEqual([3])
      expect(result.groupId).toEqual([3])
    })
  })

  describe('transformUserForServer - date formatting', () => {
    it('converts date formats for server when present', () => {
      const result = transformUserForServer({
        name: 'User',
        dateTimeFormat: 'DD/MM/YYYY HH:mm',
        dateFormat: 'DD/MM/YYYY',
        timeFormat: 'HH:mm',
      })
      // date formats are present (transformed by Moment().toJDFString)
      expect(result.dateTimeFormat).toBeDefined()
      expect(result.dateFormat).toBeDefined()
      expect(result.timeFormat).toBeDefined()
    })
  })

  describe('transformUserForServer - multiple numeric keys', () => {
    it('collects multiple numeric keys into fieldValueDetails', () => {
      const result = transformUserForServer({
        100: 'val1',
        200: 'val2',
        name: 'User',
      })
      expect(result.fieldValueDetails).toEqual({ 100: 'val1', 200: 'val2' })
    })
  })

  describe('transformUser - edge cases', () => {
    it('handles empty companyIds for requester', () => {
      const result = transformUser({
        userType: 'requester',
        companyIds: [],
      })
      expect(result.companyId).toBeUndefined()
    })

    it('handles delegation properties', () => {
      const result = transformUser({
        delegatorApproval: true,
        locked: true,
        tenantAdmin: true,
      })
      expect(result.delegatorApproval).toBe(true)
      expect(result.locked).toBe(true)
      expect(result.tenantAdmin).toBe(true)
    })
  })

  describe('transformUserForList - date formatting', () => {
    it('transforms date formats in list when present', () => {
      const result = transformUserForList({
        id: 1,
        name: 'User',
        dateTimeFormat: 'yyyy-MM-dd HH:mm',
        dateFormat: 'yyyy-MM-dd',
        timeFormat: 'HH:mm',
      })
      expect(result.dateTimeFormat).toBeDefined()
    })

    it('omits date formats when not present', () => {
      const result = transformUserForList({ id: 1, name: 'User' })
      expect(result.dateTimeFormat).toBeUndefined()
    })
  })

  describe('buildAvatar - additional branches', () => {
    it('returns undefined when name is empty string and no email', () => {
      expect(buildAvatar({ name: '' }, false)).toBeUndefined()
    })

    it('generates avatar from email when no name', () => {
      // email 'ab@test.com' uppercased → 'AB@TEST.COM', word boundary matches: A, T, C → name=AT
      const result = buildAvatar({ email: 'ab@test.com' }, false)
      expect(result).toContain('/api/public/avatar/')
      expect(result).toContain('name=AT')
    })

    it('uses first 2 chars of single-word name', () => {
      const result = buildAvatar({ name: 'Alice' }, false)
      expect(result).toContain('name=AL')
    })
  })

  describe('transformUserForServer - additional branches', () => {
    it('does not add groups when groupId is absent', () => {
      const result = transformUserForServer({ name: 'User' })
      expect(result.groups).toBeUndefined()
    })

    it('does not override locationId when locationId key is absent', () => {
      const result = transformUserForServer({ name: 'User' })
      expect(result.locationId).toBeUndefined()
    })

    it('does not override departmentId when departmentId key is absent', () => {
      const result = transformUserForServer({ name: 'User' })
      expect(result.departmentId).toBeUndefined()
    })

    it('does not wrap dndSchedule when enableDndSchedule is false', () => {
      const result = transformUserForServer({ enableDndSchedule: false, startAt: 100, endAt: 200 })
      expect(result.dndSchedule).toBeUndefined()
    })

    it('wraps empty requester companyId into empty array', () => {
      const result = transformUserForServer({ companyId: null, userType: 'requester' })
      expect(result.companyIds).toEqual([])
    })

    it('sets groupId to empty array when null', () => {
      const result = transformUserForServer({ groupId: null })
      expect(result.groups).toEqual([])
    })

    it('sets signature when truthy', () => {
      const result = transformUserForServer({ signature: 'My Signature' })
      expect(result.signature).toBe('My Signature')
    })
  })

  describe('transformUserForVuex - additional branches', () => {
    it('omits dndSchedule fields when dndSchedule is absent', () => {
      const result = transformUserForVuex({ id: 1, name: 'User' })
      expect(result.startAt).toBeUndefined()
      expect(result.endAt).toBeUndefined()
    })

    it('isTenant is false when deleteableOob is not false', () => {
      const result = transformUserForVuex({ deleteableOob: true })
      expect(result.isTenant).toBe(false)
    })

    it('isTenant is false when deleteableOob is undefined', () => {
      const result = transformUserForVuex({})
      expect(result.isTenant).toBe(false)
    })

    it('spreads fieldValueDetails into top-level', () => {
      const result = transformUserForVuex({ fieldValueDetails: { custom1: 'val1' } })
      expect(result.custom1).toBe('val1')
    })
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@constants', () => ({
  default: { REQUEST: 'request', CHANGE: 'change' },
}))

const getRequestersApi = vi.fn()
vi.mock('@modules/users/users-api', () => ({
  getRequestersApi: (...args) => getRequestersApi(...args),
}))

const isLoggedIn = vi.fn(() => true)
vi.mock('@utils/auth', () => ({
  isLoggedIn: (...args) => isLoggedIn(...args),
}))

import {
  resolveRequesterSetValue,
  applyRequesterSetValueOverride,
} from '../resolve-requester-set-value'

describe('resolveRequesterSetValue (Bug 41973)', () => {
  beforeEach(() => {
    getRequestersApi.mockReset()
    isLoggedIn.mockReset()
    isLoggedIn.mockReturnValue(true)
  })

  it('resolves a requester id (number) to { requester: name, requesterId: id } via API', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 10024, name: 'john.doe' }] })
    const result = await resolveRequesterSetValue(
      'request',
      { requester: { setValue: 10024, isDirty: true } },
      {}
    )
    expect(result).toEqual({ requester: 'john.doe', requesterId: 10024 })
    expect(getRequestersApi).toHaveBeenCalledWith(false, { ids: [10024] })
  })

  it('resolves a numeric-string requester id to name+id (would previously coerce to 0)', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 10024, name: 'john.doe' }] })
    const result = await resolveRequesterSetValue(
      'request',
      { requester: { setValue: '10024', isDirty: true } },
      {}
    )
    expect(result).toEqual({ requester: 'john.doe', requesterId: 10024 })
  })

  it('uses the fast path (no API) when the target id matches the loaded requesterDetails', async () => {
    const result = await resolveRequesterSetValue(
      'request',
      { requester: { setValue: 77, isDirty: true } },
      { id: 77, name: 'self.user' }
    )
    expect(result).toEqual({ requester: 'self.user', requesterId: 77 })
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('skips the lookup for a guest (not logged in)', async () => {
    isLoggedIn.mockReturnValue(false)
    const result = await resolveRequesterSetValue('request', { requester: { setValue: 5 } }, {})
    expect(result).toBeNull()
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('returns null for non-REQUEST modules (change/problem/release use id-valued requesterId)', async () => {
    const result = await resolveRequesterSetValue('change', { requester: { setValue: 10024 } }, {})
    expect(result).toBeNull()
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('returns null when there is no requester Set Value in the rules state', async () => {
    const result = await resolveRequesterSetValue('request', { statusId: { setValue: 3 } }, {})
    expect(result).toBeNull()
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('returns null for a non-id (non-numeric) requester value so it passes through unchanged', async () => {
    const result = await resolveRequesterSetValue(
      'request',
      { requester: { setValue: 'already.a.name' } },
      {}
    )
    expect(result).toBeNull()
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('returns null (never throws) when the requester lookup fails — caller keeps prior behaviour', async () => {
    getRequestersApi.mockRejectedValue(new Error('403'))
    const result = await resolveRequesterSetValue('request', { requester: { setValue: 10024 } }, {})
    expect(result).toBeNull()
  })

  it('returns null when the requester id cannot be found', async () => {
    getRequestersApi.mockResolvedValue({ items: [] })
    const result = await resolveRequesterSetValue('request', { requester: { setValue: 999 } }, {})
    expect(result).toBeNull()
  })
})

describe('applyRequesterSetValueOverride (Bug 41973)', () => {
  beforeEach(() => {
    getRequestersApi.mockReset()
    isLoggedIn.mockReset()
    isLoggedIn.mockReturnValue(true)
  })

  it('merges the resolved name + requesterId into overridedFieldValue', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 10024, name: 'john.doe' }] })
    const overridedFieldValue = { requester: 0 }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { requester: { setValue: 10024, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ requester: 'john.doe', requesterId: 10024 })
  })

  it('drops the bug-shaped requester value when the lookup fails (residue delete)', async () => {
    getRequestersApi.mockRejectedValue(new Error('403'))
    const overridedFieldValue = { requester: 0, statusId: 3 }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { requester: { setValue: 10024, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ statusId: 3 })
    expect('requester' in overridedFieldValue).toBe(false)
  })

  it('drops the requester change for a portal requester without on-behalf permission (no lookup)', async () => {
    const overridedFieldValue = { requester: 0 }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { requester: { setValue: 10024, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: true,
      allowRequesterOnBehalf: false,
    })
    expect('requester' in overridedFieldValue).toBe(false)
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('applies the requester change for a portal requester with on-behalf permission', async () => {
    getRequestersApi.mockResolvedValue({ items: [{ id: 10024, name: 'behalf.target' }] })
    const overridedFieldValue = { requester: 0 }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { requester: { setValue: 10024, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: true,
      allowRequesterOnBehalf: true,
    })
    expect(overridedFieldValue).toEqual({ requester: 'behalf.target', requesterId: 10024 })
  })

  it('drops the rule requester for a guest even with on-behalf permission (no lookup)', async () => {
    isLoggedIn.mockReturnValue(false)
    const overridedFieldValue = { requester: 10024, subject: 'Help' }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { requester: { setValue: 10024, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: true,
      allowRequesterOnBehalf: true,
    })
    expect(overridedFieldValue).toEqual({ subject: 'Help' })
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('drops the rule requester id for a guest service request so the typed email is kept (Bug 50410)', async () => {
    isLoggedIn.mockReturnValue(false)
    const formDataValue = { requester: 'aa@b.com', 338: '12' }
    const overridedFieldValue = { requester: 18 }
    await applyRequesterSetValueOverride({
      moduleName: 'service_catalog',
      fieldRulesState: { requester: { setValue: 18, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: true,
      allowRequesterOnBehalf: false,
    })
    expect('requester' in overridedFieldValue).toBe(false)
    expect({ ...formDataValue, ...overridedFieldValue }.requester).toBe('aa@b.com')
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('drops a numeric-string rule requester id for a guest in any module', async () => {
    isLoggedIn.mockReturnValue(false)
    const overridedFieldValue = { requester: 0 }
    await applyRequesterSetValueOverride({
      moduleName: 'service_catalog',
      fieldRulesState: { requester: { setValue: '18', isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect('requester' in overridedFieldValue).toBe(false)
  })

  it('keeps a non-id rule requester value for a guest', async () => {
    isLoggedIn.mockReturnValue(false)
    const overridedFieldValue = { requester: 'rule@b.com' }
    await applyRequesterSetValueOverride({
      moduleName: 'service_catalog',
      fieldRulesState: { requester: { setValue: 'rule@b.com', isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ requester: 'rule@b.com' })
  })

  it('keeps the rule requester id for a logged-in service catalog submit (unchanged behaviour)', async () => {
    const overridedFieldValue = { requester: 18 }
    await applyRequesterSetValueOverride({
      moduleName: 'service_catalog',
      fieldRulesState: { requester: { setValue: 18, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ requester: 18 })
  })

  it('keeps the loop-computed requester for a non-REQUEST module (no lookup, no delete)', async () => {
    const overridedFieldValue = { requester: 'change.name', requesterId: 42 }
    await applyRequesterSetValueOverride({
      moduleName: 'change',
      fieldRulesState: { requester: { setValue: 10024, isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ requester: 'change.name', requesterId: 42 })
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('keeps an already-name requester value in REQUEST (non-id → resolver declines, no delete)', async () => {
    const overridedFieldValue = { requester: 'already.a.name' }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { requester: { setValue: 'already.a.name', isDirty: true } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ requester: 'already.a.name' })
    expect(getRequestersApi).not.toHaveBeenCalled()
  })

  it('does nothing when there is no requester Set Value', async () => {
    const overridedFieldValue = { statusId: 3 }
    await applyRequesterSetValueOverride({
      moduleName: 'request',
      fieldRulesState: { statusId: { setValue: 3 } },
      requesterDetails: {},
      overridedFieldValue,
      isPortalLogin: false,
      allowRequesterOnBehalf: false,
    })
    expect(overridedFieldValue).toEqual({ statusId: 3 })
    expect(getRequestersApi).not.toHaveBeenCalled()
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

let nextId = 0
vi.mock('@utils/id', () => ({ generateId: () => `guid-${++nextId}` }))

import {
  transformScimProvisioning,
  transformScimProvisioningForServer,
  transformScimSupportData,
} from '../scim-provisioning'

beforeEach(() => {
  nextId = 0
})

describe('transformScimProvisioning — server to client', () => {
  const SERVER = {
    id: 3,
    name: 'Okta',
    enabled: true,
    canManageUser: true,
    canCreateUser: true,
    canUpdateUser: false,
    canDeleteUser: false,
    canManageUserGroup: true,
    canCreateUserGroup: false,
    canUpdateUserGroup: true,
    canDeleteUserGroup: false,
  }

  it('nests the flat user permission flags', () => {
    expect(transformScimProvisioning(SERVER).user).toEqual({
      canManage: true,
      canCreate: true,
      canUpdate: false,
      canDelete: false,
    })
  })

  it('nests the flat group permission flags', () => {
    expect(transformScimProvisioning(SERVER).group).toEqual({
      canManage: true,
      canCreate: false,
      canUpdate: true,
      canDelete: false,
    })
  })

  it('keeps every other server field', () => {
    expect(transformScimProvisioning(SERVER)).toMatchObject({ id: 3, name: 'Okta', enabled: true })
  })

  it('gives each attribute a guid so the editor can track rows', () => {
    const out = transformScimProvisioning({
      ...SERVER,
      userAttributes: [{ key: 'email' }, { key: 'name' }],
      groupAttributes: [{ key: 'displayName' }],
    })
    // groupAttributes is mapped first in the transform, so it claims guid-1
    expect(out.groupAttributes[0].guid).toBe('guid-1')
    expect(out.userAttributes.map((a) => a.guid)).toEqual(['guid-2', 'guid-3'])
  })

  it('preserves the attribute fields alongside the new guid', () => {
    const out = transformScimProvisioning({
      ...SERVER,
      userAttributes: [{ key: 'email', value: 'mail', canEdit: true }],
    })
    expect(out.userAttributes[0]).toMatchObject({ key: 'email', value: 'mail', canEdit: true })
  })

  it('defaults both attribute lists to empty', () => {
    const out = transformScimProvisioning(SERVER)
    expect(out.userAttributes).toEqual([])
    expect(out.groupAttributes).toEqual([])
  })

  it('leaves undefined permission flags undefined rather than defaulting them', () => {
    const out = transformScimProvisioning({ name: 'Bare' })
    expect(out.user.canManage).toBeUndefined()
    expect(out.group.canDelete).toBeUndefined()
  })
})

describe('transformScimProvisioningForServer — client to server', () => {
  const CLIENT = {
    name: 'Okta',
    description: 'SCIM feed',
    enabled: true,
    user: { canManage: true, canCreate: true, canUpdate: false, canDelete: false },
    group: { canManage: false, canCreate: true, canUpdate: false, canDelete: true },
  }

  it('flattens the nested user permissions', () => {
    expect(transformScimProvisioningForServer(CLIENT)).toMatchObject({
      canManageUser: true,
      canCreateUser: true,
      canUpdateUser: false,
      canDeleteUser: false,
    })
  })

  it('flattens the nested group permissions', () => {
    expect(transformScimProvisioningForServer(CLIENT)).toMatchObject({
      canManageUserGroup: false,
      canCreateUserGroup: true,
      canUpdateUserGroup: false,
      canDeleteUserGroup: true,
    })
  })

  it('sends name, description and enabled', () => {
    expect(transformScimProvisioningForServer(CLIENT)).toMatchObject({
      name: 'Okta',
      description: 'SCIM feed',
      enabled: true,
    })
  })

  it('strips the local guid from each attribute', () => {
    const out = transformScimProvisioningForServer({
      ...CLIENT,
      userAttributes: [{ guid: 'guid-1', key: 'email', value: 'mail', canEdit: true }],
    })
    expect(out.userAttributes[0]).toEqual({ key: 'email', value: 'mail', canEdit: true })
    expect(out.userAttributes[0].guid).toBeUndefined()
  })

  it('strips the guid from group attributes too', () => {
    const out = transformScimProvisioningForServer({
      ...CLIENT,
      groupAttributes: [{ guid: 'guid-2', key: 'displayName', value: 'name', canEdit: false }],
    })
    expect(out.groupAttributes[0]).toEqual({ key: 'displayName', value: 'name', canEdit: false })
  })

  it('defaults both attribute lists to empty', () => {
    const out = transformScimProvisioningForServer(CLIENT)
    expect(out.userAttributes).toEqual([])
    expect(out.groupAttributes).toEqual([])
  })

  it('sends nothing but the known keys, so client-only fields never leak', () => {
    const out = transformScimProvisioningForServer({ ...CLIENT, id: 3, _dirty: true })
    expect(out.id).toBeUndefined()
    expect(out._dirty).toBeUndefined()
  })

  it('tolerates a payload with no permission objects', () => {
    const out = transformScimProvisioningForServer({ name: 'Bare' })
    expect(out.canManageUser).toBeUndefined()
    expect(out.canDeleteUserGroup).toBeUndefined()
  })
})

describe('scim provisioning round trip', () => {
  it('survives server to client and back', () => {
    const server = {
      name: 'Okta',
      description: 'SCIM feed',
      enabled: true,
      canManageUser: true,
      canCreateUser: false,
      canUpdateUser: true,
      canDeleteUser: false,
      canManageUserGroup: false,
      canCreateUserGroup: true,
      canUpdateUserGroup: false,
      canDeleteUserGroup: true,
      userAttributes: [{ key: 'email', value: 'mail', canEdit: true }],
      groupAttributes: [{ key: 'displayName', value: 'name', canEdit: false }],
    }
    const back = transformScimProvisioningForServer(transformScimProvisioning(server))
    expect(back).toEqual({
      name: server.name,
      description: server.description,
      enabled: server.enabled,
      canManageUser: true,
      canCreateUser: false,
      canUpdateUser: true,
      canDeleteUser: false,
      canManageUserGroup: false,
      canCreateUserGroup: true,
      canUpdateUserGroup: false,
      canDeleteUserGroup: true,
      userAttributes: [{ key: 'email', value: 'mail', canEdit: true }],
      groupAttributes: [{ key: 'displayName', value: 'name', canEdit: false }],
    })
  })
})

describe('transformScimSupportData', () => {
  const SUPPORT = {
    userAttributes: { required: ['email'], supportedData: [{ key: 'email' }, { key: 'name' }] },
    groupAttributes: { required: [], supportedData: [{ key: 'displayName' }] },
  }

  it('gives each supported entry a guid', () => {
    const out = transformScimSupportData(SUPPORT)
    expect(out.userAttributes.supportedData.map((d) => d.guid)).toEqual(['guid-1', 'guid-2'])
    expect(out.groupAttributes.supportedData[0].guid).toBe('guid-3')
  })

  it('keeps the entry fields alongside the guid', () => {
    const out = transformScimSupportData(SUPPORT)
    expect(out.userAttributes.supportedData[0]).toMatchObject({ key: 'email' })
  })

  it('keeps sibling metadata on each attribute block', () => {
    const out = transformScimSupportData(SUPPORT)
    expect(out.userAttributes.required).toEqual(['email'])
    expect(out.groupAttributes.required).toEqual([])
  })

  it('defaults a missing supportedData list to empty', () => {
    const out = transformScimSupportData({ userAttributes: {}, groupAttributes: {} })
    expect(out.userAttributes.supportedData).toEqual([])
    expect(out.groupAttributes.supportedData).toEqual([])
  })

  it('returns only the two attribute blocks', () => {
    expect(Object.keys(transformScimSupportData(SUPPORT))).toEqual([
      'userAttributes',
      'groupAttributes',
    ])
  })
})

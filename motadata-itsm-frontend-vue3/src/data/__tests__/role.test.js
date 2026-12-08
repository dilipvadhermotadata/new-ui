import { describe, it, expect } from 'vitest'
import {
  transformAvailablePermissions,
  transformRoleForList,
  transformRole,
  transformRoleForServer,
} from '@data/role'

describe('role.js', () => {
  describe('transformAvailablePermissions', () => {
    it('transforms permissions object with recursive structure', () => {
      const permissions = {
        admin: [
          {
            node: { name: 'User Management', permission: 'user.manage' },
            childPermissions: [
              {
                node: { name: 'Create User', permission: 'user.create' },
                childPermissions: [],
              },
            ],
          },
        ],
      }

      const result = transformAvailablePermissions(permissions)

      expect(result.admin).toHaveLength(1)
      expect(result.admin[0]).toMatchObject({
        name: 'User Management',
        permissionKey: 'user.manage',
        expanded: true,
      })
      expect(result.admin[0].children).toHaveLength(1)
      expect(result.admin[0].children[0]).toMatchObject({
        name: 'Create User',
        permissionKey: 'user.create',
        expanded: true,
      })
    })

    it('handles empty permissions object', () => {
      expect(transformAvailablePermissions({})).toEqual({})
    })

    it('handles multiple modules', () => {
      const permissions = {
        admin: [
          {
            node: { name: 'Admin', permission: 'admin' },
            childPermissions: [],
          },
        ],
        ticket: [
          {
            node: { name: 'Ticket', permission: 'ticket' },
            childPermissions: [],
          },
        ],
      }

      const result = transformAvailablePermissions(permissions)
      expect(Object.keys(result)).toEqual(['admin', 'ticket'])
    })
  })

  describe('transformRoleForList', () => {
    // `permissions` is load-bearing: the Duplicate action prefills the Create
    // form from the list row, so dropping it here silently empties every clone.
    it('transforms role for list view', () => {
      const role = {
        id: 1,
        name: 'Admin',
        users: [1, 2],
        description: 'Administrator role',
        roleType: 'technician',
        permissions: ['can_manage_endpoints'],
        updatebleOob: true,
        deleteableOob: false,
        isDefault: true,
        userCount: 5,
      }

      const result = transformRoleForList(role)

      expect(result).toEqual({
        id: 1,
        name: 'Admin',
        users: [1, 2],
        description: 'Administrator role',
        roleType: 'technician',
        permissions: ['can_manage_endpoints'],
        canEdit: true,
        canDelete: false,
        isDefault: true,
        userCount: 5,
      })
    })
  })

  describe('transformRole', () => {
    it('transforms full role data', () => {
      const role = {
        id: 1,
        name: 'Admin',
        description: 'Administrator',
        roleType: 'technician',
        users: [1],
        permissions: { admin: true },
        updatebleOob: true,
        isDefault: false,
        moduleName: 'request',
      }

      const result = transformRole(role)

      expect(result).toEqual({
        id: 1,
        name: 'Admin',
        description: 'Administrator',
        roleType: 'technician',
        users: [1],
        permissions: { admin: true },
        canEdit: true,
        isDefault: false,
        moduleName: 'request',
      })
    })
  })

  describe('transformRoleForServer', () => {
    it('transforms role for server submission', () => {
      const role = {
        name: 'Editor',
        description: 'Can edit',
        users: [1, 2],
        permissions: { edit: true },
        isDefault: false,
        moduleName: 'request',
      }

      const result = transformRoleForServer(role)

      expect(result).toEqual({
        name: 'Editor',
        description: 'Can edit',
        users: [1, 2],
        permissions: { edit: true },
        isDefault: false,
        model: 'request',
      })
    })

    it('maps moduleName to model', () => {
      const result = transformRoleForServer({ moduleName: 'ticket' })
      expect(result.model).toBe('ticket')
      expect(result).not.toHaveProperty('moduleName')
    })
  })

  describe('transformRole - additional coverage', () => {
    it('does not include canDelete', () => {
      const result = transformRole({ deleteableOob: true, updatebleOob: true })
      expect(result).not.toHaveProperty('canDelete')
    })

    it('maps permissions and users', () => {
      const result = transformRole({
        users: [5, 6],
        permissions: { ticket: true },
        updatebleOob: true,
      })
      expect(result.users).toEqual([5, 6])
      expect(result.permissions).toEqual({ ticket: true })
    })
  })

  describe('transformRoleForList - additional coverage', () => {
    it('maps userCount', () => {
      const result = transformRoleForList({ userCount: 42 })
      expect(result.userCount).toBe(42)
    })

    it('maps roleType', () => {
      const result = transformRoleForList({ roleType: 'requester' })
      expect(result.roleType).toBe('requester')
    })
  })
})

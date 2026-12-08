import { describe, it, expect } from 'vitest'
import { transformRemoteOffice, transformRemoteOfficeForServer } from '@data/remote-office'

describe('remote-office.js', () => {
  describe('transformRemoteOffice', () => {
    it('maps all fields correctly', () => {
      expect(transformRemoteOffice({
        id: 1,
        name: 'Branch A',
        description: 'Branch office',
        port: 8080,
        computerIds: [10, 20],
        updatebleOob: true,
        deleteableOob: false,
        proxyConfigId: 5,
        fileServerId: 6,
      })).toEqual({
        id: 1,
        name: 'Branch A',
        description: 'Branch office',
        port: 8080,
        computerIds: [10, 20],
        updatebleOob: true,
        deleteableOob: false,
        proxyConfigId: 5,
        fileServerId: 6,
      })
    })
  })

  describe('transformRemoteOfficeForServer', () => {
    it('defaults fileServerId to 0 when falsy', () => {
      const result = transformRemoteOfficeForServer({ name: 'Branch', fileServerId: null })
      expect(result.fileServerId).toBe(0)
    })

    it('preserves fileServerId when truthy', () => {
      const result = transformRemoteOfficeForServer({ name: 'Branch', fileServerId: 6 })
      expect(result.fileServerId).toBe(6)
    })

    it('defaults fileServerId to 0 when undefined', () => {
      const result = transformRemoteOfficeForServer({ name: 'Branch' })
      expect(result.fileServerId).toBe(0)
    })

    it('does not include id in server payload', () => {
      const result = transformRemoteOfficeForServer({ id: 99, name: 'Branch' })
      expect(result).not.toHaveProperty('id')
    })

    it('maps all other fields to server', () => {
      const result = transformRemoteOfficeForServer({
        name: 'Branch B',
        description: 'Branch B desc',
        port: 9090,
        computerIds: [1, 2],
        updatebleOob: true,
        deleteableOob: false,
        proxyConfigId: 3,
        fileServerId: 4,
      })
      expect(result.name).toBe('Branch B')
      expect(result.port).toBe(9090)
      expect(result.computerIds).toEqual([1, 2])
      expect(result.proxyConfigId).toBe(3)
    })
  })

  describe('transformRemoteOffice - edge cases', () => {
    it('maps id field correctly', () => {
      const result = transformRemoteOffice({ id: 99, name: 'A' })
      expect(result.id).toBe(99)
    })
  })
})

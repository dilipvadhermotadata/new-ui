import { describe, it, expect } from 'vitest'
import {
  transformPluginRegister,
  transformPluginRegisterForServer,
  transformAvailablePlugins,
} from '../plugin-server'

describe('plugin-server', () => {
  describe('transformPluginRegister', () => {
    it('transforms all fields from server format', () => {
      const input = {
        id: 1,
        name: 'Email Plugin',
        pluginIdentifier: 'email-plugin-v1',
        pluginType: 'notification',
        description: 'Sends email notifications',
        configuration: [{ key: 'smtp', value: 'mail.test.com' }],
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformPluginRegister(input)
      expect(result).toEqual({
        id: 1,
        name: 'Email Plugin',
        identifier: 'email-plugin-v1',
        type: 'notification',
        description: 'Sends email notifications',
        configuration: [{ key: 'smtp', value: 'mail.test.com' }],
        canDelete: true,
        canEdit: false,
      })
    })

    it('maps pluginIdentifier to identifier and pluginType to type', () => {
      const input = {
        pluginIdentifier: 'test-id',
        pluginType: 'custom',
        deleteableOob: false,
        updatebleOob: false,
      }
      const result = transformPluginRegister(input)
      expect(result.identifier).toBe('test-id')
      expect(result.type).toBe('custom')
    })
  })

  describe('transformPluginRegisterForServer', () => {
    it('transforms with configuration present', () => {
      const input = {
        name: 'Email Plugin',
        identifier: 'email-plugin-v1',
        type: 'notification',
        description: 'Sends email notifications',
        configuration: [{ key: 'smtp', value: 'mail.test.com' }],
      }
      const result = transformPluginRegisterForServer(input)
      expect(result).toEqual({
        name: 'Email Plugin',
        pluginIdentifier: 'email-plugin-v1',
        pluginType: 'notification',
        description: 'Sends email notifications',
        configuration: [{ key: 'smtp', value: 'mail.test.com' }],
      })
    })

    it('excludes configuration when empty array', () => {
      const input = {
        name: 'Plugin',
        identifier: 'p1',
        type: 'custom',
        description: 'test',
        configuration: [],
      }
      const result = transformPluginRegisterForServer(input)
      expect(result).not.toHaveProperty('configuration')
    })

    it('excludes configuration when not present in input', () => {
      const input = {
        name: 'Plugin',
        identifier: 'p1',
        type: 'custom',
        description: 'test',
      }
      const result = transformPluginRegisterForServer(input)
      expect(result).not.toHaveProperty('configuration')
    })

    it('does not include id or canDelete/canEdit', () => {
      const input = {
        id: 1,
        name: 'Plugin',
        identifier: 'p1',
        type: 'custom',
        configuration: [{ key: 'k' }],
      }
      const result = transformPluginRegisterForServer(input)
      expect(result).not.toHaveProperty('id')
      expect(result).not.toHaveProperty('canDelete')
      expect(result).not.toHaveProperty('canEdit')
    })
  })

  describe('transformAvailablePlugins', () => {
    it('transforms plugin with text and key fields', () => {
      const input = {
        name: 'Email Plugin',
        identifier: 'email-plugin-v1',
        description: 'Sends email notifications',
      }
      const result = transformAvailablePlugins(input)
      expect(result).toEqual({
        name: 'Email Plugin',
        identifier: 'email-plugin-v1',
        text: 'Email Plugin - email-plugin-v1',
        key: 'email-plugin-v1',
        description: 'Sends email notifications',
      })
    })

    it('creates text from name and identifier', () => {
      const input = { name: 'A', identifier: 'B', description: '' }
      const result = transformAvailablePlugins(input)
      expect(result.text).toBe('A - B')
      expect(result.key).toBe('B')
    })
  })
})

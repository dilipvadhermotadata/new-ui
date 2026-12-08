import { describe, it, expect } from 'vitest'
import {
  OS_PLATFORM_TABS,
  defaultPlatformActionMap,
  fileExtensionsForOs,
  hasAnyPlatformAction,
  mapToPlatformActions,
  normalizePlatformKey,
  platformActionsToMap,
  scriptTypeForExtension,
  scriptTypeOptionsForOs,
} from '../os-uninstall-config'

describe('os-uninstall-config', () => {
  it('exposes windows, unix and mac tabs with Windows first', () => {
    expect(OS_PLATFORM_TABS.map((t) => t.key)).toEqual(['windows', 'unix', 'mac'])
  })

  it('scriptTypeForExtension only accepts supported extensions', () => {
    expect(scriptTypeForExtension('windows', 'ps1')).toBe('ps1')
    expect(scriptTypeForExtension('windows', 'sh')).toBeNull()
    expect(scriptTypeForExtension('unix', 'sh')).toBe('sh')
  })

  it('scriptTypeOptionsForOs returns OS-appropriate options', () => {
    expect(scriptTypeOptionsForOs('windows', (k) => k).map((o) => o.value)).toEqual([
      'ps1',
      'bat',
      'vbs',
      'reg',
    ])
    expect(scriptTypeOptionsForOs('unix', (k) => k).map((o) => o.value)).toEqual(['sh'])
  })

  it('fileExtensionsForOs returns the allowed upload extensions', () => {
    expect(fileExtensionsForOs('windows')).toEqual(['ps1', 'bat', 'vbs', 'reg'])
    expect(fileExtensionsForOs('mac')).toEqual(['sh'])
  })

  describe('normalizePlatformKey', () => {
    it('passes through the canonical keys', () => {
      expect(normalizePlatformKey('windows')).toBe('windows')
      expect(normalizePlatformKey('unix')).toBe('unix')
      expect(normalizePlatformKey('mac')).toBe('mac')
    })
    it('is case- and whitespace-insensitive', () => {
      expect(normalizePlatformKey('WINDOWS')).toBe('windows')
      expect(normalizePlatformKey(' Unix ')).toBe('unix')
    })
    it('aliases linux-family and mac-family names to the collapsed bucket', () => {
      expect(normalizePlatformKey('linux')).toBe('unix')
      expect(normalizePlatformKey('LINUX')).toBe('unix')
      expect(normalizePlatformKey('macos')).toBe('mac')
      expect(normalizePlatformKey('osx')).toBe('mac')
      expect(normalizePlatformKey('darwin')).toBe('mac')
    })
    it('returns null for blank or unknown platforms', () => {
      expect(normalizePlatformKey('')).toBeNull()
      expect(normalizePlatformKey(null)).toBeNull()
      expect(normalizePlatformKey('solaris')).toBeNull()
    })
  })

  describe('platformActionsToMap', () => {
    it('maps a second OS sent as "linux" instead of "unix" (no silent drop)', () => {
      const map = platformActionsToMap(
        [
          {
            platform: 'windows',
            actionType: 'script_uninstall_command',
            uninstallScript: 'win',
            scriptType: 'ps1',
          },
          {
            platform: 'linux',
            actionType: 'script_uninstall_command',
            uninstallScript: 'lin',
            scriptType: 'sh',
          },
        ],
        null
      )
      expect(map.windows.uninstallScript).toBe('win')
      expect(map.unix.uninstallScript).toBe('lin')
    })
    it('creates an all-empty map with no actions and no legacy fields', () => {
      const map = platformActionsToMap([], null)
      expect(hasAnyPlatformAction(map)).toBe(false)
      expect(Object.keys(map)).toEqual(['windows', 'unix', 'mac'])
    })
    it('hydrates tabs from the actions array', () => {
      const map = platformActionsToMap(
        [
          {
            platform: 'mac',
            actionType: 'pre_uninstall_command',
            silentUninstallCommand: 'brew rm x',
          },
        ],
        null
      )
      expect(map.mac.silentUninstallCommand).toBe('brew rm x')
      expect(map.windows.silentUninstallCommand).toBe('')
    })
    it('seeds the windows tab from legacy flat fields', () => {
      const map = platformActionsToMap([], {
        actionType: 'script_uninstall_command',
        uninstallScript: '#!/bin/bash',
        scriptType: 'sh',
      })
      expect(map.windows.actionType).toBe('script_uninstall_command')
      expect(map.windows.uninstallScript).toBe('#!/bin/bash')
    })
  })

  describe('mapToPlatformActions', () => {
    it('emits only configured platforms', () => {
      const map = defaultPlatformActionMap()
      map.windows.silentUninstallCommand = 'msiexec /x {G} /qn'
      const actions = mapToPlatformActions(map)
      expect(actions).toEqual([
        {
          platform: 'windows',
          actionType: 'pre_uninstall_command',
          silentUninstallCommand: 'msiexec /x {G} /qn',
          scriptType: null,
          uninstallScript: null,
        },
      ])
    })
    it('emits script fields for a script platform', () => {
      const map = defaultPlatformActionMap()
      map.unix.actionType = 'script_uninstall_command'
      map.unix.uninstallScript = '#!/bin/bash'
      map.unix.scriptType = 'sh'
      expect(mapToPlatformActions(map)).toEqual([
        {
          platform: 'unix',
          actionType: 'script_uninstall_command',
          silentUninstallCommand: null,
          scriptType: 'sh',
          uninstallScript: '#!/bin/bash',
        },
      ])
    })
    it('returns an empty array when nothing is configured', () => {
      expect(mapToPlatformActions(defaultPlatformActionMap())).toEqual([])
      expect(mapToPlatformActions(null)).toEqual([])
    })
  })
})

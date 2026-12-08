import { describe, it, expect, vi } from 'vitest'

vi.mock('../qualification', () => ({
  transformQualification: vi.fn((q) => ({ ...q, qualTransformed: true })),
  transformQualificationForServer: vi.fn((q) => ({
    ...q,
    qualForServer: true,
  })),
}))

import { transformProhibitedRule, transformProhibitedRuleForServer } from '../prohibited-rule'

describe('prohibited-rule', () => {
  describe('transformProhibitedRule', () => {
    it('transforms base fields and seeds an empty platform map', () => {
      const input = {
        id: 1,
        name: 'Block USB',
        qualification: { groups: [{ id: 1 }], operators: ['and'] },
        description: 'Blocks USB devices',
        createdById: 5,
        createdTime: 1704067200000,
        disabled: false,
        deleteableOob: true,
        updatebleOob: false,
      }
      const result = transformProhibitedRule(input)
      expect(result.id).toBe(1)
      expect(result.name).toBe('Block USB')
      expect(result.enabled).toBe(true)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      // no platformActions and no legacy flat fields => all tabs empty
      expect(Object.keys(result.platformActionMap)).toEqual(['windows', 'unix', 'mac'])
      expect(result.platformActionMap.windows.silentUninstallCommand).toBe('')
      expect(result.platformActionMap.unix.uninstallScript).toBe('')
    })

    it('inverts disabled to enabled', () => {
      const input = { disabled: true, deleteableOob: false, updatebleOob: false }
      expect(transformProhibitedRule(input).enabled).toBe(false)
    })

    it('hydrates the platform map from platformActions', () => {
      const result = transformProhibitedRule({
        platformActions: [
          {
            platform: 'windows',
            actionType: 'pre_uninstall_command',
            silentUninstallCommand: 'msiexec /x {GUID} /qn',
          },
          {
            platform: 'unix',
            actionType: 'script_uninstall_command',
            uninstallScript: '#!/bin/bash',
            scriptType: 'sh',
          },
        ],
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.platformActionMap.windows.silentUninstallCommand).toBe('msiexec /x {GUID} /qn')
      expect(result.platformActionMap.unix.actionType).toBe('script_uninstall_command')
      expect(result.platformActionMap.unix.uninstallScript).toBe('#!/bin/bash')
      expect(result.platformActionMap.mac.silentUninstallCommand).toBe('')
    })

    it('seeds the Windows tab from legacy flat fields when platformActions is absent', () => {
      const result = transformProhibitedRule({
        actionType: 'script_uninstall_command',
        uninstallScript: 'Get-Package | Uninstall-Package',
        scriptType: 'ps1',
        deleteableOob: false,
        updatebleOob: false,
      })
      expect(result.platformActionMap.windows.actionType).toBe('script_uninstall_command')
      expect(result.platformActionMap.windows.uninstallScript).toBe(
        'Get-Package | Uninstall-Package'
      )
      expect(result.platformActionMap.windows.scriptType).toBe('ps1')
    })
  })

  describe('transformProhibitedRuleForServer', () => {
    it('emits an empty platformActions array when nothing is configured', () => {
      const input = {
        name: 'Block USB',
        type: 'software',
        qualifications: { groups: [{ id: 1 }] },
        description: 'Blocks USB',
        enabled: true,
        platformActionMap: {
          windows: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
          unix: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
          mac: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
        },
      }
      const result = transformProhibitedRuleForServer(input)
      expect(result).toEqual({
        name: 'Block USB',
        type: 'software',
        qualification: { groups: [{ id: 1 }], qualForServer: true },
        description: 'Blocks USB',
        disabled: false,
        platformActions: [],
      })
    })

    it('inverts enabled to disabled', () => {
      const result = transformProhibitedRuleForServer({
        name: 'Test',
        enabled: false,
        qualifications: {},
        platformActionMap: {},
      })
      expect(result.disabled).toBe(true)
    })

    it('emits one entry per configured platform', () => {
      const input = {
        name: 'Block uTorrent',
        qualifications: {},
        enabled: true,
        platformActionMap: {
          windows: {
            actionType: 'pre_uninstall_command',
            silentUninstallCommand: 'msiexec /x {GUID} /qn',
            uninstallScript: '',
            scriptType: null,
          },
          unix: {
            actionType: 'script_uninstall_command',
            silentUninstallCommand: '',
            uninstallScript: '#!/bin/bash',
            scriptType: 'sh',
          },
          mac: {
            actionType: 'pre_uninstall_command',
            silentUninstallCommand: '',
            uninstallScript: '',
            scriptType: null,
          },
        },
      }
      const result = transformProhibitedRuleForServer(input)
      expect(result.platformActions).toEqual([
        {
          platform: 'windows',
          actionType: 'pre_uninstall_command',
          silentUninstallCommand: 'msiexec /x {GUID} /qn',
          scriptType: null,
          uninstallScript: null,
        },
        {
          platform: 'unix',
          actionType: 'script_uninstall_command',
          silentUninstallCommand: null,
          scriptType: 'sh',
          uninstallScript: '#!/bin/bash',
        },
      ])
    })
  })
})

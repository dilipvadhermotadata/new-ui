import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformPrePostInstallationAction,
  transformPrePostInstallationActionForServer,
  transformInstallationForServer,
  transformInstallation,
  transformUninstallationForServer,
  transformPackages,
  transformPackagesForServer,
} from '@data/packages'

describe('packages.js', () => {
  describe('transformPrePostInstallationAction', () => {
    it('wraps files in array and adds guid', () => {
      const result = transformPrePostInstallationAction({
        id: 1,
        files: 'file.txt',
        sharedDriveFilePath: '/path',
        commandOrder: 1,
        commandWithArguments: 'cmd',
        exitCode: 0,
        procceedInstallation: true,
        deployAction: 'pre',
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.files).toEqual(['file.txt'])
      expect(result.commandOrder).toBe(1)
    })

    it('returns empty array when files is null', () => {
      const result = transformPrePostInstallationAction({ id: 1 })
      expect(result.files).toEqual([])
    })
  })

  describe('transformPrePostInstallationActionForServer', () => {
    it('unwraps files from array', () => {
      const result = transformPrePostInstallationActionForServer({
        id: 1,
        files: ['file.txt'],
        commandOrder: 1,
      })
      expect(result.files).toBe('file.txt')
    })

    it('returns null when files is falsy', () => {
      const result = transformPrePostInstallationActionForServer({ id: 1, files: null })
      expect(result.files).toBeNull()
    })
  })

  describe('transformInstallationForServer', () => {
    it('wraps installation action with pre/post actions', () => {
      const result = transformInstallationForServer({
        mspFileName: 'test.msp',
        mspArguments: '/quiet',
        commandWithArguments: 'cmd',
        preInstallationAction: [],
        postInstallationAction: [],
      })
      expect(result.installationAction.mspFileName).toBe('test.msp')
      expect(result.installationAction.preInstallationAction).toEqual([])
    })
  })

  describe('transformInstallation', () => {
    it('transforms installation with sorted pre/post actions', () => {
      const result = transformInstallation({
        mspFileName: 'test.msp',
        mspArguments: '/quiet',
        commandWithArguments: 'cmd',
        preInstallationAction: [
          { id: 1, commandOrder: 2 },
          { id: 2, commandOrder: 1 },
        ],
        postInstallationAction: [],
      })
      expect(result.installationAction.mspFileName).toBe('test.msp')
      expect(result.installationAction.preInstallationAction).toHaveLength(2)
      expect(result.installationAction.preInstallationAction[0].commandOrder).toBe(1)
    })
  })

  describe('transformUninstallationForServer', () => {
    it('transforms uninstallation action', () => {
      const result = transformUninstallationForServer({
        mspFileName: 'test.msp',
        mspArguments: '/quiet',
        commandWithArguments: 'cmd',
        unInstallScriptFile: 'script.bat',
      })
      expect(result.unInstallationAction.mspFileName).toBe('test.msp')
      expect(result.unInstallationAction.unInstallScriptFile).toBe('script.bat')
    })
  })

  describe('transformPackages', () => {
    it('transforms package with installation and uninstallation', () => {
      const result = transformPackages({
        id: 1,
        name: 'Package 1',
        displayName: 'Package',
        subject: 'subject',
        description: 'desc',
        version: '1.0',
        osArchitecture: 'x64',
        osPlatform: 'windows',
        vendorId: 10,
        fileType: 'msi',
        fileLocation: '/path',
        files: ['file.msi'],
        sharedDriveFilePathSet: ['/share'],
        deleteableOob: true,
        updatebleOob: false,
        createdTime: 1000,
        configName: 'config',
        installationAction: {
          mspFileName: 'test.msp',
          mspArguments: '',
          commandWithArguments: '',
          preInstallationAction: [],
          postInstallationAction: [],
        },
        unInstallationAction: {
          mspFileName: '',
          mspArguments: '',
          commandWithArguments: '',
        },
      })
      expect(result.id).toBe(1)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
      expect(result.createdAt).toBe(1000)
      expect(result.installationAction).toBeDefined()
      expect(result.unInstallationAction).toBeDefined()
    })
  })

  describe('transformPackagesForServer', () => {
    it('transforms package for server', () => {
      const result = transformPackagesForServer({
        id: 1,
        name: 'Package 1',
        version: '1.0',
        installationAction: {
          mspFileName: 'test.msp',
          mspArguments: '',
          commandWithArguments: '',
          preInstallationAction: [],
          postInstallationAction: [],
        },
        unInstallationAction: {
          mspFileName: '',
          mspArguments: '',
          commandWithArguments: '',
        },
      })
      expect(result.id).toBe(1)
      expect(result.installationAction).toBeDefined()
    })

    it('includes all package fields for server', () => {
      const result = transformPackagesForServer({
        id: 2,
        name: 'Pkg 2',
        displayName: 'Package Two',
        version: '2.0',
        osArchitecture: 'x64',
        osPlatform: 'linux',
        vendorId: 5,
        fileType: 'deb',
        fileLocation: '/tmp',
        files: ['a.deb'],
        sharedDriveFilePathSet: ['/share/a.deb'],
        installationAction: {
          mspFileName: '',
          mspArguments: '',
          commandWithArguments: 'dpkg -i a.deb',
          preInstallationAction: [],
          postInstallationAction: [],
        },
        unInstallationAction: {
          mspFileName: '',
          mspArguments: '',
          commandWithArguments: 'dpkg -r pkg',
          unInstallScriptFile: '',
        },
      })
      expect(result.osArchitecture).toBe('x64')
      expect(result.osPlatform).toBe('linux')
      expect(result.vendorId).toBe(5)
      expect(result.files).toEqual(['a.deb'])
    })
  })

  describe('transformInstallationForServer - null arrays', () => {
    it('handles null preInstallationAction/postInstallationAction', () => {
      const result = transformInstallationForServer({
        mspFileName: 'test.msp',
        mspArguments: '/quiet',
        commandWithArguments: 'cmd',
        preInstallationAction: null,
        postInstallationAction: null,
      })
      expect(result.installationAction.preInstallationAction).toEqual([])
      expect(result.installationAction.postInstallationAction).toEqual([])
    })
  })

  describe('transformInstallation - empty arrays', () => {
    it('handles empty pre/post installation actions', () => {
      const result = transformInstallation({
        mspFileName: 'test.msp',
        mspArguments: '',
        commandWithArguments: '',
        preInstallationAction: null,
        postInstallationAction: null,
      })
      expect(result.installationAction.preInstallationAction).toEqual([])
      expect(result.installationAction.postInstallationAction).toEqual([])
    })
  })

  describe('transformPrePostInstallationActionForServer - undefined files', () => {
    it('returns null when files is undefined', () => {
      const result = transformPrePostInstallationActionForServer({ id: 1 })
      expect(result.files).toBeNull()
    })
  })
})

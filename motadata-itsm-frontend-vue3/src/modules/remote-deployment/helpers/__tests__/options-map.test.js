import { describe, it, expect } from 'vitest'

import {
  remoteDeployStageOptions,
  configTypeOptions,
  configurationTypeOptions,
  originOptions,
  downloadStatusOptions,
  remoteDeploymentModuleMap,
  remoteDeploymentConfigMap,
  deploymentStatusColor,
} from '../options-map.js'
import Constants from '@constants'

describe('remote-deployment/helpers/options-map', () => {
  describe('remoteDeployStageOptions', () => {
    it('returns 7 stage options with key + text', () => {
      const opts = remoteDeployStageOptions()
      expect(opts).toHaveLength(7)
      expect(opts.every((o) => 'key' in o && 'text' in o)).toBe(true)
    })

    it('contains the canonical stage keys', () => {
      const keys = remoteDeployStageOptions().map((o) => o.key)
      expect(keys).toEqual([
        'draft',
        'ready_to_deploy',
        'in_progress',
        'completed',
        'expired',
        'cancelled',
        'partial_completed',
      ])
    })

    it('returns a fresh array on each call', () => {
      expect(remoteDeployStageOptions()).not.toBe(remoteDeployStageOptions())
    })
  })

  describe('configTypeOptions', () => {
    it('returns Patch + Package only', () => {
      expect(configTypeOptions()).toEqual([
        { text: 'Patch', key: 'patch' },
        { text: 'Package', key: 'package' },
      ])
    })
  })

  describe('configurationTypeOptions', () => {
    it('returns install + uninstall with key === value', () => {
      const opts = configurationTypeOptions()
      expect(opts).toEqual([
        { text: 'Install', key: 'install', value: 'install' },
        { text: 'Uninstall', key: 'uninstall', value: 'uninstall' },
      ])
      expect(opts.every((o) => o.key === o.value)).toBe(true)
    })
  })

  describe('originOptions', () => {
    it('returns 3 origin options', () => {
      expect(originOptions()).toHaveLength(3)
    })

    it('every option has matching key/value', () => {
      const opts = originOptions()
      expect(opts.every((o) => o.key === o.value)).toBe(true)
    })

    it('exposes the manual / patch-test / auto-patch keys', () => {
      const keys = originOptions().map((o) => o.key)
      expect(keys).toEqual([
        'manual_remote_deploy_request',
        'patch_test_task',
        'auto_patch_deploy_task',
      ])
    })
  })

  describe('downloadStatusOptions', () => {
    it('returns 7 download status options', () => {
      expect(downloadStatusOptions()).toHaveLength(7)
    })

    it('includes the canonical status keys', () => {
      const keys = downloadStatusOptions().map((o) => o.key)
      expect(keys).toEqual(
        expect.arrayContaining([
          'pending',
          'pending_on_fileserver',
          'pending_on_distribution_server',
          'available',
          'failed',
          'cancelled',
          'checksum_faild',
        ])
      )
    })
  })

  describe('remoteDeploymentModuleMap', () => {
    it('maps PATCH/PACKAGES/REGISTRY remote-deployment to module names', () => {
      const map = remoteDeploymentModuleMap()
      expect(map[Constants.PATCH_REMOTE_DEPLOYMENT]).toBe(Constants.PATCH)
      expect(map[Constants.PACKAGES_REMOTE_DEPLOYMENT]).toBe(Constants.PACKAGES)
      expect(map[Constants.REGISTRY_REMOTE_DEPLOYMENT]).toBe(Constants.REGISTRY_TEMPLATE)
    })

    it('exposes exactly 3 keys', () => {
      expect(Object.keys(remoteDeploymentModuleMap())).toHaveLength(3)
    })
  })

  describe('remoteDeploymentConfigMap', () => {
    it('maps PATCH/PACKAGES/REGISTRY remote-deployment to config names', () => {
      const map = remoteDeploymentConfigMap()
      expect(map[Constants.PATCH_REMOTE_DEPLOYMENT]).toBe(Constants.PATCH)
      expect(map[Constants.PACKAGES_REMOTE_DEPLOYMENT]).toBe(Constants.PACKAGES)
      expect(map[Constants.REGISTRY_REMOTE_DEPLOYMENT]).toBe(Constants.REGISTRY)
    })

    it('uses REGISTRY rather than REGISTRY_TEMPLATE for the registry value (differentiates from moduleMap)', () => {
      const moduleMap = remoteDeploymentModuleMap()
      const configMap = remoteDeploymentConfigMap()
      expect(moduleMap[Constants.REGISTRY_REMOTE_DEPLOYMENT]).not.toBe(
        configMap[Constants.REGISTRY_REMOTE_DEPLOYMENT]
      )
    })
  })

  describe('deploymentStatusColor', () => {
    it('maps the four analytics statuses to theme variables', () => {
      expect(deploymentStatusColor()).toEqual({
        success: 'var(--secondary-green)',
        failed: 'var(--secondary-red)',
        inProgress: 'var(--secondary-orange)',
        other: 'var(--neutral-regular)',
      })
    })

    it('uses CSS variables rather than static hex values', () => {
      const colors = Object.values(deploymentStatusColor())
      expect(colors.every((c) => c.startsWith('var(--'))).toBe(true)
    })

    it('returns a fresh object on each call', () => {
      expect(deploymentStatusColor()).not.toBe(deploymentStatusColor())
    })
  })
})

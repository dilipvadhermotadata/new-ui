import { describe, it, expect } from 'vitest'
import Constants from '@constants'
import {
  TICKET_MODULES,
  ASSET_MODULES,
  PROJECT_MODULES,
  SERVICE_MODULES,
  CONTRACT_MODULES,
  PURCHASE_MODULES,
  DEPLOYMENT_MODULES,
  INFRASTRUCTURE_MODULES,
  TASK_MODULES,
  isTicketModule,
  isAssetModule,
  isProjectModule,
  isServiceModule,
  isContractModule,
  isPurchaseModule,
  isDeploymentModule,
  isInfrastructureModule,
  isTaskModule,
  getModuleType,
} from '../module-initializers'

describe('module-initializers', () => {
  describe('module arrays', () => {
    it('TICKET_MODULES contains request, problem, change, release', () => {
      expect(TICKET_MODULES).toContain(Constants.REQUEST)
      expect(TICKET_MODULES).toContain(Constants.PROBLEM)
      expect(TICKET_MODULES).toContain(Constants.CHANGE)
      expect(TICKET_MODULES).toContain(Constants.RELEASE)
    })

    it('ASSET_MODULES contains 4 asset types', () => {
      expect(ASSET_MODULES).toHaveLength(4)
    })

    it('DEPLOYMENT_MODULES contains patch, deployment, agent', () => {
      expect(DEPLOYMENT_MODULES).toContain(Constants.PATCH)
      expect(DEPLOYMENT_MODULES).toContain(Constants.DEPLOYMENT)
      expect(DEPLOYMENT_MODULES).toContain(Constants.AGENT)
    })

    it('INFRASTRUCTURE_MODULES contains cmdb', () => {
      expect(INFRASTRUCTURE_MODULES).toContain(Constants.CMDB)
    })
  })

  describe('is*Module functions', () => {
    it('isTicketModule returns true for request', () => {
      expect(isTicketModule(Constants.REQUEST)).toBe(true)
    })

    it('isTicketModule returns false for non-ticket', () => {
      expect(isTicketModule(Constants.CMDB)).toBe(false)
    })

    it('isAssetModule returns true for asset_hardware', () => {
      expect(isAssetModule(Constants.ASSET_HARDWARE)).toBe(true)
    })

    it('isProjectModule returns true for project', () => {
      expect(isProjectModule(Constants.PROJECT)).toBe(true)
    })

    it('isServiceModule returns true for service_catalog', () => {
      expect(isServiceModule(Constants.SERVICE_CATALOG)).toBe(true)
    })

    it('isContractModule returns true for contract', () => {
      expect(isContractModule(Constants.CONTRACT)).toBe(true)
    })

    it('isPurchaseModule returns true for purchase', () => {
      expect(isPurchaseModule(Constants.PURCHASE)).toBe(true)
    })

    it('isDeploymentModule returns true for patch', () => {
      expect(isDeploymentModule(Constants.PATCH)).toBe(true)
    })

    it('isInfrastructureModule returns true for cmdb', () => {
      expect(isInfrastructureModule(Constants.CMDB)).toBe(true)
    })

    it('isTaskModule returns true for task', () => {
      expect(isTaskModule(Constants.TASK)).toBe(true)
    })
  })

  describe('getModuleType', () => {
    it('returns ticket for request', () => {
      expect(getModuleType(Constants.REQUEST)).toBe('ticket')
    })

    it('returns asset for asset_hardware', () => {
      expect(getModuleType(Constants.ASSET_HARDWARE)).toBe('asset')
    })

    it('returns project for project', () => {
      expect(getModuleType(Constants.PROJECT)).toBe('project')
    })

    it('returns contract for contract', () => {
      expect(getModuleType(Constants.CONTRACT)).toBe('contract')
    })

    it('returns purchase for purchase', () => {
      expect(getModuleType(Constants.PURCHASE)).toBe('purchase')
    })

    it('returns service for service_catalog', () => {
      expect(getModuleType(Constants.SERVICE_CATALOG)).toBe('service')
    })

    it('returns deployment for patch', () => {
      expect(getModuleType(Constants.PATCH)).toBe('deployment')
    })

    it('returns infrastructure for cmdb', () => {
      expect(getModuleType(Constants.CMDB)).toBe('infrastructure')
    })

    it('returns default for unknown module', () => {
      expect(getModuleType('unknown_module')).toBe('default')
    })
  })
})

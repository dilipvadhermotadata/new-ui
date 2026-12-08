import { describe, it, expect } from 'vitest'

import {
  transformIntegration,
  transformIntegrationForServer,
  transformAppIntegration,
  transformAppIntegrationForServer,
  transformRequestIntegrationForList,
  transformRequestIntegration,
  transformJiraMetadata,
  transformJiraForServer,
} from '@data/integration'

describe('integration.js', () => {
  describe('transformIntegration', () => {
    it('transforms basic integration', () => {
      const result = transformIntegration({
        id: 1,
        name: 'Test',
        integrationType: 'rest',
        description: 'desc',
        disabled: false,
        deleteableOob: true,
        updatebleOob: false,
        proxyConfigId: 5,
      })
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(false)
    })

    it('extracts transientInfo from restApiIntegrationDetails', () => {
      const result = transformIntegration({
        id: 1,
        name: 'Test',
        disabled: false,
        restApiIntegrationDetails: {
          userId: 10,
          transientInfo: {
            clientId: 'cid',
            clientSecret: 'csecret',
            basicAuth: 'auth',
          },
        },
      })
      expect(result.transientInfo.clientId).toBe('cid')
      expect(result.userId).toBe(10)
      expect(result.accessLevel).toBe('specific_user')
    })

    it('sets accessLevel to any_user when no userId', () => {
      const result = transformIntegration({
        id: 1,
        name: 'Test',
        disabled: true,
        restApiIntegrationDetails: { userId: 0 },
      })
      expect(result.accessLevel).toBe('any_user')
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformIntegrationForServer', () => {
    it('transforms for server', () => {
      const result = transformIntegrationForServer({
        name: 'Test',
        description: 'desc',
        userId: 10,
        enabled: true,
        proxyConfigId: 5,
      })
      expect(result.integrationType).toBe('rest')
      expect(result.disabled).toBe(false)
      expect(result.restApiIntegrationDetails.userId).toBe(10)
    })
  })

  describe('transformAppIntegration', () => {
    it('transforms app integration', () => {
      const result = transformAppIntegration({
        id: 1,
        name: 'Jira',
        integrationType: 'jira',
        type: 'JiraAppIntegrationRest',
        username: 'admin',
        domainUrl: 'https://jira.test',
        password: 'pass',
        description: 'desc',
        deleteableOob: true,
        updatebleOob: true,
        logoPath: '/logo.png',
      })
      expect(result.id).toBe(1)
      expect(result.username).toBe('admin')
      expect(result.canDelete).toBe(true)
      expect(result.canEdit).toBe(true)
    })
  })

  describe('transformAppIntegrationForServer', () => {
    it('transforms app integration for server', () => {
      const result = transformAppIntegrationForServer({
        name: 'Jira',
        description: 'desc',
        username: 'admin',
        domainUrl: 'https://jira.test',
        password: 'pass',
        logoPath: '/logo.png',
      })
      expect(result.integrationType).toBe('jira')
      expect(result.type).toBe('JiraAppIntegrationRest')
    })
  })

  describe('transformRequestIntegrationForList', () => {
    it('transforms request integration for list', () => {
      const result = transformRequestIntegrationForList({
        integrationType: 'jira',
        integrationId: 1,
        jiraIssueKey: 'PROJ-1',
        deleteableOob: true,
        updatebleOob: false,
        jiraIssueRest: {
          browseUrl: 'https://jira.test/PROJ-1',
          issueType: 'Bug',
          priority: 'High',
          projectKey: 'PROJ',
          subject: 'Test Issue',
        },
      })
      expect(result.jiraIssueKey).toBe('PROJ-1')
      expect(result.canDelete).toBe(true)
      expect(result.canUpdate).toBe(false)
      expect(result.browseUrl).toBe('https://jira.test/PROJ-1')
    })
  })

  describe('transformRequestIntegration', () => {
    it('transforms request integration', () => {
      const result = transformRequestIntegration({
        browseUrl: 'https://jira.test/PROJ-1',
        issueType: 'Bug',
        key: 'PROJ-1',
        projectKey: 'PROJ',
        priority: 'High',
        subject: 'Test',
        integrationType: 'jira',
      })
      expect(result.jiraIssueKey).toBe('PROJ-1')
      expect(result.browseUrl).toBe('https://jira.test/PROJ-1')
    })
  })

  describe('transformJiraMetadata', () => {
    it('transforms jira metadata', () => {
      const result = transformJiraMetadata({
        id: 1,
        issueTypes: ['Bug', 'Task'],
        priorities: ['High', 'Low'],
        projects: ['PROJ'],
      })
      expect(result.issueTypes).toEqual(['Bug', 'Task'])
    })
  })

  describe('transformJiraForServer', () => {
    it('transforms jira for server', () => {
      const result = transformJiraForServer({
        projectKey: 'PROJ',
        priority: 'High',
        issueType: 'Bug',
      })
      expect(result.projectKey).toBe('PROJ')
      expect(result.priorityId).toBe('High')
      expect(result.issueTypeId).toBe('Bug')
    })
  })
})

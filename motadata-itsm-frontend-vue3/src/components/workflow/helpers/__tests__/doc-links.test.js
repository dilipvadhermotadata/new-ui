import { describe, it, expect } from 'vitest'

// Real constants on purpose: DOC_LINKS is a pure lookup table, and mocking
// NODE_TYPES here would let the two drift apart without a test noticing.
import { NODE_TYPES } from '@constants/workflowTypes'
import { DOC_LINKS, getNodeDocLink } from '../doc-links'

const action = (attributes = {}, extra = {}) => ({
  type: NODE_TYPES.action,
  attributes,
  ...extra,
})

describe('DOC_LINKS', () => {
  it('exports a lookup table', () => {
    expect(DOC_LINKS).toBeInstanceOf(Object)
  })

  it('points every entry at the serviceops docs site over https', () => {
    Object.values(DOC_LINKS).forEach((url) => {
      expect(url).toMatch(/^https:\/\/docs\.motadata\.com\/serviceops-docs\//)
    })
  })

  it('has no duplicate keys pointing at an empty value', () => {
    Object.entries(DOC_LINKS).forEach(([key, url]) => {
      expect(url, `${key} should have a url`).toBeTruthy()
    })
  })

  it('covers the trigger, flow-control and integration entries the resolver reads', () => {
    ;[
      'trigger_event',
      'trigger_periodic',
      'conditional',
      'wait',
      'merge',
      'loop',
      'execute_app_integration',
      'execute_plugin',
      'http_request',
      'email',
      'sms',
      'whatsapp',
      'teams',
      'google_chat',
      'announcement',
      'deployment',
      'approval',
    ].forEach((key) => expect(DOC_LINKS[key]).toBeTruthy())
  })
})

describe('getNodeDocLink', () => {
  describe('guards', () => {
    it('returns an empty string for a missing node', () => {
      expect(getNodeDocLink(null)).toBe('')
      expect(getNodeDocLink(undefined)).toBe('')
    })

    it('returns an empty string for an unrecognised node type', () => {
      expect(getNodeDocLink({ type: 'something_else' })).toBe('')
    })

    it('returns an empty string for a node with no type', () => {
      expect(getNodeDocLink({})).toBe('')
    })
  })

  describe('trigger nodes', () => {
    it('defaults to the event trigger doc', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.trigger })).toBe(DOC_LINKS.trigger_event)
    })

    it('returns the periodic trigger doc for a periodic workflow', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.trigger }, 'periodic')).toBe(
        DOC_LINKS.trigger_periodic
      )
    })

    it('returns the event trigger doc for any other workflow type', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.trigger }, 'event')).toBe(DOC_LINKS.trigger_event)
      expect(getNodeDocLink({ type: NODE_TYPES.trigger }, 'anything')).toBe(DOC_LINKS.trigger_event)
    })
  })

  describe('flow control nodes', () => {
    it('maps if_else and branch to the conditional doc', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.if_else })).toBe(DOC_LINKS.conditional)
      expect(getNodeDocLink({ type: NODE_TYPES.branch })).toBe(DOC_LINKS.conditional)
    })

    it('maps every wait variant to the wait doc', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.wait_node })).toBe(DOC_LINKS.wait)
      expect(getNodeDocLink({ type: 'wait_for' })).toBe(DOC_LINKS.wait)
      expect(getNodeDocLink({ type: 'wait_until' })).toBe(DOC_LINKS.wait)
    })

    it('maps merge and loop to their own docs', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.merge })).toBe(DOC_LINKS.merge)
      expect(getNodeDocLink({ type: NODE_TYPES.loop })).toBe(DOC_LINKS.loop)
    })
  })

  describe('action nodes resolved by action key', () => {
    it.each([
      ['execute_app_integration', 'execute_app_integration'],
      ['execute_plugin', 'execute_plugin'],
      ['run_webhook', 'http_request'],
      ['send_an_email', 'email'],
      ['send_an_reminder_email_to_approver', 'email'],
      ['send_a_sms', 'sms'],
      ['whatsapp', 'whatsapp'],
      ['teams', 'teams'],
      ['google_chat', 'google_chat'],
      ['create_announcement', 'announcement'],
      ['deployment_action', 'deployment'],
      ['run_approval_workflow', 'approval'],
      ['ask_for_approval', 'approval'],
    ])('maps the %s action to the %s doc', (actionKey, docKey) => {
      expect(getNodeDocLink(action({ nodeActionPropKey: actionKey }))).toBe(DOC_LINKS[docKey])
    })

    it('prefers the action key over the category', () => {
      expect(
        getNodeDocLink(
          action({ nodeActionPropKey: 'send_a_sms', nodeActionCategory: { key: 'request' } })
        )
      ).toBe(DOC_LINKS.sms)
    })
  })

  describe('action nodes resolved by category', () => {
    it.each(['request', 'problem', 'change', 'release', 'cmdb', 'user', 'task', 'plugin'])(
      'maps the %s category to its module doc',
      (category) => {
        expect(getNodeDocLink(action({ nodeActionCategory: { key: category } }))).toBe(
          DOC_LINKS[category]
        )
      }
    )

    it('maps the approval category even without a matching action key', () => {
      expect(getNodeDocLink(action({ nodeActionCategory: { key: 'approval' } }))).toBe(
        DOC_LINKS.approval
      )
    })

    it('falls back to the node moduleName when there is no category', () => {
      expect(getNodeDocLink(action({}, { moduleName: 'change' }))).toBe(DOC_LINKS.change)
    })

    it('prefers the category over the moduleName', () => {
      expect(
        getNodeDocLink(action({ nodeActionCategory: { key: 'problem' } }, { moduleName: 'change' }))
      ).toBe(DOC_LINKS.problem)
    })

    it('returns an empty string for a category with no doc entry', () => {
      expect(getNodeDocLink(action({ nodeActionCategory: { key: 'unknown_category' } }))).toBe('')
    })

    it('returns an empty string for an action node with no attributes at all', () => {
      expect(getNodeDocLink({ type: NODE_TYPES.action })).toBe('')
    })

    it('tolerates a category object with no key', () => {
      expect(getNodeDocLink(action({ nodeActionCategory: {} }))).toBe('')
    })

    it('points the two deployment entries at the same doc', () => {
      expect(getNodeDocLink(action({ nodeActionCategory: { key: 'remote_deployment' } }))).toBe(
        DOC_LINKS.deployment
      )
    })
  })
})

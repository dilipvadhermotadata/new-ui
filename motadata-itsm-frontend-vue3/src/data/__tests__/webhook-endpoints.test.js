import { describe, it, expect } from 'vitest'

import {
  transformWbehookEndpointForList,
  transformWebhookEndpointForServer,
} from '../webhook-endpoints'

const serverPayload = {
  id: 1,
  name: 'Deploy hook',
  description: 'fires on deploy',
  enabled: true,
  endpointUrl: 'https://example.test/hook',
  authKey: 'secret',
  endpointUrlAuthQuery: '?token=abc',
  pluginIdentifier: 'plugin-1',
  deleteableOob: false,
  webhookEndPointName: 'deploy',
  webhookAuthType: 'basic',
  actionType: 'POST',
}

describe('transformWbehookEndpointForList', () => {
  it('maps deleteableOob onto canDelete', () => {
    expect(transformWbehookEndpointForList(serverPayload).canDelete).toBe(false)
    expect(transformWbehookEndpointForList({ deleteableOob: true }).canDelete).toBe(true)
  })

  it('carries the display and connection fields through', () => {
    const result = transformWbehookEndpointForList(serverPayload)
    expect(result).toEqual({
      id: 1,
      name: 'Deploy hook',
      description: 'fires on deploy',
      enabled: true,
      endpointUrl: 'https://example.test/hook',
      authKey: 'secret',
      endpointUrlAuthQuery: '?token=abc',
      pluginIdentifier: 'plugin-1',
      canDelete: false,
      webhookEndPointName: 'deploy',
      webhookAuthType: 'basic',
      actionType: 'POST',
    })
  })

  it('drops fields outside the whitelist', () => {
    const result = transformWbehookEndpointForList({ ...serverPayload, extraneous: 'drop-me' })
    expect(result).not.toHaveProperty('extraneous')
    expect(result).not.toHaveProperty('deleteableOob')
  })

  it('yields undefined members for an empty payload', () => {
    const result = transformWbehookEndpointForList({})
    expect(Object.keys(result).sort()).toEqual([
      'actionType',
      'authKey',
      'canDelete',
      'description',
      'enabled',
      'endpointUrl',
      'endpointUrlAuthQuery',
      'id',
      'name',
      'pluginIdentifier',
      'webhookAuthType',
      'webhookEndPointName',
    ])
    Object.values(result).forEach((v) => expect(v).toBeUndefined())
  })

  it('does not mutate the payload', () => {
    const payload = { ...serverPayload }
    transformWbehookEndpointForList(payload)
    expect(payload).toEqual(serverPayload)
  })
})

describe('transformWebhookEndpointForServer', () => {
  it('sends only the writable fields', () => {
    expect(transformWebhookEndpointForServer(serverPayload)).toEqual({
      id: 1,
      name: 'Deploy hook',
      description: 'fires on deploy',
      enabled: true,
      webhookEndPointName: 'deploy',
      pluginIdentifier: 'plugin-1',
      webhookAuthType: 'basic',
      actionType: 'POST',
      authKey: 'secret',
    })
  })

  it('omits the read-only fields the list transform exposes', () => {
    const result = transformWebhookEndpointForServer(serverPayload)
    ;['endpointUrl', 'endpointUrlAuthQuery', 'canDelete', 'deleteableOob'].forEach((key) =>
      expect(result).not.toHaveProperty(key)
    )
  })

  it('drops unknown fields', () => {
    expect(transformWebhookEndpointForServer({ extraneous: 'drop-me' })).not.toHaveProperty(
      'extraneous'
    )
  })

  it('does not mutate the payload', () => {
    const payload = { ...serverPayload }
    transformWebhookEndpointForServer(payload)
    expect(payload).toEqual(serverPayload)
  })
})

describe('round trip', () => {
  it('keeps the writable fields stable through list then server', () => {
    const listed = transformWbehookEndpointForList(serverPayload)
    const forServer = transformWebhookEndpointForServer(listed)
    expect(forServer).toEqual(transformWebhookEndpointForServer(serverPayload))
  })

  it('loses canDelete on the way back, since the server shape has no such field', () => {
    const listed = transformWbehookEndpointForList(serverPayload)
    expect(transformWebhookEndpointForServer(listed)).not.toHaveProperty('canDelete')
  })
})

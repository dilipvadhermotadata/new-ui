import { describe, it, expect, vi } from 'vitest'

import {
  REFERENCE_USER_ROLES,
  transformProvider,
  transformProviderForServer,
  buildFieldsFromSignerTabConfigs,
  uiSignerToApi,
  transformTemplate,
  transformTemplateById,
  getRefModelForPayload,
  transformSendSignatureRequestForServer,
  transformTemplateForServer,
  transformTemplatePreview,
  transformSignatureRequest,
} from '@data/digital-signature'

describe('digital-signature.js', () => {
  describe('REFERENCE_USER_ROLES', () => {
    it('has expected roles', () => {
      expect(REFERENCE_USER_ROLES.department_head).toBe('Department Head')
      expect(REFERENCE_USER_ROLES.requester_manager).toBe('Requester Manager')
      expect(REFERENCE_USER_ROLES.assignee_manager).toBe('Assignee Manager')
    })
  })

  describe('transformProvider', () => {
    it('transforms provider data', () => {
      const result = transformProvider({
        id: 1,
        name: 'DocuSign',
        description: 'DocuSign Provider',
        providerType: 'docusign',
        enabled: true,
        providerDetails: {
          userId: 'user-1',
          accountId: 'acct-1',
          integrationKey: 'key-1',
          rsaPrivateKey: 'rsa-key',
        },
      })
      expect(result.id).toBe(1)
      expect(result.provider).toBe('docusign')
      expect(result.userId).toBe('user-1')
      expect(result.apiAccountId).toBe('acct-1')
      expect(result.integrationKey).toBe('key-1')
      expect(result.enabled).toBe(true)
    })

    it('handles missing providerDetails', () => {
      const result = transformProvider({ id: 1, name: 'Test' })
      expect(result.userId).toBeUndefined()
      expect(result.integrationKey).toBe('')
    })

    it('defaults enabled to true when not explicitly false', () => {
      const result = transformProvider({ id: 1 })
      expect(result.enabled).toBe(true)
    })

    it('sets enabled to false when explicitly false', () => {
      const result = transformProvider({ id: 1, enabled: false })
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformProviderForServer', () => {
    it('transforms provider for server', () => {
      const result = transformProviderForServer({
        id: 1,
        name: 'DocuSign',
        description: 'desc',
        provider: 'docusign',
        enabled: true,
        userId: 'user-1',
        apiAccountId: 'acct-1',
        integrationKey: 'key-1',
        rsaPrivateKey: 'rsa-key',
      })
      expect(result.providerType).toBe('docusign')
      expect(result.providerDetails.type).toBe('DocusignProviderDetails')
      expect(result.providerDetails.userId).toBe('user-1')
      expect(result.providerDetails.accountId).toBe('acct-1')
    })

    it('uses providerType as fallback for type', () => {
      const result = transformProviderForServer({
        provider: 'unknown_provider',
      })
      expect(result.providerDetails.type).toBe('unknown_provider')
    })
  })

  describe('buildFieldsFromSignerTabConfigs', () => {
    it('builds fields from signer tab configs', () => {
      const signers = [
        {
          id: 'signer-1',
          name: 'John',
          signerTabConfigs: [
            { pageNumber: 1, xPosition: 100, yPosition: 200 },
            { pageNumber: 2, xPosition: 50, yPosition: 75 },
          ],
        },
      ]
      const result = buildFieldsFromSignerTabConfigs(signers)
      expect(result).toHaveLength(2)
      expect(result[0].signerId).toBe('signer-1')
      expect(result[0].signerName).toBe('John')
      expect(result[0].x).toBe(100)
      expect(result[0].y).toBe(200)
      expect(result[0].pageIndex).toBe(0)
      expect(result[1].pageIndex).toBe(1)
    })

    it('returns empty array for non-array input', () => {
      expect(buildFieldsFromSignerTabConfigs(null)).toEqual([])
      expect(buildFieldsFromSignerTabConfigs(undefined)).toEqual([])
    })

    it('skips signers without tab configs', () => {
      const result = buildFieldsFromSignerTabConfigs([
        { id: 's1', name: 'A' },
        { id: 's2', name: 'B', signerTabConfigs: [] },
      ])
      expect(result).toEqual([])
    })

    it('handles alternate property names', () => {
      const result = buildFieldsFromSignerTabConfigs([
        {
          id: 's1',
          signerName: 'Jane',
          signerAlias: 'JAlias',
          role: 'Approver',
          signerTabConfigs: [{ page_number: 3, x_position: 10, y_position: 20 }],
        },
      ])
      expect(result[0].signerName).toBe('Jane')
      expect(result[0].signerAlias).toBe('JAlias')
      expect(result[0].pageIndex).toBe(2)
      expect(result[0].x).toBe(10)
    })
  })

  describe('uiSignerToApi', () => {
    it('transforms external user signer', () => {
      const result = uiSignerToApi({
        type: 'ExternalUserSignerConfig',
        order: 1,
        name: 'John',
        email: 'john@test.com',
        signerAlias: 'J',
      })
      expect(result.signerName).toBe('John')
      expect(result.signerEmail).toBe('john@test.com')
      expect(result.signingOrder).toBe(1)
    })

    it('transforms system user signer', () => {
      const result = uiSignerToApi({
        type: 'SystemUserSignerConfig',
        order: 2,
        userId: 5,
      })
      expect(result.userId).toBe(5)
      expect(result.signingOrder).toBe(2)
    })

    it('transforms referenced user signer', () => {
      const result = uiSignerToApi({
        type: 'ReferencedUserSignerConfig',
        order: 1,
        referenceUser: 'department_head',
      })
      expect(result.referenceUser).toBe('department_head')
    })

    it('transforms custom field signer', () => {
      const result = uiSignerToApi({
        type: 'CustomFieldSignerConfig',
        order: 1,
        value: 'field_123',
        customField: true,
      })
      expect(result.value).toBe('field_123')
      expect(result.customField).toBe(true)
    })
  })

  describe('transformTemplate', () => {
    it('transforms template data', () => {
      const result = transformTemplate({
        id: 1,
        name: 'Template 1',
        description: 'desc',
        refModel: 'REQUEST',
        providerId: 10,
        enabled: true,
        document: { content: '<p>Hello</p>', fields: [] },
        signers: [
          { type: 'ExternalUserSignerConfig', signerName: 'John', signerEmail: 'j@test.com', signingOrder: 1 },
        ],
      })
      expect(result.id).toBe(1)
      expect(result.module).toBe('request')
      expect(result.document.content).toBe('<p>Hello</p>')
      expect(result.signers).toHaveLength(1)
    })

    it('handles missing document', () => {
      const result = transformTemplate({ id: 1, name: 'T' })
      expect(result.document.content).toBe('')
      expect(result.document.fields).toEqual([])
    })
  })

  describe('transformTemplateById', () => {
    it('transforms get-by-id response', () => {
      const result = transformTemplateById({
        id: 1,
        name: 'Template',
        content: '<p>Content</p>',
        refModel: 'REQUEST',
        signers: [],
      })
      expect(result.document.content).toBe('<p>Content</p>')
    })

    it('returns null for null input', () => {
      expect(transformTemplateById(null)).toBeNull()
    })

    it('uses signerTabConfigs fields over document fields', () => {
      const result = transformTemplateById({
        id: 1,
        refModel: 'REQUEST',
        signers: [
          {
            type: 'ExternalUserSignerConfig',
            signerName: 'A',
            signingOrder: 1,
            signerTabConfigs: [{ pageNumber: 1, xPosition: 10, yPosition: 20 }],
          },
        ],
        fields: [{ id: 'old-field' }],
      })
      expect(result.document.fields.length).toBeGreaterThan(0)
      expect(result.document.fields[0].signerId).toBeDefined()
    })
  })

  describe('getRefModelForPayload', () => {
    it('converts uppercase to module name', () => {
      expect(getRefModelForPayload('REQUEST')).toBe('request')
      expect(getRefModelForPayload('SERVICE_CATALOG')).toBe('service_catalog')
      expect(getRefModelForPayload('CHANGE')).toBe('change')
    })

    it('handles lowercase/dashed input', () => {
      const result = getRefModelForPayload('custom-module')
      expect(result).toBe('custom-module')
    })

    it('handles null/undefined', () => {
      expect(getRefModelForPayload(null)).toBe('request')
    })
  })

  describe('transformSendSignatureRequestForServer', () => {
    it('transforms send request', () => {
      const result = transformSendSignatureRequestForServer({
        template: {
          document: { content: '<p>Doc</p>' },
          refModel: 'REQUEST',
          subject: 'Sign this',
          id: 1,
        },
        refId: 100,
        signers: [
          { type: 'ExternalUserSignerConfig', order: 1, name: 'J', email: 'j@t.com' },
        ],
      })
      expect(result.content).toBe('<p>Doc</p>')
      expect(result.refId).toBe(100)
      expect(result.signers).toHaveLength(1)
    })

    it('returns null when no template', () => {
      expect(transformSendSignatureRequestForServer({})).toBeNull()
    })

    it('returns data as-is for non-object input', () => {
      expect(transformSendSignatureRequestForServer(null)).toBeNull()
    })
  })

  describe('transformTemplateForServer', () => {
    it('transforms full template for server', () => {
      const result = transformTemplateForServer({
        id: 1,
        details: {
          name: 'Template',
          description: 'desc',
          providerId: 10,
          refModel: 'REQUEST',
          module: 'request',
          serviceCatalogId: 5,
        },
        document: { content: '<p>Hello</p>' },
        signers: [
          { type: 'ExternalUserSignerConfig', order: 1, name: 'J', email: 'j@t.com' },
        ],
        enabled: true,
        sequentialSend: true,
      })
      expect(result.id).toBe(1)
      expect(result.name).toBe('Template')
      expect(result.content).toBe('<p>Hello</p>')
      expect(result.signers).toHaveLength(1)
    })

    it('handles partial update (toggle enabled)', () => {
      const result = transformTemplateForServer({
        id: 1,
        enabled: false,
      })
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(false)
      expect(result).not.toHaveProperty('name')
    })
  })

  describe('transformTemplatePreview', () => {
    it('transforms template preview', () => {
      const result = transformTemplatePreview({
        templateConfigId: 1,
        name: 'Preview',
        content: '<p>Preview content</p>',
        refModel: 'REQUEST',
        refId: 100,
        subject: 'Subject',
      })
      expect(result.id).toBe(1)
      expect(result.document.content).toBe('<p>Preview content</p>')
      expect(result.module).toBe('request')
    })

    it('returns null for null input', () => {
      expect(transformTemplatePreview(null)).toBeNull()
    })
  })

  describe('transformSignatureRequest', () => {
    it('transforms signature request', () => {
      const result = transformSignatureRequest({
        id: 1,
        subject: 'Sign Doc',
        status: 'pending',
        createdAt: 1000,
        documentName: 'doc.pdf',
        signers: [{ name: 'John' }],
      })
      expect(result.id).toBe(1)
      expect(result.subject).toBe('Sign Doc')
      expect(result.status).toBe('pending')
      expect(result.signers).toHaveLength(1)
    })

    it('returns input as-is for null', () => {
      expect(transformSignatureRequest(null)).toBeNull()
    })

    it('falls back to name for subject', () => {
      const result = transformSignatureRequest({
        id: 1,
        name: 'FallbackName',
      })
      expect(result.subject).toBe('FallbackName')
    })
  })

  describe('transformProvider - edge cases', () => {
    it('handles empty integrationKey and rsaPrivateKey', () => {
      const result = transformProvider({
        id: 1,
        providerDetails: {
          userId: 'u1',
          accountId: 'a1',
          integrationKey: null,
          rsaPrivateKey: null,
        },
      })
      expect(result.integrationKey).toBe('')
      expect(result.rsaPrivateKey).toBe('')
    })
  })

  describe('transformProviderForServer - edge cases', () => {
    it('handles empty strings for integrationKey/rsaPrivateKey', () => {
      const result = transformProviderForServer({
        provider: 'docusign',
        integrationKey: null,
        rsaPrivateKey: null,
      })
      expect(result.providerDetails.integrationKey).toBe('')
      expect(result.providerDetails.rsaPrivateKey).toBe('')
    })

    it('handles missing provider', () => {
      const result = transformProviderForServer({})
      expect(result.providerDetails.type).toBe('')
    })
  })

  describe('buildFieldsFromSignerTabConfigs - edge cases', () => {
    it('uses signer.name when signerName property is absent', () => {
      const result = buildFieldsFromSignerTabConfigs([
        {
          id: 's1',
          name: 'Alice',
          signerTabConfigs: [{ pageNumber: 1, xPosition: 10, yPosition: 20 }],
        },
      ])
      expect(result[0].signerName).toBe('Alice')
    })

    it('uses tab.xPosition and yPosition when available', () => {
      const result = buildFieldsFromSignerTabConfigs([
        {
          id: 's1',
          name: 'A',
          signerTabConfigs: [{ pageNumber: 2, xPosition: 50, yPosition: 100 }],
        },
      ])
      expect(result[0].x).toBe(50)
      expect(result[0].y).toBe(100)
      expect(result[0].pageIndex).toBe(1)
    })

    it('handles signers with non-array signerTabConfigs', () => {
      const result = buildFieldsFromSignerTabConfigs([
        { id: 's1', name: 'A', signerTabConfigs: 'invalid' },
      ])
      expect(result).toEqual([])
    })
  })

  describe('getRefModelForPayload - additional cases', () => {
    it('handles PURCHASE module', () => {
      expect(getRefModelForPayload('PURCHASE')).toBe('purchase')
    })

    it('handles CONTRACT module', () => {
      expect(getRefModelForPayload('CONTRACT')).toBe('contract')
    })

    it('handles undefined input', () => {
      expect(getRefModelForPayload(undefined)).toBe('request')
    })
  })

  describe('uiSignerToApi - edge cases', () => {
    it('handles anchorString prop passthrough', () => {
      const result = uiSignerToApi({
        type: 'ExternalUserSignerConfig',
        order: 1,
        name: 'J',
        email: 'j@t.com',
        anchorString: 'My Signature Box',
      })
      // anchorString is passed through from uiSigner spread, not re-assigned
      expect(result.anchorString).toBe('My Signature Box')
    })

    it('defaults to ExternalUserSignerConfig when type is missing', () => {
      const result = uiSignerToApi({
        order: 1,
        name: 'J',
        email: 'j@t.com',
      })
      expect(result.signerName).toBe('J')
      expect(result.signerEmail).toBe('j@t.com')
    })
  })
})

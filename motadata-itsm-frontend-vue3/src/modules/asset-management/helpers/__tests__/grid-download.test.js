import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => (p ? `enc(${p})` : 'enc()')),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

import { resolveAttachmentPassword, buildGridDownloadPayload } from '../grid-download'

describe('grid-download helper', () => {
  describe('resolveAttachmentPassword', () => {
    it('returns empty string when protection disabled (CSV / toggle off)', () => {
      expect(resolveAttachmentPassword({ enabled: false, protectedPassword: 'secret' }, 'pref')).toBe(
        ''
      )
    })

    it('encrypts the user-supplied password when protection enabled', () => {
      expect(
        resolveAttachmentPassword({ enabled: true, protectedPassword: 'secret' }, 'pref')
      ).toBe('enc(secret)')
    })

    it('falls back to the preference password when none typed', () => {
      expect(resolveAttachmentPassword({ enabled: true, protectedPassword: '' }, 'pref')).toBe(
        'enc(pref)'
      )
    })
  })

  describe('buildGridDownloadPayload', () => {
    it('builds an ExportGridDataRest-shaped payload with ordered columns', () => {
      const payload = buildGridDownloadPayload({
        model: 'agent',
        data: { exportFormat: 'excel', enabled: false, protectedPassword: '' },
        columns: ['name', 'assetId', 'hostName'],
        quals: [{ a: 1 }],
        exportDisplayName: 'Agents',
        preferencePassword: 'pref',
      })

      expect(payload.model).toBe('agent')
      expect(payload.exportFormat).toBe('excel')
      expect(payload.exportDisplayName).toBe('Agents')
      expect(payload.columns).toEqual([
        { propKey: 'name', orderNumber: 1 },
        { propKey: 'assetId', orderNumber: 2 },
        { propKey: 'hostName', orderNumber: 3 },
      ])
      expect(payload.qualification).toEqual({ flat: [{ a: 1 }] })
      // CSV/disabled => no password
      expect(payload.attachmentPassword).toBe('')
    })

    it('attaches the encrypted password for protected Excel exports', () => {
      const payload = buildGridDownloadPayload({
        model: 'poller',
        data: { exportFormat: 'excel', enabled: true, protectedPassword: 'pw' },
        columns: ['name'],
        quals: [],
        exportDisplayName: 'DiscoveryPollers',
        preferencePassword: 'pref',
      })
      expect(payload.attachmentPassword).toBe('enc(pw)')
    })

    it('prefixes each column propKey with the supplied propKeyPrefix', () => {
      const payload = buildGridDownloadPayload({
        model: 'agent',
        data: { exportFormat: 'excel', enabled: false, protectedPassword: '' },
        columns: ['name', 'hostName'],
        quals: [],
        exportDisplayName: 'Agents',
        preferencePassword: 'pref',
        propKeyPrefix: 'agent.',
      })
      expect(payload.columns).toEqual([
        { propKey: 'agent.name', orderNumber: 1 },
        { propKey: 'agent.hostName', orderNumber: 2 },
      ])
    })

    it('skips the prefix for columns listed in unprefixedColumns', () => {
      const payload = buildGridDownloadPayload({
        model: 'agent',
        data: { exportFormat: 'excel', enabled: false, protectedPassword: '' },
        columns: ['name', 'agentAssetName', 'agentCiName', 'hostName'],
        quals: [],
        exportDisplayName: 'Agents',
        preferencePassword: 'pref',
        propKeyPrefix: 'agent.',
        unprefixedColumns: ['agentAssetName', 'agentCiName'],
      })
      expect(payload.columns).toEqual([
        { propKey: 'agent.name', orderNumber: 1 },
        { propKey: 'agentAssetName', orderNumber: 2 },
        { propKey: 'agentCiName', orderNumber: 3 },
        { propKey: 'agent.hostName', orderNumber: 4 },
      ])
    })

    it('attaches reportDetailRest when supplied and omits it otherwise', () => {
      const withDetail = buildGridDownloadPayload({
        model: 'agent',
        data: { exportFormat: 'excel', enabled: false },
        columns: ['name'],
        quals: [],
        exportDisplayName: 'Agents',
        preferencePassword: 'pref',
        reportDetailRest: {
          type: 'AgentReportDetailRest',
          agentType: 'agent',
          definedPropertyType: 'discovery_agent',
        },
      })
      expect(withDetail.reportDetailRest).toEqual({
        type: 'AgentReportDetailRest',
        agentType: 'agent',
        definedPropertyType: 'discovery_agent',
      })

      const withoutDetail = buildGridDownloadPayload({
        model: 'poller',
        data: { exportFormat: 'excel', enabled: false },
        columns: ['name'],
        quals: [],
        exportDisplayName: 'DiscoveryPollers',
        preferencePassword: 'pref',
      })
      expect('reportDetailRest' in withoutDetail).toBe(false)
    })

    it('prefixes property-operand keys inside the qualification with propKeyPrefix', () => {
      const qual = {
        type: 'RelationalQualificationRest',
        leftOperand: { type: 'PropertyOperandRest', key: 'ipAddress' },
        operator: 'in_case_insensitive',
        rightOperand: {
          type: 'ValueOperandRest',
          value: { type: 'ListStringValueRest', value: ['10.20.40.50'] },
        },
      }
      const payload = buildGridDownloadPayload({
        model: 'poller',
        data: { exportFormat: 'csv', enabled: false },
        columns: ['name'],
        quals: [qual],
        exportDisplayName: 'DiscoveryPollers',
        preferencePassword: 'pref',
        propKeyPrefix: 'poller.',
      })
      // buildFlatQualificationStructure is mocked to echo the quals under `flat`
      expect(payload.qualification.flat[0].leftOperand.key).toBe('poller.ipAddress')
      // value operands are untouched
      expect(payload.qualification.flat[0].rightOperand).toEqual(qual.rightOperand)
      // original qual object is not mutated
      expect(qual.leftOperand.key).toBe('ipAddress')
    })

    it('prefixes keys in nested binary quals and skips already-prefixed keys', () => {
      const quals = [
        {
          type: 'BinaryQualificationRest',
          operator: 'and',
          leftQual: {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'name' },
          },
          rightQual: {
            type: 'RelationalQualificationRest',
            leftOperand: { type: 'PropertyOperandRest', key: 'agent.osName' },
          },
        },
      ]
      const payload = buildGridDownloadPayload({
        model: 'agent',
        data: { exportFormat: 'csv', enabled: false },
        columns: ['name'],
        quals,
        exportDisplayName: 'Agents',
        preferencePassword: 'pref',
        propKeyPrefix: 'agent.',
      })
      const flat = payload.qualification.flat[0]
      expect(flat.leftQual.leftOperand.key).toBe('agent.name')
      expect(flat.rightQual.leftOperand.key).toBe('agent.osName')
    })

    it('omits qualification when there are no active filter quals', () => {
      const payload = buildGridDownloadPayload({
        model: 'agent',
        data: { exportFormat: 'csv', enabled: false },
        columns: ['name'],
        quals: [],
        exportDisplayName: 'Agents',
        preferencePassword: 'pref',
      })
      expect(payload.qualification).toBeUndefined()
    })
  })
})

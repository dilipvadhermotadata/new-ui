import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))

const availableModules = ref(['problem'])
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    assetStatus: {
      value: [
        { key: 1, runSla: true },
        { key: 2, runSla: false },
      ],
    },
    cmdbStatus: { value: [{ key: 5, runSla: true }] },
  }),
}))

vi.mock('@/utils/due-by', () => ({
  isOverDue: (value) => value === 'late',
}))

vi.mock('@/constants', () => ({
  default: { CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware', PROBLEM: 'problem' },
}))

import { useSystemTagPills } from '../useSystemTagPills'

const keys = (resource, moduleName = 'asset_hardware', options = {}) =>
  useSystemTagPills(resource, moduleName, options).tags.value.map((tag) => tag.key)

describe('useSystemTagPills (asset)', () => {
  it('returns nothing for a clean record', () => {
    expect(keys({})).toEqual([])
  })

  it('maps the record flags in header order', () => {
    expect(
      keys({
        spam: true,
        vipRequest: true,
        varianceDetected: true,
        knownError: 'true',
        identifiedAsProblem: true,
        approvalStatus: 'pending',
        checkerApprovalStatus: 'approved',
        excludedFromScan: true,
        exemptSwProhibit: true,
        slaViolated: true,
        responseDueViolated: true,
        assetCondition: 'faulty',
      })
    ).toEqual([
      'spam',
      'vip',
      'variance_detected',
      'known_error',
      'identified_as_problem',
      'approval',
      'checker_approval',
      'excluded_from_scan',
      'prohibited_softwares_allowed',
      'sla',
      'first_response',
      'faulty',
    ])
  })

  it('spam is closable only while editable and asks before closing', () => {
    const editable = useSystemTagPills({ spam: true }, 'asset_hardware').tags.value[0]
    expect(editable.closable).toBe(true)
    expect(editable.confirmMessage).toContain('confirm_remove_item')
    const locked = useSystemTagPills({ spam: true }, 'asset_hardware', { disabled: true }).tags
      .value[0]
    expect(locked.closable).toBe(false)
  })

  it('hides identified-as-problem without the problem module', () => {
    availableModules.value = []
    expect(keys({ identifiedAsProblem: true })).toEqual([])
    availableModules.value = ['problem']
  })

  it('uses the CI approval status for CMDB and never the checker status', () => {
    expect(
      keys(
        { approvalStatus: 'pending', ciApprovalStatus: 'rejected', checkerApprovalStatus: 'x' },
        'cmdb'
      )
    ).toEqual(['approval'])
    const tag = useSystemTagPills({ ciApprovalStatus: 'rejected' }, 'cmdb').tags.value[0]
    expect(tag.tone).toBe('danger')
    expect(tag.label).toBe('approval: rejected')
  })

  it('scopes scan/prohibit flags to hardware and CMDB', () => {
    expect(keys({ excludedFromScan: true, exemptSwProhibit: true }, 'asset_software')).toEqual([])
    expect(keys({ excludedFromScan: true, exemptSwProhibit: true }, 'cmdb')).toEqual([
      'excluded_from_scan',
    ])
  })

  it('maps the EOSL status to a tone', () => {
    const tag = useSystemTagPills({}, 'asset_hardware', {
      eoslData: { eoslStatus: 'End_Of_Life' },
    }).tags.value[0]
    expect(tag).toMatchObject({ key: 'eosl', label: 'end_of_life', tone: 'danger' })
  })

  it('flags overdue only while the status runs the SLA clock', () => {
    expect(keys({ statusId: 1, dueBy: 'late', responseDue: 'late', firstResponseTime: 0 })).toEqual(
      ['overdue', 'first_response_overdue']
    )
    expect(keys({ statusId: 2, dueBy: 'late', responseDue: 'late', firstResponseTime: 0 })).toEqual(
      []
    )
  })

  it('does not flag a first response that already happened on time', () => {
    expect(keys({ statusId: 1, responseDue: 'late', firstResponseTime: 1 })).toEqual([])
  })

  it('reacts to a resource getter', () => {
    const resource = ref({})
    const { tags } = useSystemTagPills(() => resource.value, 'asset_hardware')
    expect(tags.value).toEqual([])
    resource.value = { varianceDetected: true }
    expect(tags.value.map((t) => t.key)).toEqual(['variance_detected'])
  })
})

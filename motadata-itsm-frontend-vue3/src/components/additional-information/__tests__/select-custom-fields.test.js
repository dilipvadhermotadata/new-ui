/**
 * Test type: Unit
 * Covers: components/additional-information/select-custom-fields.js — the one field
 * selection both the additional-information form and the sidebar card header use.
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (fields, user) =>
    fields.filter((f) => !f.requesterGroups?.length || f.requesterGroups.includes(user.group)),
}))

import { selectCustomFields } from '../select-custom-fields'

const field = (id, extra = {}) => ({ id, attributes: {}, ...extra })

describe('selectCustomFields', () => {
  it('request: technicians get every non-system, non-api field', () => {
    const getter = vi.fn(() => [field(1), field(2, { useOnPortal: true })])
    const fields = selectCustomFields({
      moduleName: 'request',
      fieldsGetter: getter,
      isPortal: false,
    })
    expect(getter).toHaveBeenCalledWith({ exclude: ['system', 'api'] })
    expect(fields.map((f) => f.id)).toEqual([1, 2])
  })

  it('request: requesters get portal fields their group may see; approvals skip the group check', () => {
    const getter = () => [
      field(1),
      field(2, { useOnPortal: true }),
      field(3, { useOnPortal: true, requesterGroups: [9] }),
    ]
    const user = { group: 1 }
    const requester = selectCustomFields({
      moduleName: 'request',
      fieldsGetter: getter,
      isPortal: true,
      user,
    })
    expect(requester.map((f) => f.id)).toEqual([2])
    const approver = selectCustomFields({
      moduleName: 'request',
      fieldsGetter: getter,
      isPortal: true,
      user,
      isApproval: true,
    })
    expect(approver.map((f) => f.id)).toEqual([2, 3])
  })

  it('purchase: drops cost fields', () => {
    const getter = () => [field(1, { attributes: { costField: 'true' } }), field(2)]
    const fields = selectCustomFields({
      moduleName: 'purchase',
      fieldsGetter: getter,
      isPortal: false,
    })
    expect(fields.map((f) => f.id)).toEqual([2])
  })

  it('change: one stage by default, every stage for the card header', () => {
    const getter = vi.fn(() => [])
    selectCustomFields({
      moduleName: 'change',
      fieldsGetter: getter,
      isPortal: false,
      stage: 'planning',
    })
    expect(getter).toHaveBeenLastCalledWith({ stages: ['planning'], exclude: ['system'] })
    selectCustomFields({
      moduleName: 'change',
      fieldsGetter: getter,
      isPortal: false,
      allStages: true,
    })
    expect(getter).toHaveBeenLastCalledWith({ exclude: ['system'] })
  })

  it('asset movement: only fields for the record movement type', () => {
    const getter = () => [
      field(1, { attributes: { movementType: ['asset_transfer'] } }),
      field(2, { attributes: { movementType: ['asset_repair'] } }),
    ]
    const fields = selectCustomFields({
      moduleName: 'asset_movement',
      fieldsGetter: getter,
      isPortal: false,
      resource: { movementType: 'asset_repair' },
    })
    expect(fields.map((f) => f.id)).toEqual([2])
  })

  it('other modules: the getter as is', () => {
    const getter = vi.fn(() => [field(1)])
    expect(
      selectCustomFields({ moduleName: 'problem', fieldsGetter: getter, isPortal: false })
    ).toHaveLength(1)
    expect(getter).toHaveBeenCalledWith()
  })
})

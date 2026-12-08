import { describe, it, expect } from 'vitest'

import { isWorklogAddAllowed } from '../worklog-access'

const TECHNICIAN = { id: 7, userType: 'technician', groups: [10] }
const REQUESTER = { id: 8, userType: 'requester', requesterRoles: [1], requesterGroupId: [20] }
const TICKET = { technicianId: 7, groupId: 10 }

describe('isWorklogAddAllowed', () => {
  it('defaults to denying when called with no arguments', () => {
    expect(isWorklogAddAllowed()).toBe(false)
  })

  it('denies when no rule is configured', () => {
    expect(isWorklogAddAllowed({ allowedWorklogAccess: '' }, TICKET, TECHNICIAN)).toBe(false)
  })

  it('denies an unrecognised rule rather than falling open', () => {
    expect(isWorklogAddAllowed({ allowedWorklogAccess: 'nonsense' }, TICKET, TECHNICIAN)).toBe(
      false
    )
  })

  it('short-circuits to allowed for task worklogs, whatever the rule says', () => {
    const rules = { isAllowedWorklogAccessForTask: true, allowedWorklogAccess: 'technicianId' }
    expect(isWorklogAddAllowed(rules, { technicianId: 999 }, TECHNICIAN)).toBe(true)
  })

  describe('technicianId — the assignee only', () => {
    const rules = { allowedWorklogAccess: 'technicianId' }

    it('allows the assignee', () => {
      expect(isWorklogAddAllowed(rules, TICKET, TECHNICIAN)).toBe(true)
    })

    it('denies a technician who is not the assignee', () => {
      expect(isWorklogAddAllowed(rules, { technicianId: 99 }, TECHNICIAN)).toBe(false)
    })

    // technicianId 0 is "unassigned", not "assigned to user 0".
    it('denies on an unassigned ticket', () => {
      expect(isWorklogAddAllowed(rules, { technicianId: 0 }, { ...TECHNICIAN, id: 0 })).toBe(false)
    })
  })

  describe('groupId — members of the ticket group', () => {
    const rules = { allowedWorklogAccess: 'groupId' }

    it('allows a member via technician groups', () => {
      expect(isWorklogAddAllowed(rules, TICKET, TECHNICIAN)).toBe(true)
    })

    it('allows a member via requester groups', () => {
      expect(isWorklogAddAllowed(rules, { groupId: 20 }, REQUESTER)).toBe(true)
    })

    it('denies a user outside the ticket group', () => {
      expect(isWorklogAddAllowed(rules, { groupId: 99 }, TECHNICIAN)).toBe(false)
    })

    it('denies on a ticket with no group', () => {
      expect(isWorklogAddAllowed(rules, { groupId: 0 }, TECHNICIAN)).toBe(false)
    })
  })

  describe('all_technician', () => {
    const rules = { allowedWorklogAccess: 'all_technician' }

    it('allows any technician, assignee or not', () => {
      expect(isWorklogAddAllowed(rules, { technicianId: 99 }, TECHNICIAN)).toBe(true)
    })

    it('denies a requester', () => {
      expect(isWorklogAddAllowed(rules, TICKET, REQUESTER)).toBe(false)
    })
  })

  describe('all_requesters', () => {
    const rules = { allowedWorklogAccess: 'all_requesters' }

    it('allows a user holding requester roles', () => {
      expect(isWorklogAddAllowed(rules, TICKET, REQUESTER)).toBe(true)
    })

    it('denies a technician with no requester roles', () => {
      expect(isWorklogAddAllowed(rules, TICKET, TECHNICIAN)).toBe(false)
    })

    it('denies a requester whose roles list is empty', () => {
      expect(isWorklogAddAllowed(rules, TICKET, { ...REQUESTER, requesterRoles: [] })).toBe(false)
    })
  })

  describe('all_users', () => {
    const rules = { allowedWorklogAccess: 'all_users' }

    it('allows a technician', () => {
      expect(isWorklogAddAllowed(rules, TICKET, TECHNICIAN)).toBe(true)
    })

    it('allows a requester', () => {
      expect(isWorklogAddAllowed(rules, TICKET, REQUESTER)).toBe(true)
    })

    it('denies a user who is neither', () => {
      expect(isWorklogAddAllowed(rules, TICKET, { id: 9 })).toBe(false)
    })
  })

  describe('technician_or_technician_group', () => {
    const rules = { allowedWorklogAccess: 'technician_or_technician_group' }

    it('allows the assignee even when not in the ticket group', () => {
      expect(isWorklogAddAllowed(rules, { technicianId: 7, groupId: 99 }, TECHNICIAN)).toBe(true)
    })

    it('allows a group member who is not the assignee', () => {
      expect(isWorklogAddAllowed(rules, { technicianId: 99, groupId: 10 }, TECHNICIAN)).toBe(true)
    })

    it('denies a technician who is neither', () => {
      expect(isWorklogAddAllowed(rules, { technicianId: 99, groupId: 99 }, TECHNICIAN)).toBe(false)
    })
  })
})

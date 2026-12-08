import { describe, it, expect } from 'vitest'
import { transformAccessScope, transformAccessScopeForServer } from '../access-scope'

const SCOPE = {
  name: 'Ops',
  description: 'Ops scope',
  modules: [{ moduleName: 'request', viewAccessType: 'all', updateAccessType: 'all' }],
}

describe('transformAccessScope', () => {
  it('reads the holder ids, technicians from userIds, and counts them', () => {
    const scope = transformAccessScope({ id: 5, userIds: [1, 2], technicianGroupIds: [7] })

    expect(scope).toMatchObject({
      technicianIds: [1, 2],
      technicianGroupIds: [7],
      technicianCount: 2,
      groupCount: 1,
    })
  })

  // Until the backend with holder ids is deployed, the list still gets the counts it sent before.
  it('falls back to the counts an older server sends when it sends no ids', () => {
    expect(transformAccessScope({ id: 5, technicianCount: 3, groupCount: 1 })).toMatchObject({
      technicianCount: 3,
      groupCount: 1,
    })
  })

  it('counts the ids when they are sent, even if they are empty', () => {
    expect(
      transformAccessScope({ id: 5, userIds: [], technicianGroupIds: [], technicianCount: 3 })
    ).toMatchObject({ technicianCount: 0, groupCount: 0 })
  })

  it('reads a scope with no holders as empty lists and zero counts', () => {
    expect(transformAccessScope({ id: 5 })).toMatchObject({
      technicianIds: [],
      technicianGroupIds: [],
      technicianCount: 0,
      groupCount: 0,
    })
  })
})

describe('transformAccessScopeForServer', () => {
  // The holders ride on the scope's own create/update, technicians as userIds.
  it('sends the holders it is given with the scope', () => {
    const body = transformAccessScopeForServer(SCOPE, {
      technicianIds: [1, 2],
      technicianGroupIds: [7],
    })

    expect(body.userIds).toEqual([1, 2])
    expect(body.technicianGroupIds).toEqual([7])
    expect(body).not.toHaveProperty('technicianIds')
  })

  it('sends emptied lists as empty, so the server clears them', () => {
    const body = transformAccessScopeForServer(SCOPE, { technicianIds: [], technicianGroupIds: [] })

    expect(body.userIds).toEqual([])
    expect(body.technicianGroupIds).toEqual([])
  })

  // Left out, the server keeps the holders: a save without them must not wipe them.
  it('leaves the holders out when none are given', () => {
    const body = transformAccessScopeForServer(SCOPE)

    expect(body).not.toHaveProperty('userIds')
    expect(body).not.toHaveProperty('technicianGroupIds')
  })

  // The form's payload carries the ids the scope was read with; only the holders argument counts.
  it('ignores holder ids carried in the form data', () => {
    const body = transformAccessScopeForServer({
      ...SCOPE,
      technicianIds: [9],
      technicianGroupIds: [8],
    })

    expect(body).not.toHaveProperty('userIds')
    expect(body).not.toHaveProperty('technicianGroupIds')
  })

  it('still sends the configuration', () => {
    const body = transformAccessScopeForServer(SCOPE, {
      technicianIds: [1],
      technicianGroupIds: [],
    })

    expect(body).toMatchObject({ name: 'Ops', description: 'Ops scope', enabled: true })
    expect(body.moduleAccessEntries[0].model).toBe('request')
  })
})

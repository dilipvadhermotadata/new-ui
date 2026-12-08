import { describe, it, expect } from 'vitest'
import actionKeyMap from '../action-key-map.json'

// ACT_007 (TFS-42626): the "Add Tasks" workflow action is exposed under the Hardware Asset,
// Non-IT Asset and CMDB action groups. Consumables is intentionally excluded (it is not a
// workflow module/action group) and Software Asset is out of Task scope.
describe('action-key-map.json — add_task groups (ACT_007)', () => {
  const actions = actionKeyMap.actions

  it.each(['asset_hardware', 'asset_non_it', 'cmdb'])(
    'exposes add_task under the %s action group',
    (group) => {
      expect(actions[group]).toContain('add_task')
    }
  )

  it('does NOT expose add_task under asset_software (out of Task scope)', () => {
    expect(actions.asset_software).toBeDefined()
    expect(actions.asset_software).not.toContain('add_task')
  })

  it('has no asset_consumable action group (Consumables intentionally excluded)', () => {
    expect(actions.asset_consumable).toBeUndefined()
  })
})

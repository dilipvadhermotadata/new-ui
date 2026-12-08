import { describe, it, expect } from 'vitest'
import { NODE_TYPES, selectedNodeFrom } from '../asset-graph.js'

const nodeData = {
  resourceId: 74852,
  model: 'asset_software',
  label: 'Microsoft Office',
  subLabel: 'AST-74853',
  colour: 'red',
}

describe('selectedNodeFrom', () => {
  it('takes the names and asset type from the relation the node was drawn from', () => {
    const relation = { name: 'AST-74853', displayName: 'Microsoft Office 2021', assetTypeId: 12 }
    expect(selectedNodeFrom(nodeData, relation)).toEqual({
      resourceId: 74852,
      model: 'asset_software',
      name: 'AST-74853',
      displayName: 'Microsoft Office 2021',
      assetTypeId: 12,
      colourCode: 'red',
    })
  })

  it('falls back to the graph labels when the relation is not cached', () => {
    expect(selectedNodeFrom(nodeData)).toMatchObject({
      name: 'AST-74853',
      displayName: 'Microsoft Office',
      assetTypeId: undefined,
    })
  })
})

describe('NODE_TYPES', () => {
  it("names the server's 'user' model so technician and requester nodes get a type", () => {
    expect(NODE_TYPES.find((n) => n.id === 'user')).toEqual({ id: 'user', labelKey: 'user' })
  })
})

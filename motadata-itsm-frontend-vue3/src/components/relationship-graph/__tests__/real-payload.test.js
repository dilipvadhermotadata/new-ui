import { describe, it, expect } from 'vitest'

import { buildGraph, nodeKey } from '../radial-layout.js'

// Trimmed from a real assetrelationship?treeview=true response, post-transformRelation().
const t = (over) => ({
  id: over.relationshipId,
  resourceId: over.destinationId,
  model: over.destinationModel,
  name: over.destinationName,
  displayName: over.assetDisplayName,
  relation: over.relationshipName,
  arrowInward: over.towardsAsked,
  colourCode: over.colourCode ?? '',
  assetIconName: over.assetIconName,
  children: over.children || [],
})

const source = { id: 1958, model: 'cmdb', name: 'CI-968', displayName: 'Test CI 02' }

const AST_6831 = {
  relationshipId: 1072,
  destinationId: 1950,
  destinationModel: 'asset_hardware',
  destinationName: 'AST-6831',
  assetDisplayName: 'DB - PO-2603-120_1',
  relationshipName: 'Depends On',
  towardsAsked: false,
  assetIconName: 'hardwareIcon',
}

const tree = [
  t({
    relationshipId: 1070,
    destinationId: 1957,
    destinationModel: 'cmdb',
    destinationName: 'CI-968',
    assetDisplayName: 'Test CI 01',
    relationshipName: 'Uses',
    towardsAsked: false,
    assetIconName: 'applicationserviceIcon',
    children: [t(AST_6831)],
  }),
  // The same destination again, under the centre this time — a real duplicate.
  t({ ...AST_6831, relationshipId: 1071 }),
  t({
    relationshipId: 1073,
    destinationId: 155,
    destinationModel: 'user',
    destinationName: 'vaibhav prajapati',
    assetDisplayName: null,
    relationshipName: 'Runs On',
    towardsAsked: false,
    assetIconName: null, // users carry no asset icon
    children: [
      t({
        relationshipId: 875,
        destinationId: 1429,
        destinationModel: 'cmdb',
        destinationName: 'CI-228',
        assetDisplayName: 'k11',
        relationshipName: 'Used By',
        towardsAsked: false,
        assetIconName: 'hardwareIcon',
        children: [
          t({
            relationshipId: 881,
            destinationId: 726,
            destinationModel: 'asset_hardware',
            destinationName: 'NWAST-6144',
            assetDisplayName: 'cisco2960 Switch',
            relationshipName: 'Users',
            towardsAsked: false,
            assetIconName: 'switchIcon',
            colourCode: '#f04e3e', // flagged
          }),
        ],
      }),
    ],
  }),
]

const build = (expanded = []) => buildGraph({ source, tree, expandedIds: new Set(expanded) })

describe('radial-layout with the real assetrelationship payload', () => {
  it('renders the centre plus its three direct relations', () => {
    expect(build().nodes).toHaveLength(4)
  })

  it('keys a node by destination, not by relationship', () => {
    expect(nodeKey({ model: 'asset_hardware', resourceId: 1950 })).toBe('asset_hardware:1950')
  })

  it('collapses AST-6831 into one node though it appears twice in the payload', () => {
    const g = build(['cmdb:1957'])
    expect(g.nodes.filter((n) => n.id === 'asset_hardware:1950')).toHaveLength(1)
  })

  it('still draws both relationships to that duplicated node', () => {
    const g = build(['cmdb:1957'])
    expect(g.edges.filter((e) => e.data.to === 'asset_hardware:1950')).toHaveLength(2)
  })

  it('carries the real relation vocabulary onto edges', () => {
    expect(
      build()
        .edges.map((e) => e.label)
        .sort()
    ).toEqual(['Depends On', 'Runs On', 'Uses'])
  })

  it('keeps a user node addressable even though assetIconName is null', () => {
    const n = build().nodes.find((x) => x.id === 'user:155')
    expect(n).toBeDefined()
    expect(n.data.icon).toBeNull()
  })

  it('falls back to name when assetDisplayName is null', () => {
    expect(build().nodes.find((x) => x.id === 'user:155').data.label).toBe('vaibhav prajapati')
  })

  it('treats an empty colourCode as "not flagged"', () => {
    expect(build().nodes.find((x) => x.id === 'user:155').data.colour).toBeFalsy()
  })

  it('surfaces a real #f04e3e colourCode as a flag', () => {
    const g = build(['user:155', 'cmdb:1429'])
    expect(g.nodes.find((x) => x.id === 'asset_hardware:726').data.colour).toBe('#f04e3e')
  })

  it('reaches depth 3 of the payload purely by expanding, with no extra fetch', () => {
    const ids = build(['user:155', 'cmdb:1429']).nodes.map((n) => n.id)
    expect(ids).toContain('cmdb:1429')
    expect(ids).toContain('asset_hardware:726')
  })

  it('hides deep branches until their parent is expanded', () => {
    expect(build().nodes.map((n) => n.id)).not.toContain('cmdb:1429')
  })

  it('counts children for the badge from the payload itself', () => {
    expect(build().nodes.find((n) => n.id === 'user:155').data.count).toBe(1)
  })
})

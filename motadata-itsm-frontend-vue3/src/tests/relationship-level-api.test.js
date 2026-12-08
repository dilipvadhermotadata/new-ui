import { describe, it, expect, vi, beforeEach } from 'vitest'

// The component specs mock this module out, so without this file the request
// body, the URL and the keyed-response parsing are never exercised at all.
const posts = []
let nextResponse = {}

vi.mock('@api', () => ({
  default: {
    post: vi.fn((url, body, config) => {
      posts.push({ url, body, config })
      return Promise.resolve(nextResponse)
    }),
    get: vi.fn(() => Promise.resolve({})),
  },
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

const { isPortalLogin } = await import('@utils/auth')
const { getAssetRelationshipsAsLevelApi } = await import('@/modules/asset/asset-api')

// Shaped exactly like the live response: a map keyed by requested id, each
// entry the same envelope the old single-node call returned.
const row = (relationshipId, sourceId, destinationId, name, relation) => ({
  relationshipId,
  sourceId,
  sourceModel: 'asset_hardware',
  destinationId,
  destinationModel: 'asset_hardware',
  destinationName: name,
  relationshipName: relation,
  towardsAsked: false,
  assetIconName: 'laptop',
  relationList: null,
})

const envelope = (mainNodeId, rows) => ({
  colourCode: null,
  mainNodeId,
  mainNodeModel: 'asset_hardware',
  assetLinkNodeRest: rows,
})

describe('getAssetRelationshipsAsLevelApi', () => {
  beforeEach(() => {
    posts.length = 0
    nextResponse = {}
    isPortalLogin.mockReturnValue(false)
  })

  it('POSTs objectIds to the bulk endpoint', async () => {
    nextResponse = { 1: envelope(1, []) }

    await getAssetRelationshipsAsLevelApi('asset_hardware', [1], 'asset')

    expect(posts).toHaveLength(1)
    expect(posts[0].url).toBe('/asset/bulk/assetrelationship/asset_hardware')
    expect(posts[0].body).toEqual({ objectIds: [1] })
  })

  it('accepts a bare id as a batch of one', async () => {
    nextResponse = { 7: envelope(7, []) }

    await getAssetRelationshipsAsLevelApi('cmdb', 7, 'cmdb')

    expect(posts[0].url).toBe('/cmdb/bulk/assetrelationship/cmdb')
    expect(posts[0].body).toEqual({ objectIds: [7] })
  })

  it('POSTs to the /cportal twin on the support portal', async () => {
    isPortalLogin.mockReturnValue(true)
    nextResponse = { 1: envelope(1, []) }

    await getAssetRelationshipsAsLevelApi('asset_hardware', [1], 'asset')

    expect(posts[0].url).toBe('/cportal/asset/bulk/assetrelationship/asset_hardware')
  })

  it('never sends treeview — omitting it is what returns a flat list', async () => {
    nextResponse = { 1: envelope(1, []) }

    await getAssetRelationshipsAsLevelApi('asset_hardware', [1], 'asset')

    expect(JSON.stringify(posts[0])).not.toContain('treeview')
  })

  it('parses a single-id response and applies the relation transform', async () => {
    nextResponse = {
      1: envelope(1, [row(1, 1, 2, 'AST-2', 'Depends On'), row(2, 1, 3, 'AST-3', 'Send Data to')]),
    }

    const { relationsById, sourceDataById, missing } = await getAssetRelationshipsAsLevelApi(
      'asset_hardware',
      [1],
      'asset'
    )

    expect(missing).toEqual([])
    expect(relationsById[1].map((r) => r.resourceId)).toEqual([2, 3])
    expect(relationsById[1].map((r) => r.relation)).toEqual(['Depends On', 'Send Data to'])
    expect(relationsById[1][0].id).toBe(1)
    expect(relationsById[1][0].model).toBe('asset_hardware')
    expect(relationsById[1][0].name).toBe('AST-2')
    // the envelope is kept — the root node needs colourCode / mainNodeId
    expect(sourceDataById[1]).toMatchObject({ mainNodeId: 1 })
    expect(sourceDataById[1].assetLinkNodeRest).toBeUndefined()
  })

  it('splits a batched response per requested node', async () => {
    nextResponse = {
      2: envelope(2, [row(10, 2, 1, 'AST-1', 'Used By')]),
      3: envelope(3, [
        row(11, 3, 5, 'AST-5', 'Connected to'),
        row(12, 3, 6, 'AST-6', 'Connected to'),
      ]),
      15: envelope(15, []),
    }

    const { relationsById, missing } = await getAssetRelationshipsAsLevelApi(
      'asset_hardware',
      [2, 3, 15],
      'asset'
    )

    expect(missing).toEqual([])
    expect(relationsById[2].map((r) => r.resourceId)).toEqual([1])
    expect(relationsById[3].map((r) => r.resourceId)).toEqual([5, 6])
    expect(relationsById[15]).toEqual([])
  })

  it('reports an id the server did not answer for, rather than calling it empty', async () => {
    // An id reported as empty would be marked a leaf for good; missing must
    // stay distinguishable so the caller can retry it.
    nextResponse = { 2: envelope(2, []) }

    const { relationsById, missing } = await getAssetRelationshipsAsLevelApi(
      'asset_hardware',
      [2, 999],
      'asset'
    )

    expect(missing).toEqual([999])
    expect(relationsById[999]).toBeUndefined()
    expect(relationsById[2]).toEqual([])
  })

  it('survives an empty body without inventing relations', async () => {
    nextResponse = null

    const { relationsById, missing } = await getAssetRelationshipsAsLevelApi(
      'asset_hardware',
      [1, 2],
      'asset'
    )

    expect(missing).toEqual([1, 2])
    expect(relationsById).toEqual({})
  })

  it('carries the inverse direction through', async () => {
    nextResponse = {
      1: envelope(1, [{ ...row(3, 1, 4, 'AST-4', 'Used By'), towardsAsked: true }]),
    }

    const { relationsById } = await getAssetRelationshipsAsLevelApi('asset_hardware', [1], 'asset')

    expect(relationsById[1][0].arrowInward).toBe(true)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

import { getLeaveTypeApi } from '../api.js'

describe('Leave Type API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /leavetype/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getLeaveTypeApi()
    expect(Api.post).toHaveBeenCalledWith(
      '/leavetype/search/byqual',
      {},
      expect.objectContaining({ notify: false })
    )
  })

  it('includes archived=true in params when archived is true', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getLeaveTypeApi(true)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).toMatchObject({ archived: true })
  })

  it('does not include archived param when archived is false', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getLeaveTypeApi(false)
    const config = Api.post.mock.calls[0][2]
    expect(config.params).not.toHaveProperty('archived')
  })

  it('returns empty array when objectList is missing', async () => {
    Api.post.mockResolvedValueOnce({})
    const result = await getLeaveTypeApi()
    expect(result).toEqual([])
  })

  it('maps objectList to option format', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 1, name: 'Sick Leave', removed: false, colourCode: '#abc', disabled: false }],
    })
    const result = await getLeaveTypeApi()
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      key: 1,
      id: 1,
      value: 1,
      text: 'Sick Leave',
      label: 'Sick Leave',
      archived: false,
      color: '#abc',
      disabled: false,
    })
  })
})

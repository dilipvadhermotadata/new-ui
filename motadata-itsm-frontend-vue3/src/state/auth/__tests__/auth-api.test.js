import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@/api/client.js'

// setup.js already mocks @/api/client.js globally.
// This test demonstrates how to control mock responses per-test.

describe('API Client Mock', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('get is mocked and returns empty object by default', async () => {
    const result = await Api.get('/test-endpoint')
    expect(result).toEqual({})
    expect(Api.get).toHaveBeenCalledWith('/test-endpoint')
  })

  it('can override mock return value for a specific test', async () => {
    const mockData = { objectList: [{ id: 1, name: 'Item 1' }], totalCount: 1 }
    Api.get.mockResolvedValueOnce(mockData)

    const result = await Api.get('/api/tickets')
    expect(result).toEqual(mockData)
    expect(result.objectList).toHaveLength(1)
  })

  it('can simulate API error', async () => {
    Api.post.mockRejectedValueOnce(new Error('Network Error'))

    await expect(Api.post('/api/tickets', {})).rejects.toThrow('Network Error')
  })

  it('tracks call count across operations', async () => {
    await Api.get('/endpoint1')
    await Api.get('/endpoint2')
    await Api.post('/endpoint3', { data: true })

    expect(Api.get).toHaveBeenCalledTimes(2)
    expect(Api.post).toHaveBeenCalledTimes(1)
  })
})

import { describe, it, expect, vi, beforeEach } from 'vitest'

const apiPost = vi.hoisted(() => vi.fn())
const apiGet = vi.hoisted(() => vi.fn())

vi.mock('@/api', () => ({ default: { post: apiPost, get: apiGet } }))

import { recordModuleUsageApi, getFrequentlyUsedModulesApi } from '../api'

beforeEach(() => {
  vi.clearAllMocks()
  apiPost.mockResolvedValue({})
  apiGet.mockResolvedValue([])
})

describe('recordModuleUsageApi', () => {
  it('posts the module key', async () => {
    await recordModuleUsageApi('admin.users')
    expect(apiPost).toHaveBeenCalledWith(
      '/module-usage',
      { moduleKey: 'admin.users' },
      {
        notify: false,
      }
    )
  })

  it('sends silently, so tracking never raises a toast', async () => {
    await recordModuleUsageApi('admin.users')
    expect(apiPost.mock.calls[0][2]).toEqual({ notify: false })
  })

  it('resolves with nothing on success', async () => {
    await expect(recordModuleUsageApi('admin.users')).resolves.toBeUndefined()
  })

  // Tracking must never break a navigation, so a failure is swallowed.
  it('resolves rather than rejecting when the request fails', async () => {
    apiPost.mockRejectedValue(new Error('network down'))
    await expect(recordModuleUsageApi('admin.users')).resolves.toBeUndefined()
  })

  it.each([
    [undefined, 'undefined'],
    [null, 'null'],
    ['', 'an empty key'],
  ])('skips the request for %s (%s)', async (key) => {
    await expect(recordModuleUsageApi(key)).resolves.toBeUndefined()
    expect(apiPost).not.toHaveBeenCalled()
  })
})

describe('getFrequentlyUsedModulesApi', () => {
  it('requests the ranked list', async () => {
    await getFrequentlyUsedModulesApi()
    expect(apiGet).toHaveBeenCalledWith('/module-usage/frequent', {
      params: { limit: 3 },
      notify: false,
    })
  })

  it('defaults to three modules', async () => {
    await getFrequentlyUsedModulesApi()
    expect(apiGet.mock.calls[0][1].params.limit).toBe(3)
  })

  it('honours an explicit limit', async () => {
    await getFrequentlyUsedModulesApi(8)
    expect(apiGet.mock.calls[0][1].params.limit).toBe(8)
  })

  it('returns the rows the server ranked', async () => {
    const rows = [{ moduleKey: 'admin.users', hitCount: 9, score: 4.2 }]
    apiGet.mockResolvedValue(rows)
    await expect(getFrequentlyUsedModulesApi()).resolves.toEqual(rows)
  })

  it('returns an empty list when the response is not an array', async () => {
    apiGet.mockResolvedValue({ unexpected: true })
    await expect(getFrequentlyUsedModulesApi()).resolves.toEqual([])
  })

  it('returns an empty list for a null response', async () => {
    apiGet.mockResolvedValue(null)
    await expect(getFrequentlyUsedModulesApi()).resolves.toEqual([])
  })

  // The admin hub renders this section optimistically, so a failure degrades
  // to "no frequent modules" rather than an error state.
  it('returns an empty list when the request fails', async () => {
    apiGet.mockRejectedValue(new Error('500'))
    await expect(getFrequentlyUsedModulesApi()).resolves.toEqual([])
  })

  it('queries silently', async () => {
    await getFrequentlyUsedModulesApi()
    expect(apiGet.mock.calls[0][1].notify).toBe(false)
  })
})

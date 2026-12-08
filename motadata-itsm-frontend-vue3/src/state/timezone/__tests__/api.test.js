import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

const { mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: mockIsPortalLogin,
}))

import { getTimezoneApi } from '../api.js'

describe('Timezone API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls GET /public/supported/timezones', async () => {
    Api.get.mockResolvedValueOnce({})
    await getTimezoneApi()
    expect(Api.get).toHaveBeenCalledWith('/public/supported/timezones')
  })

  it('calls GET /cportal/supported/timezones on the support portal', async () => {
    mockIsPortalLogin.mockReturnValueOnce(true)
    Api.get.mockResolvedValueOnce({})
    await getTimezoneApi()
    expect(Api.get).toHaveBeenCalledWith('/cportal/supported/timezones')
  })

  it('converts object keys to option array', async () => {
    Api.get.mockResolvedValueOnce({
      'America/New_York': 'Eastern Time',
      'America/Chicago': 'Central Time',
    })
    const result = await getTimezoneApi()
    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({ key: 'America/New_York', text: 'Eastern Time' })
    expect(result[1]).toMatchObject({ key: 'America/Chicago', text: 'Central Time' })
  })

  it('returns empty array when response is empty object', async () => {
    Api.get.mockResolvedValueOnce({})
    const result = await getTimezoneApi()
    expect(result).toEqual([])
  })
})

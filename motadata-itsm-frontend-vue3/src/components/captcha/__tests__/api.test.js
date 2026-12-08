import { describe, it, expect, vi } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ captcha: 'data' }),
  },
}))

import { gerateCaptchaApi } from '../api'
import api from '@api'

describe('captcha/api', () => {
  it('gerateCaptchaApi calls api.get with correct url', async () => {
    await gerateCaptchaApi()
    expect(api.get).toHaveBeenCalledWith('/public/generate/captcha')
  })

  it('gerateCaptchaApi returns response', async () => {
    const result = await gerateCaptchaApi()
    expect(result).toEqual({ captcha: 'data' })
  })
})

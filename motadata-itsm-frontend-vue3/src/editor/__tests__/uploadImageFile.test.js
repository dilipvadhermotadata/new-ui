import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockApi = vi.hoisted(() => ({
  post: vi.fn(),
}))

vi.mock('@/api', () => ({
  default: mockApi,
}))

import { uploadImageFile } from '../uploadImageFile.js'

const mockAuth = vi.hoisted(() => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
}))
vi.mock('@/utils/auth', () => mockAuth)

describe('uploadImageFile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('is a function', () => {
    expect(typeof uploadImageFile).toBe('function')
  })

  it('calls api.post with correct URL and FormData', async () => {
    const mockFile = new File(['test'], 'image.png', { type: 'image/png' })
    mockApi.post.mockResolvedValue({
      realName: 'image.png',
      refFileName: 'ref-123.png',
      id: 'abc-123',
    })

    await uploadImageFile(mockFile)

    expect(mockApi.post).toHaveBeenCalledWith(
      '/upload/file?validate=false',
      expect.any(FormData),
      expect.objectContaining({
        notify: false,
        loader: false,
        headers: { 'Content-Type': 'multipart/form-data' },
        transformRequest: expect.any(Array),
      })
    )
  })

  it.each([
    [true, '/cportal/upload/file?validate=false'],
    [false, '/public/upload/file?validate=false'],
  ])('on the support portal with loggedIn=%s posts to %s', async (loggedIn, url) => {
    mockAuth.isPortalLogin.mockReturnValueOnce(true)
    mockAuth.isLoggedIn.mockReturnValueOnce(loggedIn)
    mockApi.post.mockResolvedValue({ refFileName: 'ref.png', id: '1' })

    await uploadImageFile(new File(['x'], 'p.png', { type: 'image/png' }))

    expect(mockApi.post.mock.calls[0][0]).toBe(url)
  })

  it('returns transformed response data on success', async () => {
    const mockFile = new File(['test'], 'photo.jpg', { type: 'image/jpeg' })
    const responseData = {
      realName: 'photo.jpg',
      refFileName: 'ref-456.jpg',
      id: 'def-456',
    }
    mockApi.post.mockResolvedValue(responseData)

    const result = await uploadImageFile(mockFile)

    expect(result).toEqual({
      realName: 'photo.jpg',
      refFileName: 'ref-456.jpg',
      id: 'def-456',
      response: responseData,
    })
  })

  it('uses file.name as fallback when realName is missing from response', async () => {
    const mockFile = new File(['test'], 'fallback.png', { type: 'image/png' })
    mockApi.post.mockResolvedValue({
      refFileName: 'ref-789.png',
      id: 'ghi-789',
    })

    const result = await uploadImageFile(mockFile)

    expect(result.realName).toBe('fallback.png')
  })

  it('throws error when API call fails', async () => {
    const mockFile = new File(['test'], 'fail.png', { type: 'image/png' })
    const error = new Error('Upload failed')
    mockApi.post.mockRejectedValue(error)

    await expect(uploadImageFile(mockFile)).rejects.toThrow('Upload failed')
  })

  it('logs error to console when API call fails', async () => {
    const mockFile = new File(['test'], 'fail.png', { type: 'image/png' })
    const error = new Error('Network error')
    mockApi.post.mockRejectedValue(error)

    try {
      await uploadImageFile(mockFile)
    } catch (e) {
      // expected
    }

    expect(console.error).toHaveBeenCalledWith('Editor image upload failed:', error)
  })

  it('transformRequest passes data through unchanged', async () => {
    const mockFile = new File(['test'], 'test.png', { type: 'image/png' })
    mockApi.post.mockResolvedValue({
      realName: 'test.png',
      refFileName: 'ref.png',
      id: '1',
    })

    await uploadImageFile(mockFile)

    const callArgs = mockApi.post.mock.calls[0]
    const transformFn = callArgs[2].transformRequest[0]
    const testData = { foo: 'bar' }
    expect(transformFn(testData)).toBe(testData)
  })

  it('logs the file when called', async () => {
    const mockFile = new File(['test'], 'logged.png', { type: 'image/png' })
    mockApi.post.mockResolvedValue({
      realName: 'logged.png',
      refFileName: 'ref.png',
      id: '1',
    })

    await uploadImageFile(mockFile)

    expect(console.log).toHaveBeenCalledWith('uploadImageFile', mockFile)
  })
})

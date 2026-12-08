import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/data/os-deployment', () => ({
  transformDeploymentTask: vi.fn((d) => ({ ...d, _deploymentTask: true })),
  transformDeploymentTaskForServer: vi.fn((d) => ({
    ...d,
    _forServerDeployment: true,
  })),
  transformImage: vi.fn((d) => ({ ...d, _image: true })),
  transformImageForServer: vi.fn((d) => ({ ...d, _forServerImage: true })),
  transformImageUpdateForServer: vi.fn((d) => ({ ...d, _forServerImageUpdate: true })),
  transformInstallation: vi.fn((d) => ({ ...d, _installation: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({
    flat: true,
    quals,
  })),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
}))

import api from '@/api'
import {
  searchDeploymentTasksApi,
  getDeploymentTaskApi,
  createDeploymentTaskApi,
  updateDeploymentTaskApi,
  deleteDeploymentTaskApi,
  regeneratePasscodeApi,
  getImageApi,
  searchImagesApi,
  createImageApi,
  updateImageApi,
  deleteImageApi,
  searchInstallationsApi,
} from '../os-deployment-api.js'
import {
  transformDeploymentTask,
  transformDeploymentTaskForServer,
  transformImage,
  transformImageForServer,
  transformImageUpdateForServer,
  transformInstallation,
} from '@/data/os-deployment'
import { buildFlatQualificationStructure } from '@/data/qualification'

describe('os-deployment-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Deployment Task APIs ──

  describe('searchDeploymentTasksApi', () => {
    it('posts to byqual endpoint with quals built via buildFlatQualificationStructure and maps response', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await searchDeploymentTasksApi({ quals: [{ a: 1 }] }, 25, 50, 'name')
      expect(api.post).toHaveBeenCalledTimes(1)
      const [url, body, opts] = api.post.mock.calls[0]
      expect(url).toBe('/os_deployment/deployment/search/byqual')
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ a: 1 }])
      expect(body.qualDetails).toEqual({ flat: true, quals: [{ a: 1 }] })
      expect(opts.params).toEqual({ offset: 50, size: 25, sort_by: 'name' })
      expect(opts.notification.error).toEqual(
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(transformDeploymentTask).toHaveBeenCalledTimes(2)
      expect(result).toEqual({
        items: [
          { id: 1, _deploymentTask: true },
          { id: 2, _deploymentTask: true },
        ],
        total: 2,
      })
    })

    it('omits qualDetails when no quals; defaults offset/size; no sort_by when omitted', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalSize: 0 })
      const result = await searchDeploymentTasksApi(undefined)
      const [, body, opts] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
      expect(opts.params).toEqual({ offset: 0, size: 1000 })
      expect(opts.params.sort_by).toBeUndefined()
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('falls back to totalSize when totalCount missing', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalSize: 7 })
      const result = await searchDeploymentTasksApi({}, 10, 0)
      expect(result.total).toBe(7)
    })

    it('returns total = 0 when both totalCount and totalSize missing', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
      const result = await searchDeploymentTasksApi({}, 10, 0)
      expect(result.total).toBe(0)
    })

    it('wraps a single qualification object (KPI drill-down, no quals array) into a one-element list', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 9 }], totalCount: 1 })
      const singleQual = { type: 'BinaryQualificationRest', operator: 'equal' }
      const result = await searchDeploymentTasksApi(singleQual, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([singleQual])
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toEqual({ flat: true, quals: [singleQual] })
      expect(result.total).toBe(1)
    })

    it('prefers the quals array over a top-level type when both are present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchDeploymentTasksApi({ type: 'X', quals: [{ a: 1 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ a: 1 }])
    })

    it('omits qualDetails when object has neither quals array nor type', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchDeploymentTasksApi({ foo: 'bar' }, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })
  })

  describe('getDeploymentTaskApi', () => {
    it('GETs deployment by id and applies transformDeploymentTask', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      const result = await getDeploymentTaskApi(5)
      expect(api.get).toHaveBeenCalledWith('/os_deployment/deployment/5')
      expect(transformDeploymentTask).toHaveBeenCalledWith({ id: 5 })
      expect(result).toEqual({ id: 5, _deploymentTask: true })
    })
  })

  describe('createDeploymentTaskApi', () => {
    it('POSTs the for-server payload then applies transformDeploymentTask to the response', async () => {
      api.post.mockResolvedValueOnce({ id: 99 })
      const result = await createDeploymentTaskApi({ name: 'd1' })
      expect(transformDeploymentTaskForServer).toHaveBeenCalledWith({
        name: 'd1',
      })
      expect(api.post).toHaveBeenCalledWith('/os_deployment/deployment', {
        name: 'd1',
        _forServerDeployment: true,
      })
      expect(transformDeploymentTask).toHaveBeenCalledWith({ id: 99 })
      expect(result).toEqual({ id: 99, _deploymentTask: true })
    })
  })

  describe('updateDeploymentTaskApi', () => {
    it('PATCHes deployment by id with for-server payload then applies transformDeploymentTask', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await updateDeploymentTaskApi({ id: 7, name: 'edit' })
      expect(transformDeploymentTaskForServer).toHaveBeenCalledWith({
        id: 7,
        name: 'edit',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/os_deployment/deployment/7',
        expect.objectContaining({ id: 7, name: 'edit', _forServerDeployment: true })
      )
      expect(result).toEqual({ id: 7, _deploymentTask: true })
    })
  })

  describe('deleteDeploymentTaskApi', () => {
    it('DELETEs deployment by id with success message option', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteDeploymentTaskApi(11)
      expect(api.delete).toHaveBeenCalledWith(
        '/os_deployment/deployment/11',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('regeneratePasscodeApi', () => {
    it('PATCHes deployment by id with passcode: null then applies transformDeploymentTask', async () => {
      api.patch.mockResolvedValueOnce({ id: 12 })
      const result = await regeneratePasscodeApi(12)
      expect(api.patch).toHaveBeenCalledWith('/os_deployment/deployment/12', {
        passcode: null,
      })
      expect(result).toEqual({ id: 12, _deploymentTask: true })
    })
  })

  // ── Image APIs ──

  describe('getImageApi', () => {
    it('GETs image by id and applies transformImage', async () => {
      api.get.mockResolvedValueOnce({ id: 3 })
      const result = await getImageApi(3)
      expect(api.get).toHaveBeenCalledWith('/os_deployment/image/3')
      expect(transformImage).toHaveBeenCalledWith({ id: 3 })
      expect(result).toEqual({ id: 3, _image: true })
    })
  })

  describe('searchImagesApi', () => {
    it('posts to image byqual endpoint and maps response', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 'a' }],
        totalCount: 1,
      })
      const result = await searchImagesApi({ quals: [{ q: 1 }] }, 20, 10, 'createdTime')
      const [url, body, opts] = api.post.mock.calls[0]
      expect(url).toBe('/os_deployment/image/search/byqual')
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ q: 1 }])
      expect(body.qualDetails).toEqual({ flat: true, quals: [{ q: 1 }] })
      expect(opts.params).toEqual({
        offset: 10,
        size: 20,
        sort_by: 'createdTime',
      })
      expect(opts.notification.error).toEqual(
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(transformImage).toHaveBeenCalledTimes(1)
      expect(result).toEqual({
        items: [{ id: 'a', _image: true }],
        total: 1,
      })
    })

    it('uses defaults when params/quals not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalSize: 0 })
      const result = await searchImagesApi()
      const [, body, opts] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
      expect(opts.params).toEqual({ offset: 0, size: 1000 })
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('falls back to totalSize when totalCount missing', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 'b' }], totalSize: 4 })
      const result = await searchImagesApi({}, 10, 0)
      expect(result.total).toBe(4)
    })
  })

  describe('createImageApi', () => {
    it('POSTs the for-server image payload then applies transformImage', async () => {
      api.post.mockResolvedValueOnce({ id: 50 })
      const result = await createImageApi({ name: 'img' })
      expect(transformImageForServer).toHaveBeenCalledWith({ name: 'img' })
      expect(api.post).toHaveBeenCalledWith('/os_deployment/image', {
        name: 'img',
        _forServerImage: true,
      })
      expect(result).toEqual({ id: 50, _image: true })
    })
  })

  describe('deleteImageApi', () => {
    it('DELETEs image by id with success message option', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteImageApi(77)
      expect(api.delete).toHaveBeenCalledWith(
        '/os_deployment/image/77',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // ── Installation APIs ──

  describe('searchInstallationsApi', () => {
    it('posts to deployment-scoped installation byqual endpoint and maps response', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 'i1' }, { id: 'i2' }],
        totalCount: 2,
      })
      const result = await searchInstallationsApi(42, { quals: [{ x: 1 }] }, 15, 30)
      const [url, body, opts] = api.post.mock.calls[0]
      expect(url).toBe('/os_deployment/42/installation/search/byqual')
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ x: 1 }])
      expect(body.qualDetails).toEqual({ flat: true, quals: [{ x: 1 }] })
      expect(opts.params).toEqual({ offset: 30, size: 15 })
      expect(opts.notification.error).toEqual(
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(transformInstallation).toHaveBeenCalledTimes(2)
      expect(result).toEqual({
        items: [
          { id: 'i1', _installation: true },
          { id: 'i2', _installation: true },
        ],
        total: 2,
      })
    })

    it('uses defaults when params/quals not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalSize: 0 })
      const result = await searchInstallationsApi(99)
      const [url, body, opts] = api.post.mock.calls[0]
      expect(url).toBe('/os_deployment/99/installation/search/byqual')
      expect(body.qualDetails).toBeUndefined()
      expect(opts.params).toEqual({ offset: 0, size: 1000 })
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('falls back to totalSize when totalCount missing', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 'i1' }],
        totalSize: 9,
      })
      const result = await searchInstallationsApi(1, {}, 10, 0)
      expect(result.total).toBe(9)
    })
  })
})

describe('os-deployment-api updateImageApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('patches the image by id through the update transform', async () => {
    api.patch.mockResolvedValueOnce({ id: 9, displayName: 'Win11 Gold' })

    const result = await updateImageApi({ id: 9, displayName: 'Win11 Gold' })

    expect(transformImageUpdateForServer).toHaveBeenCalledWith({ id: 9, displayName: 'Win11 Gold' })
    expect(api.patch).toHaveBeenCalledWith(
      '/os_deployment/image/9',
      expect.objectContaining({ _forServerImageUpdate: true })
    )
    expect(result._image).toBe(true)
  })

  it('uses the update transform, not the create one', async () => {
    api.patch.mockResolvedValueOnce({ id: 9 })

    await updateImageApi({ id: 9 })

    expect(transformImageForServer).not.toHaveBeenCalled()
  })
})

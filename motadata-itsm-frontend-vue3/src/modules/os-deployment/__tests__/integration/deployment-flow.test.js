import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
}))

// Mock data transformers — keep them identity-ish so we can verify wiring without
// hard-coding transform internals.
vi.mock('@/data/os-deployment', () => ({
  transformDeploymentTask: vi.fn((d) => ({ ...d, _transformed: 'deploymentTask' })),
  transformDeploymentTaskForServer: vi.fn((d) => ({ ...d, _server: 'deploymentTask' })),
  transformImage: vi.fn((d) => ({ ...d, _transformed: 'image' })),
  transformImageForServer: vi.fn((d) => ({ ...d, _server: 'image' })),
  transformInstallation: vi.fn((d) => ({ ...d, _transformed: 'installation' })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ type: 'Flat', q })),
}))

import api from '@/api'
import { buildFlatQualificationStructure } from '@/data/qualification'
import {
  transformDeploymentTask,
  transformDeploymentTaskForServer,
  transformImage,
  transformImageForServer,
  transformInstallation,
} from '@/data/os-deployment'
import {
  searchDeploymentTasksApi,
  getDeploymentTaskApi,
  createDeploymentTaskApi,
  updateDeploymentTaskApi,
  deleteDeploymentTaskApi,
  regeneratePasscodeApi,
  searchImagesApi,
  getImageApi,
  createImageApi,
  deleteImageApi,
  searchInstallationsApi,
} from '../../os-deployment-api.js'

describe('os-deployment integration: full deployment flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('runs search → fetch → update → delete → search-images → create-image with transformers wired throughout', async () => {
    // 1. SEARCH deployments
    api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'dep-1' },
        { id: 2, name: 'dep-2' },
      ],
      totalCount: 2,
    })
    const list = await searchDeploymentTasksApi({}, 25, 0)
    expect(list.items.length).toBe(2)
    expect(list.total).toBe(2)
    expect(list.items[0]._transformed).toBe('deploymentTask')
    expect(transformDeploymentTask).toHaveBeenCalledTimes(2)
    expect(api.post.mock.calls[0][0]).toBe('/os_deployment/deployment/search/byqual')

    // 2. FETCH detail
    api.get.mockResolvedValueOnce({ id: 1, name: 'dep-1' })
    const detail = await getDeploymentTaskApi(1)
    expect(detail.id).toBe(1)
    expect(detail._transformed).toBe('deploymentTask')
    expect(api.get).toHaveBeenCalledWith('/os_deployment/deployment/1')

    // 3. UPDATE
    api.patch.mockResolvedValueOnce({ id: 1, name: 'updated' })
    const updated = await updateDeploymentTaskApi({ id: 1, name: 'updated' })
    expect(updated._transformed).toBe('deploymentTask')
    expect(transformDeploymentTaskForServer).toHaveBeenCalledWith({ id: 1, name: 'updated' })
    expect(api.patch.mock.calls[0][0]).toBe('/os_deployment/deployment/1')
    expect(api.patch.mock.calls[0][1]).toMatchObject({ _server: 'deploymentTask' })

    // 4. DELETE
    api.delete.mockResolvedValueOnce(undefined)
    await deleteDeploymentTaskApi(1)
    expect(api.delete).toHaveBeenCalledWith(
      '/os_deployment/deployment/1',
      expect.objectContaining({ message: expect.any(String) })
    )

    // 5. SEARCH images
    api.post.mockResolvedValueOnce({
      objectList: [{ id: 9, name: 'ubuntu' }],
      totalCount: 1,
    })
    const images = await searchImagesApi({}, 10, 0)
    expect(images.items.length).toBe(1)
    expect(images.items[0]._transformed).toBe('image')
    expect(api.post.mock.calls[1][0]).toBe('/os_deployment/image/search/byqual')

    // 6. CREATE image
    api.post.mockResolvedValueOnce({ id: 9, name: 'ubuntu' })
    const created = await createImageApi({ name: 'ubuntu' })
    expect(created._transformed).toBe('image')
    expect(transformImageForServer).toHaveBeenCalledWith({ name: 'ubuntu' })
    expect(api.post).toHaveBeenCalledTimes(3)
    expect(api.post.mock.calls[2][0]).toBe('/os_deployment/image')
  })

  it('threads quals through buildFlatQualificationStructure for deployment, image, and installation searches', async () => {
    const quals = [{ key: 'name', operator: 'equal', value: 'foo' }]

    // Deployment search w/ quals
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchDeploymentTasksApi({ quals }, 50, 10, 'name')
    expect(buildFlatQualificationStructure).toHaveBeenCalledWith(quals)
    expect(api.post.mock.calls[0][1]).toEqual({
      qualDetails: { type: 'Flat', q: quals },
    })
    expect(api.post.mock.calls[0][2].params).toMatchObject({
      offset: 10,
      size: 50,
      sort_by: 'name',
    })

    // Image search w/ quals
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchImagesApi({ quals }, undefined, undefined)
    expect(buildFlatQualificationStructure).toHaveBeenCalledTimes(2)
    expect(api.post.mock.calls[1][2].params).toMatchObject({ offset: 0, size: 1000 })

    // Installation search w/ quals — nested under deployment id
    api.post.mockResolvedValueOnce({
      objectList: [{ id: 5, host: 'h1' }],
      totalCount: 1,
    })
    const installs = await searchInstallationsApi(42, { quals })
    expect(api.post.mock.calls[2][0]).toBe('/os_deployment/42/installation/search/byqual')
    expect(installs.items[0]._transformed).toBe('installation')
    expect(transformInstallation).toHaveBeenCalledTimes(1)
    expect(buildFlatQualificationStructure).toHaveBeenCalledTimes(3)

    // No-quals search should NOT invoke the quals builder
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchDeploymentTasksApi({}, 10, 0)
    expect(buildFlatQualificationStructure).toHaveBeenCalledTimes(3)
    expect(api.post.mock.calls[3][1]).toEqual({ qualDetails: undefined })
  })

  it('handles failures gracefully — an update rejection does not poison subsequent successful delete + create + regenerate', async () => {
    // First, the update fails
    api.patch.mockRejectedValueOnce(new Error('boom'))
    await expect(updateDeploymentTaskApi({ id: 7, name: 'broken' })).rejects.toThrow('boom')

    // Subsequent delete still succeeds
    api.delete.mockResolvedValueOnce(undefined)
    await expect(deleteDeploymentTaskApi(7)).resolves.toBeUndefined()
    expect(api.delete).toHaveBeenCalledWith('/os_deployment/deployment/7', expect.any(Object))

    // Image fetch + delete still wires through transforms
    api.get.mockResolvedValueOnce({ id: 11, name: 'win' })
    const img = await getImageApi(11)
    expect(img._transformed).toBe('image')
    expect(transformImage).toHaveBeenCalled()

    api.delete.mockResolvedValueOnce(undefined)
    await deleteImageApi(11)
    expect(api.delete).toHaveBeenCalledTimes(2)

    // Regenerate passcode → PATCH with null passcode, runs through deployment transformer
    api.patch.mockResolvedValueOnce({ id: 7, passcode: 'fresh' })
    const regen = await regeneratePasscodeApi(7)
    expect(regen._transformed).toBe('deploymentTask')
    expect(api.patch.mock.calls[1][0]).toBe('/os_deployment/deployment/7')
    expect(api.patch.mock.calls[1][1]).toEqual({ passcode: null })
  })

  it('createDeploymentTaskApi posts to the collection endpoint and runs both server + response transformers', async () => {
    api.post.mockResolvedValueOnce({ id: 100, name: 'created' })
    const created = await createDeploymentTaskApi({ name: 'created' })
    expect(transformDeploymentTaskForServer).toHaveBeenCalledWith({ name: 'created' })
    expect(api.post.mock.calls[0][0]).toBe('/os_deployment/deployment')
    expect(api.post.mock.calls[0][1]).toMatchObject({ _server: 'deploymentTask' })
    expect(created._transformed).toBe('deploymentTask')
  })
})

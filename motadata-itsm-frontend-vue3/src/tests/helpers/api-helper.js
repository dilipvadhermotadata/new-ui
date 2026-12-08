import { vi } from 'vitest'

/**
 * Creates a mock API client with controllable responses.
 */
export function createMockApiClient() {
  return {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    setHeaders: vi.fn(),
    removeHeader: vi.fn(),
    getHeaders: vi.fn().mockReturnValue({}),
  }
}

/**
 * Helper to create a paginated API response.
 */
export function createPaginatedResponse(items, total = null) {
  return {
    objectList: items,
    totalCount: total || items.length,
  }
}

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { provide, inject } from 'vue'

vi.mock('vue', async () => {
  const actual = await vi.importActual('vue')
  return {
    ...actual,
    inject: vi.fn(),
  }
})

import { useCurrentModule } from '../useCurrentModule'

describe('useCurrentModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns the injected currentModule when available', () => {
    const mockModule = {
      getRoute: vi.fn(() => '/ticket/view/1'),
      name: 'request',
    }
    inject.mockReturnValue(mockModule)

    const result = useCurrentModule()
    expect(result).toBe(mockModule)
    expect(inject).toHaveBeenCalledWith('$currentModule')
  })

  it('returns fallback when currentModule is not injected', () => {
    inject.mockReturnValue(undefined)

    const result = useCurrentModule()
    expect(result).toBeDefined()
    expect(typeof result.getRoute).toBe('function')
  })

  describe('fallback module', () => {
    it('getRoute returns /ticket/view/:id when id is provided', () => {
      inject.mockReturnValue(undefined)

      const result = useCurrentModule()
      const route = result.getRoute('view', { params: { id: 42 } })
      expect(route).toBe('/ticket/view/42')
    })

    it('getRoute returns /ticket when no id is provided', () => {
      inject.mockReturnValue(undefined)

      const result = useCurrentModule()
      const route = result.getRoute('list')
      expect(route).toBe('/ticket')
    })

    it('getRoute returns /ticket when params is empty', () => {
      inject.mockReturnValue(undefined)

      const result = useCurrentModule()
      const route = result.getRoute('view', { params: {} })
      expect(route).toBe('/ticket')
    })

    it('getRoute returns /ticket when options has no params key', () => {
      inject.mockReturnValue(undefined)

      const result = useCurrentModule()
      const route = result.getRoute('list', { query: {} })
      expect(route).toBe('/ticket')
    })

    it('getRoute returns /ticket/view/:id with string id', () => {
      inject.mockReturnValue(undefined)

      const result = useCurrentModule()
      const route = result.getRoute('view', { params: { id: 'abc-123' } })
      expect(route).toBe('/ticket/view/abc-123')
    })
  })

  describe('injected module', () => {
    it('returns the exact injected object with all properties', () => {
      const mockModule = {
        getRoute: vi.fn(),
        name: 'request',
        label: 'Service Request',
        icon: 'ticket',
      }
      inject.mockReturnValue(mockModule)

      const result = useCurrentModule()
      expect(result.name).toBe('request')
      expect(result.label).toBe('Service Request')
      expect(result.icon).toBe('ticket')
    })

    it('returns injected module when it is null (falsy but not undefined)', () => {
      inject.mockReturnValue(null)

      const result = useCurrentModule()
      // null is falsy, so fallback is used
      expect(result).toBeDefined()
      expect(typeof result.getRoute).toBe('function')
    })
  })
})

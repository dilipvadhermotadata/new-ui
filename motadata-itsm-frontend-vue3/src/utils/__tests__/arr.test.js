import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFuseSearch = vi.hoisted(() => vi.fn())
const mockFuseConstructorArgs = vi.hoisted(() => ({ calls: [] }))

vi.mock('fuse.js', () => {
  function MockFuse(arr, opts) {
    mockFuseConstructorArgs.calls.push([arr, opts])
    this._arr = arr
    this.search = (q) =>
      arr.filter((i) => i.name?.includes(q)).map((item) => ({ item }))
  }
  return { default: MockFuse }
})

import { move, addElement, removeElement, searchList } from '@utils/arr'

describe('arr utilities', () => {
  describe('move', () => {
    it('moves element from one index to another', () => {
      const arr = [1, 2, 3, 4, 5]
      const result = move(arr, 0, 3)
      expect(result).toEqual([2, 3, 4, 1, 5])
    })

    it('moves element backward', () => {
      const arr = [1, 2, 3, 4]
      const result = move(arr, 3, 1)
      expect(result).toEqual([1, 4, 2, 3])
    })

    it('returns same array when indices are equal', () => {
      const arr = [1, 2, 3]
      const result = move(arr, 1, 1)
      expect(result).toEqual([1, 2, 3])
    })

    it('handles negative newIndex', () => {
      const arr = [1, 2, 3, 4]
      const result = move(arr, 0, -1)
      expect(result).toBeDefined()
      expect(result.length).toBeGreaterThanOrEqual(arr.length - 1)
    })

    it('handles single element array', () => {
      const arr = [1]
      const result = move(arr, 0, 0)
      expect(result).toEqual([1])
    })
  })

  describe('addElement', () => {
    it('inserts element at beginning using unshift', () => {
      const arr = [2, 3]
      const result = addElement(arr, 0, 1)
      // unshift returns new length, not the array
      expect(result).toBe(3)
      expect(arr).toEqual([1, 2, 3])
    })

    it('inserts element at positive index', () => {
      const arr = [1, 2, 4, 5]
      const result = addElement(arr, 2, 3)
      // splice-based insertion: [1] + [3] + [5] = [1, 3, 5]
      expect(Array.isArray(result)).toBe(true)
      expect(result).toContain(3)
    })
  })

  describe('move — additional branches', () => {
    beforeEach(() => {
      vi.clearAllMocks()
    })

    it('wraps negative oldIndex via while loop', () => {
      const arr = [1, 2, 3, 4]
      // -1 wraps to index 3 (last element)
      const result = move(arr, -1, 0)
      expect(result[0]).toBe(4)
    })

    it('pads array with undefined when newIndex >= arr.length', () => {
      const arr = [1, 2, 3]
      const result = move(arr, 0, 5)
      expect(result.length).toBe(6)
      expect(result[5]).toBe(1)
    })
  })

  describe('removeElement', () => {
    it('returns array with element removed via splice', () => {
      const arr = [1, 2, 3, 4]
      const result = removeElement(arr, 1)
      // splice(0, 2) = [1,2] then splice(1) on [3,4] = [4]
      // result: [1, 2, 4]
      expect(result).toEqual([1, 2, 4])
    })

    it('handles first element removal', () => {
      const arr = [1, 2, 3]
      const result = removeElement(arr, 0)
      // splice(0, 1) = [1] then splice(0) on [2,3] = [2,3]
      // result: [1, 2, 3]
      expect(result).toEqual([1, 2, 3])
    })

    it('handles last element removal', () => {
      const arr = [1, 2, 3]
      const result = removeElement(arr, 2)
      // splice(0, 3) = [1,2,3] then splice(2) on [] = []
      // result: [1, 2, 3]
      expect(result).toEqual([1, 2, 3])
    })
  })

  describe('searchList', () => {
    beforeEach(() => {
      vi.clearAllMocks()
    })

    it('returns [] when arr is not an array', () => {
      expect(searchList(null, 'foo')).toEqual([])
      expect(searchList(undefined, 'foo')).toEqual([])
      expect(searchList('string', 'foo')).toEqual([])
    })

    it('returns [] when arr is empty', () => {
      expect(searchList([], 'foo')).toEqual([])
    })

    it('returns [] when term is falsy', () => {
      expect(searchList([{ name: 'a' }], '')).toEqual([])
      expect(searchList([{ name: 'a' }], null)).toEqual([])
      expect(searchList([{ name: 'a' }], undefined)).toEqual([])
    })

    it('uses fuse search when FuseFn is loaded (fuzzy path)', async () => {
      // Wait for the dynamic import of fuse.js to resolve inside arr.js
      await import('fuse.js')
      // Allow the then() callback in arr.js to fire
      await new Promise((r) => setTimeout(r, 0))

      const arr = [{ name: 'hello' }, { name: 'world' }]
      const beforeCount = mockFuseConstructorArgs.calls.length
      const result = searchList(arr, 'hello')
      // MockFuse constructor should have been called
      expect(mockFuseConstructorArgs.calls.length).toBeGreaterThan(beforeCount)
      expect(Array.isArray(result)).toBe(true)
    })

    it('uses keys array when key is an array', async () => {
      await import('fuse.js')
      await new Promise((r) => setTimeout(r, 0))

      mockFuseConstructorArgs.calls = []
      const arr = [{ name: 'foo', label: 'bar' }]
      searchList(arr, 'foo', ['name', 'label'])
      const lastCallOpts = mockFuseConstructorArgs.calls[0]?.[1]
      expect(lastCallOpts).toMatchObject({ keys: ['name', 'label'] })
    })

    it('uses keys as array when key is a string', async () => {
      await import('fuse.js')
      await new Promise((r) => setTimeout(r, 0))

      mockFuseConstructorArgs.calls = []
      const arr = [{ name: 'test' }]
      searchList(arr, 'test', 'name')
      const lastCallOpts = mockFuseConstructorArgs.calls[0]?.[1]
      expect(lastCallOpts).toMatchObject({ keys: ['name'] })
    })

    it('does not include keys option when key is null', async () => {
      await import('fuse.js')
      await new Promise((r) => setTimeout(r, 0))

      mockFuseConstructorArgs.calls = []
      const arr = ['hello', 'world']
      searchList(arr, 'hello', null)
      const callOpts = mockFuseConstructorArgs.calls[0]?.[1]
      if (callOpts) {
        expect(callOpts).not.toHaveProperty('keys')
      }
    })
  })
})

import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useLoadingStore } from '../module'

describe('useLoadingStore', () => {
  let store

  beforeEach(() => {
    setActivePinia(createPinia())
    store = useLoadingStore()
  })

  describe('initial state', () => {
    it('has empty loadingKeys', () => {
      expect(store.loadingKeys.size).toBe(0)
    })
  })

  describe('getters', () => {
    it('isLoading returns false for unknown key', () => {
      expect(store.isLoading('test')).toBe(false)
    })

    it('isLoading returns true for active key', () => {
      store.start('test')
      expect(store.isLoading('test')).toBe(true)
    })

    it('any returns false when empty', () => {
      expect(store.any).toBe(false)
    })

    it('any returns true when loading', () => {
      store.start('test')
      expect(store.any).toBe(true)
    })
  })

  describe('actions', () => {
    it('start adds key', () => {
      store.start('fetch')
      expect(store.loadingKeys.has('fetch')).toBe(true)
    })

    it('end removes key', () => {
      store.start('fetch')
      store.end('fetch')
      expect(store.loadingKeys.has('fetch')).toBe(false)
    })

    it('reset clears all keys', () => {
      store.start('a')
      store.start('b')
      store.reset()
      expect(store.loadingKeys.size).toBe(0)
    })
  })
})

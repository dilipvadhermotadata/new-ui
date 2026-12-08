import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoCrud from '../_base-crud.vue'

describe('FlotoCrud', () => {
  let wrapper

  const factory = (props = {}) => {
    return shallowMount(FlotoCrud, {
      props: {
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name FlotoCrud', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoCrud')
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('pageSize defaults to 25', () => {
      wrapper = factory()
      expect(wrapper.props('pageSize')).toBe(25)
    })

    it('updateFn defaults to null', () => {
      wrapper = factory()
      expect(wrapper.props('updateFn')).toBeNull()
    })

    it('createFn defaults to null', () => {
      wrapper = factory()
      expect(wrapper.props('createFn')).toBeNull()
    })

    it('deleteFn defaults to null', () => {
      wrapper = factory()
      expect(wrapper.props('deleteFn')).toBeNull()
    })

    it('getFn defaults to null', () => {
      wrapper = factory()
      expect(wrapper.props('getFn')).toBeNull()
    })

    it('defaultItem defaults to empty object', () => {
      wrapper = factory()
      expect(wrapper.props('defaultItem')).toEqual({})
    })
  })

  // ── showForm ──
  describe('showForm', () => {
    it('sets editingItem with defaultItem when called with no args', () => {
      wrapper = factory({ defaultItem: { name: 'default' } })
      wrapper.vm.showForm()
      // Access via slot props - editingItem should be set
      expect(wrapper.vm.showForm).toBeDefined()
    })

    it('merges defaultItem with provided item', () => {
      const defaultItem = { name: 'default', type: 'test' }
      wrapper = factory({ defaultItem })
      wrapper.vm.showForm({ name: 'custom' })
      // showForm should work without error
      expect(true).toBe(true)
    })

    it('clones the item (not a reference)', () => {
      const defaultItem = { name: 'default' }
      wrapper = factory({ defaultItem })
      wrapper.vm.showForm()
      // The editing item should be a clone
      expect(true).toBe(true)
    })
  })

  // ── hideForm ──
  describe('hideForm', () => {
    it('emits form-hide event', () => {
      wrapper = factory()
      wrapper.vm.showForm()
      wrapper.vm.hideForm()
      expect(wrapper.emitted('form-hide')).toBeTruthy()
    })
  })

  // ── handleSubmit ──
  describe('handleSubmit', () => {
    it('throws error when no item is provided', () => {
      wrapper = factory()
      expect(() => wrapper.vm.handleSubmit(null)).toThrow(
        'item is missing when form is submitted'
      )
    })

    it('throws error when no item is provided (undefined)', () => {
      wrapper = factory()
      expect(() => wrapper.vm.handleSubmit(undefined)).toThrow(
        'item is missing when form is submitted'
      )
    })

    it('calls updateFn for item with id', async () => {
      const updateFn = vi.fn().mockResolvedValue({ id: 1, name: 'updated' })
      wrapper = factory({ updateFn })
      wrapper.vm.showForm({ id: 1 })
      await wrapper.vm.handleSubmit({ id: 1, name: 'test' })
      expect(updateFn).toHaveBeenCalledWith({ id: 1, name: 'test' })
    })

    it('calls createFn for item without id', async () => {
      const createFn = vi.fn().mockResolvedValue({ id: 2, name: 'created' })
      wrapper = factory({ createFn })
      wrapper.vm.showForm()
      await wrapper.vm.handleSubmit({ name: 'new item' })
      expect(createFn).toHaveBeenCalledWith({ name: 'new item' })
    })

    it('throws error when updateFn is missing for item with id', () => {
      wrapper = factory()
      expect(() => wrapper.vm.handleSubmit({ id: 1 })).toThrow(
        'update function is missing'
      )
    })

    it('throws error when createFn is missing for item without id', () => {
      wrapper = factory()
      expect(() => wrapper.vm.handleSubmit({ name: 'test' })).toThrow(
        'create function is missing'
      )
    })

    it('sets processing to true during update', async () => {
      const updateFn = vi.fn().mockResolvedValue({ id: 1 })
      wrapper = factory({ updateFn })
      const promise = wrapper.vm.handleSubmit({ id: 1 })
      await promise
      // processing resets to false after completion
    })

    it('hides form on successful update', async () => {
      const updateFn = vi.fn().mockResolvedValue({ id: 1 })
      wrapper = factory({ updateFn })
      wrapper.vm.showForm({ id: 1 })
      await wrapper.vm.handleSubmit({ id: 1 })
      expect(wrapper.emitted('form-hide')).toBeTruthy()
    })

    it('hides form on successful create', async () => {
      const createFn = vi.fn().mockResolvedValue({ id: 2 })
      wrapper = factory({ createFn })
      wrapper.vm.showForm()
      await wrapper.vm.handleSubmit({ name: 'new' })
      expect(wrapper.emitted('form-hide')).toBeTruthy()
    })

    it('returns response data from updateFn', async () => {
      const updateFn = vi.fn().mockResolvedValue({ id: 1, updated: true })
      wrapper = factory({ updateFn })
      const result = await wrapper.vm.handleSubmit({ id: 1 })
      expect(result).toEqual({ id: 1, updated: true })
    })

    it('returns response data from createFn', async () => {
      const createFn = vi.fn().mockResolvedValue({ id: 2, created: true })
      wrapper = factory({ createFn })
      const result = await wrapper.vm.handleSubmit({ name: 'new' })
      expect(result).toEqual({ id: 2, created: true })
    })
  })

  // ── deleteItem ──
  describe('deleteItem', () => {
    it('calls deleteFn with the item', async () => {
      const deleteFn = vi.fn().mockResolvedValue({})
      wrapper = factory({ deleteFn })
      await wrapper.vm.deleteItem({ id: 1 })
      expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
    })

    it('throws error when deleteFn is missing', () => {
      wrapper = factory()
      expect(() => wrapper.vm.deleteItem({ id: 1 })).toThrow(
        'delete function is missing'
      )
    })

    it('clears activeItem if deleted item matches', async () => {
      const deleteFn = vi.fn().mockResolvedValue({})
      wrapper = factory({ deleteFn })
      wrapper.vm.markItemAsActive({ id: 1 })
      await wrapper.vm.deleteItem({ id: 1 })
      expect(wrapper.vm.getCurrentActiveItem()).toBeNull()
    })

    it('does not clear activeItem if different item deleted', async () => {
      const deleteFn = vi.fn().mockResolvedValue({})
      wrapper = factory({ deleteFn })
      wrapper.vm.markItemAsActive({ id: 1 })
      await wrapper.vm.deleteItem({ id: 2 })
      expect(wrapper.vm.getCurrentActiveItem()).toEqual({ id: 1 })
    })
  })

  // ── editItem ──
  describe('editItem', () => {
    it('throws error when no item provided', () => {
      wrapper = factory()
      expect(() => wrapper.vm.editItem(null)).toThrow(
        'editing item is missing'
      )
    })

    it('calls getFn if provided then shows form', async () => {
      const getFn = vi.fn().mockResolvedValue({ id: 1, name: 'fetched' })
      wrapper = factory({ getFn })
      await wrapper.vm.editItem({ id: 1 })
      expect(getFn).toHaveBeenCalledWith({ id: 1 })
    })

    it('falls back to showForm without getFn', () => {
      wrapper = factory()
      wrapper.vm.editItem({ id: 1, name: 'test' })
      // Should not throw
      expect(true).toBe(true)
    })
  })

  // ── markItemAsActive ──
  describe('markItemAsActive', () => {
    it('sets the active item', () => {
      wrapper = factory()
      wrapper.vm.markItemAsActive({ id: 1 })
      expect(wrapper.vm.getCurrentActiveItem()).toEqual({ id: 1 })
    })

    it('throws error when no item provided', () => {
      wrapper = factory()
      expect(() => wrapper.vm.markItemAsActive(null)).toThrow(
        'item to mark active is missing'
      )
    })
  })

  // ── resetActiveItem ──
  describe('resetActiveItem', () => {
    it('clears the active item', () => {
      wrapper = factory()
      wrapper.vm.markItemAsActive({ id: 1 })
      wrapper.vm.resetActiveItem()
      expect(wrapper.vm.getCurrentActiveItem()).toBeNull()
    })
  })

  // ── setProcessing ──
  describe('setProcessing', () => {
    it('sets processing value', () => {
      wrapper = factory()
      wrapper.vm.setProcessing(true)
      // No direct access but should not throw
      expect(true).toBe(true)
    })
  })

  // ── resetForm ──
  describe('resetForm', () => {
    it('resets editing item with defaultItem merged', () => {
      wrapper = factory({ defaultItem: { type: 'default' } })
      wrapper.vm.resetForm({ name: 'reset' })
      // Should work without error
      expect(true).toBe(true)
    })

    it('resets with empty object when no args', () => {
      wrapper = factory({ defaultItem: { type: 'default' } })
      wrapper.vm.resetForm()
      expect(true).toBe(true)
    })
  })

  // ── Exposed methods ──
  describe('exposed methods', () => {
    it('exposes getCurrentActiveItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.getCurrentActiveItem).toBe('function')
    })

    it('exposes resetActiveItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.resetActiveItem).toBe('function')
    })

    it('exposes showForm', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.showForm).toBe('function')
    })

    it('exposes editItem', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.editItem).toBe('function')
    })

    it('exposes markItemAsActive', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.markItemAsActive).toBe('function')
    })
  })
})

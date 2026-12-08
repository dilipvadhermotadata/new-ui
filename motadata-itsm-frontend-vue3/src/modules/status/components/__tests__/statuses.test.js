import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/state/status/api', () => ({
  getStatusesApi: vi.fn(),
}))
vi.mock('../../status-api', () => ({
  removeStatusApi: vi.fn(),
  updateStatusesApi: vi.fn(),
  updateStatusApi: vi.fn(),
  createStatusApi: vi.fn(),
}))

import { getStatusesApi } from '@/state/status/api'
import {
  removeStatusApi,
  updateStatusesApi,
  updateStatusApi,
  createStatusApi,
} from '../../status-api'
import Statuses from '../statuses.vue'

// Stub FlotoCrudContainer so we can capture the props (fetchFn / createFn /
// updateFn / deleteFn) and render the list-items slot with whatever items we
// want to drive the partition helpers.
function makeCrudStub({ items = [] } = {}) {
  return {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'perPage', 'scrollable', 'updateFn', 'deleteFn', 'createFn', 'asTable'],
    methods: {
      refresh: vi.fn(),
    },
    setup(props, { slots }) {
      return () =>
        h('div', { class: 'crud-stub' }, [
          slots.form?.({ submit: vi.fn() }),
          slots['list-items']?.({
            items,
            update: vi.fn(),
            remove: vi.fn(),
            replaceAllItems: vi.fn(),
          }),
        ])
    },
  }
}

function mountStatuses({ moduleName = 'request', items = [] } = {}) {
  return mount(Statuses, {
    props: { moduleName },
    global: {
      stubs: {
        FlotoCrudContainer: makeCrudStub({ items }),
        SortableList: {
          name: 'SortableList',
          props: ['modelValue', 'disabled'],
          emits: ['update'],
          render() {
            return h('div', {
              class: 'stub-SortableList',
              'data-count': this.modelValue?.length ?? 0,
            })
          },
        },
        SortableListItem: { template: '<div><slot /></div>' },
        StatusItem: { template: '<div class="stub-StatusItem" />' },
        StatusForm: { template: '<div class="stub-StatusForm" />' },
        DisabledItemList: {
          name: 'DisabledItemList',
          props: ['items', 'moduleName'],
          render() {
            return h('div', {
              class: 'stub-DisabledItemList',
              'data-systems': JSON.stringify(this.items?.map((i) => i.systemName) || []),
            })
          },
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
      },
    },
  })
}

describe('statuses.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchFn (getStatuses)', () => {
    it('calls getStatusesApi with the current moduleName', async () => {
      getStatusesApi.mockResolvedValueOnce([])
      const wrapper = mountStatuses({ moduleName: 'problem' })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn()
      expect(getStatusesApi).toHaveBeenCalledWith('problem')
    })

    it('returns the raw list for non-task modules', async () => {
      getStatusesApi.mockResolvedValueOnce([
        { id: 1, systemName: 'Open' },
        { id: 2, systemName: 'Cancelled' },
      ])
      const wrapper = mountStatuses({ moduleName: 'request' })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      const result = await fetchFn()
      expect(result.items).toHaveLength(2)
    })

    it('filters out "Not Started" and "Cancelled" for the task module only', async () => {
      getStatusesApi.mockResolvedValueOnce([
        { id: 1, systemName: 'Open' },
        { id: 2, systemName: 'Not Started' },
        { id: 3, systemName: 'Cancelled' },
        { id: 4, systemName: 'Done' },
      ])
      const wrapper = mountStatuses({ moduleName: 'task' })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      const result = await fetchFn()
      expect(result.items.map((s) => s.systemName)).toEqual(['Open', 'Done'])
    })
  })

  describe('createFn / updateFn / removeFn', () => {
    it('createFn forwards moduleName to createStatusApi', async () => {
      createStatusApi.mockResolvedValueOnce({ id: 9 })
      const wrapper = mountStatuses({ moduleName: 'problem' })
      const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
      await createFn({ name: 'New' })
      expect(createStatusApi).toHaveBeenCalledWith('problem', { name: 'New' })
    })

    it('updateFn forwards moduleName to updateStatusApi', async () => {
      updateStatusApi.mockResolvedValueOnce({ id: 1 })
      const wrapper = mountStatuses({ moduleName: 'request' })
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      await updateFn({ id: 1, name: 'X' })
      expect(updateStatusApi).toHaveBeenCalledWith('request', { id: 1, name: 'X' })
    })

    it('updateFn triggers crudContainer.refresh() when API returns default:true', async () => {
      updateStatusApi.mockResolvedValueOnce({ id: 1, default: true })
      const wrapper = mountStatuses({ moduleName: 'request' })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = vi.fn()
      const updateFn = crud.props('updateFn')
      await updateFn({ id: 1 })
      expect(crud.vm.refresh).toHaveBeenCalledTimes(1)
    })

    it('updateFn does NOT refresh when API returns default:false', async () => {
      updateStatusApi.mockResolvedValueOnce({ id: 1, default: false })
      const wrapper = mountStatuses({ moduleName: 'request' })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.refresh = vi.fn()
      const updateFn = crud.props('updateFn')
      await updateFn({ id: 1 })
      expect(crud.vm.refresh).not.toHaveBeenCalled()
    })

    it('removeFn forwards moduleName to removeStatusApi', async () => {
      removeStatusApi.mockResolvedValueOnce({})
      const wrapper = mountStatuses({ moduleName: 'request' })
      const removeFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
      await removeFn({ id: 5 })
      expect(removeStatusApi).toHaveBeenCalledWith('request', { id: 5 })
    })
  })

  describe('list partition (DisabledItemList items)', () => {
    it('puts only closed/resolved system names into the bottom DisabledItemList', () => {
      const wrapper = mountStatuses({
        items: [
          { id: 1, systemName: 'Open' },
          { id: 2, systemName: 'Closed' },
          { id: 3, systemName: 'Resolved' },
          { id: 4, systemName: 'InProgress' },
        ],
      })
      const disabled = wrapper.find('.stub-DisabledItemList')
      expect(JSON.parse(disabled.attributes('data-systems'))).toEqual(['Closed', 'Resolved'])
    })

    it('matches systemName case-insensitively', () => {
      const wrapper = mountStatuses({
        items: [
          { id: 1, systemName: 'closed' },
          { id: 2, systemName: 'RESOLVED' },
          { id: 3, systemName: 'open' },
        ],
      })
      const disabled = wrapper.find('.stub-DisabledItemList')
      expect(JSON.parse(disabled.attributes('data-systems'))).toEqual(['closed', 'RESOLVED'])
    })

    it('treats missing systemName as empty (keeps row sortable)', () => {
      const wrapper = mountStatuses({
        items: [
          { id: 1, name: 'NoSystem' },
          { id: 2, systemName: 'Closed' },
        ],
      })
      const sortable = wrapper.findComponent({ name: 'SortableList' })
      expect(Number(sortable.attributes('data-count'))).toBe(1)
    })
  })

  describe('handleBulkUpdate', () => {
    it('rolls back items via replaceAllItems when updateStatusesApi rejects', async () => {
      updateStatusesApi.mockRejectedValueOnce(new Error('boom'))
      const replaceAllItems = vi.fn()
      const items = [{ id: 1, systemName: 'Closed' }]

      // Render a fresh CRUD stub that exposes replaceAllItems we control.
      const crudStub = {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'updateFn', 'deleteFn', 'createFn'],
        setup(_, { slots }) {
          return () =>
            h('div', [
              slots['list-items']?.({
                items,
                update: vi.fn(),
                remove: vi.fn(),
                replaceAllItems,
              }),
            ])
        },
      }

      const wrapper = mount(Statuses, {
        props: { moduleName: 'request' },
        global: {
          stubs: {
            FlotoCrudContainer: crudStub,
            SortableList: {
              name: 'SortableList',
              props: ['modelValue'],
              emits: ['update'],
              template: '<div class="stub-SortableList" />',
            },
            SortableListItem: { template: '<div><slot /></div>' },
            StatusItem: { template: '<div />' },
            StatusForm: { template: '<div />' },
            DisabledItemList: { template: '<div />' },
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
          },
        },
      })

      const sortable = wrapper.findComponent({ name: 'SortableList' })
      sortable.vm.$emit('update', {
        items: [{ id: 9, systemName: 'New' }],
        updatedItems: [{ id: 9 }],
        oldData: [{ id: 0 }],
      })
      // Wait for promise rejection to propagate.
      await new Promise((r) => setTimeout(r, 0))
      expect(replaceAllItems).toHaveBeenCalledTimes(2)
      // Last call after rejection is the rollback.
      expect(replaceAllItems.mock.calls[1][0]).toEqual([{ id: 0 }, { id: 1, systemName: 'Closed' }])
    })
  })
})

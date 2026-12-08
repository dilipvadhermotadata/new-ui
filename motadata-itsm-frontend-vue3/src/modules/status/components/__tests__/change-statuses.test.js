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

vi.mock('@/utils/status', () => ({
  changeStages: () => [
    { text: 'Submitted', key: 'submitted' },
    { text: 'Approval', key: 'approval' },
    { text: 'Close', key: 'close' },
    { text: 'Review', key: 'review' },
  ],
  releaseStages: () => [{ text: 'Release', key: 'release' }],
}))

import { getStatusesApi } from '@/state/status/api'
import {
  removeStatusApi,
  updateStatusesApi,
  updateStatusApi,
  createStatusApi,
} from '../../status-api'
import ChangeStatuses from '../change-statuses.vue'

function makeCrudStub({ slotItems = [] } = {}) {
  return {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'updateFn', 'deleteFn', 'createFn'],
    setup(_, { slots }) {
      return () =>
        h('div', { class: 'crud-stub' }, [
          slots['list-items']?.({
            items: slotItems,
            update: vi.fn(),
            remove: vi.fn(),
            replaceAllItems: vi.fn(),
            replaceItem: vi.fn(),
            submit: vi.fn(),
          }),
        ])
    },
  }
}

function mountChangeStatuses({ moduleName = 'change', items = [] } = {}) {
  return mount(ChangeStatuses, {
    props: { moduleName },
    global: {
      stubs: {
        FlotoCrudContainer: makeCrudStub({ slotItems: items }),
        MCollapse: { template: '<div><slot /></div>' },
        MCollapsePanel: {
          template: '<div class="m-collapse-panel"><slot name="header" /><slot /></div>',
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        SortableList: {
          name: 'SortableList',
          props: ['modelValue', 'disabled', 'allowDrop'],
          emits: ['update'],
          render() {
            return h('div', {
              class: 'stub-SortableList',
              'data-key': this.$attrs.key,
              'data-count': this.modelValue?.length ?? 0,
            })
          },
        },
        SortableListItem: { template: '<div><slot /></div>' },
        StatusItem: { template: '<div class="stub-StatusItem" />' },
        StatusForm: {
          name: 'StatusForm',
          props: ['moduleName'],
          emits: ['submit'],
          render() {
            return h('div', { class: 'stub-StatusForm' })
          },
        },
        DisabledItemList: {
          name: 'DisabledItemList',
          props: ['items'],
          render() {
            return h('div', {
              class: 'stub-DisabledItemList',
              'data-count': this.items?.length ?? 0,
            })
          },
        },
      },
    },
  })
}

describe('change-statuses.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('availableStages', () => {
    it('uses changeStages() for moduleName=change', () => {
      const wrapper = mountChangeStatuses({ moduleName: 'change' })
      // 4 stages × 2 (top + bottom) DisabledItemLists = 8; sortable lists = 4
      expect(wrapper.findAll('.stub-SortableList')).toHaveLength(4)
    })

    it('uses releaseStages() for moduleName=release', () => {
      const wrapper = mountChangeStatuses({ moduleName: 'release' })
      expect(wrapper.findAll('.stub-SortableList')).toHaveLength(1)
    })
  })

  describe('partitioning by stage', () => {
    it('top-disabled = order=-1 && !canDelete (per stage)', () => {
      const items = [
        { id: 1, stage: 'submitted', order: -1, canDelete: false }, // top-disabled
        { id: 2, stage: 'submitted', order: 1, canDelete: true }, // sortable
        { id: 3, stage: 'submitted', order: 2, canDelete: false }, // bottom-disabled
        { id: 4, stage: 'approval', order: -1, canDelete: false }, // approval top-disabled
      ]
      const wrapper = mountChangeStatuses({ moduleName: 'change', items })
      // 4 stages × 2 disabled lists = 8 total; 4 with content
      const counts = wrapper.findAll('.stub-DisabledItemList').map((w) => Number(w.attributes('data-count')))
      // First per stage is top-disabled, second is bottom-disabled.
      // submitted: top=1, bottom=1 ; approval: top=1, bottom=0 ; close: 0,0 ; review: 0,0
      expect(counts).toEqual([1, 1, 1, 0, 0, 0, 0, 0])
    })

    it('sortable items are sorted by order asc per stage', () => {
      const items = [
        { id: 1, stage: 'submitted', order: 3, canDelete: true },
        { id: 2, stage: 'submitted', order: 1, canDelete: true },
        { id: 3, stage: 'submitted', order: 2, canDelete: true },
      ]
      const wrapper = mountChangeStatuses({ moduleName: 'change', items })
      const sortable = wrapper.findAllComponents({ name: 'SortableList' })[0]
      expect(sortable.props('modelValue').map((i) => i.id)).toEqual([2, 3, 1])
    })
  })

  describe('StatusForm visibility per stage', () => {
    it('hides StatusForm for "approval" and "close" stages, shows it for others', () => {
      const wrapper = mountChangeStatuses({ moduleName: 'change' })
      const forms = wrapper.findAll('.stub-StatusForm')
      // 4 stages, 2 are 'approval' and 'close' — those should not have StatusForm
      expect(forms).toHaveLength(2)
    })
  })

  describe('createFn / updateFn / removeFn', () => {
    it('createFn forwards moduleName to createStatusApi', async () => {
      createStatusApi.mockResolvedValueOnce({})
      const wrapper = mountChangeStatuses()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')({ name: 'X' })
      expect(createStatusApi).toHaveBeenCalledWith('change', { name: 'X' })
    })

    it('updateFn forwards moduleName to updateStatusApi (no refresh on default)', async () => {
      updateStatusApi.mockResolvedValueOnce({ id: 1, default: true })
      const wrapper = mountChangeStatuses()
      const result = await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .props('updateFn')({ id: 1 })
      expect(updateStatusApi).toHaveBeenCalledWith('change', { id: 1 })
      expect(result).toEqual({ id: 1, default: true })
    })

    it('removeFn forwards moduleName to removeStatusApi', async () => {
      removeStatusApi.mockResolvedValueOnce({})
      const wrapper = mountChangeStatuses()
      await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')({ id: 1 })
      expect(removeStatusApi).toHaveBeenCalledWith('change', { id: 1 })
    })
  })

  describe('handleCreateStatus', () => {
    it('injects stage into the submitted payload via StatusForm @submit', async () => {
      const submitFn = vi.fn()
      const wrapper = mount(ChangeStatuses, {
        props: { moduleName: 'change' },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              setup(_, { slots }) {
                return () =>
                  h('div', [
                    slots['list-items']?.({
                      items: [],
                      update: vi.fn(),
                      remove: vi.fn(),
                      replaceAllItems: vi.fn(),
                      replaceItem: vi.fn(),
                      submit: submitFn,
                    }),
                  ])
              },
            },
            MCollapse: { template: '<div><slot /></div>' },
            MCollapsePanel: { template: '<div><slot /></div>' },
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            SortableList: { template: '<div />' },
            SortableListItem: { template: '<div><slot /></div>' },
            StatusItem: { template: '<div />' },
            StatusForm: {
              name: 'StatusForm',
              props: ['moduleName'],
              emits: ['submit'],
              template: '<div class="stub-StatusForm" />',
            },
            DisabledItemList: { template: '<div />' },
          },
        },
      })

      // First StatusForm corresponds to first non-approval/close stage = "submitted"
      const firstForm = wrapper.findAllComponents({ name: 'StatusForm' })[0]
      firstForm.vm.$emit('submit', { name: 'New' })
      await wrapper.vm.$nextTick()
      expect(submitFn).toHaveBeenCalledWith({ name: 'New', stage: 'submitted' })
    })
  })
})

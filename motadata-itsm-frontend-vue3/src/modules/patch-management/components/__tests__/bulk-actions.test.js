/**
 * @testType Component
 * @covers src/modules/patch-management/components/bulk-actions.vue
 * @description Tests rendering, selected item display, and bulk delete behavior including API integration for the BulkActions component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('../../patch-management-api', () => ({
  deleteComputerApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@modules/computer/computer-api', () => ({
  bulkScanEndpointsApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkRebootEndpointsApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkAddTagsEndpointsApi: vi.fn().mockResolvedValue({ successCount: 0, failed: [] }),
  updateAdminCredentialApi: vi.fn().mockResolvedValue({ successCount: 0, failed: [] }),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    props: ['actions'],
    setup(props, { slots }) {
      const hide = globalThis.__hideSpy
      return () =>
        h(
          'div',
          props.actions.map((a) => h('section', { class: `slot-${a}` }, slots[a]?.({ hide })))
        )
    },
  },
}))
vi.mock('@modules/asset-management/components/endpoint-scope/bulk-scan.vue', () => ({
  default: {
    name: 'BulkScan',
    props: ['selectedItemIds', 'bulkScan', 'resource'],
    emits: ['trigger'],
    template: '<i class="bulk-scan" />',
  },
}))
vi.mock('@modules/asset-management/components/endpoint-scope/bulk-reboot.vue', () => ({
  default: {
    name: 'BulkReboot',
    props: ['selectedItemIds', 'bulkReboot', 'resource'],
    emits: ['trigger'],
    template: '<i class="bulk-reboot" />',
  },
}))
vi.mock('@modules/computer/components/action-menu-items/bulk-add-tags.vue', () => ({
  default: {
    name: 'BulkAddTags',
    props: ['selectedItemIds', 'bulkAddTags'],
    emits: ['trigger'],
    template: '<i class="bulk-tags"><slot name="trigger" /></i>',
  },
}))
vi.mock('@modules/computer/components/action-menu-items/configure-credential.vue', () => ({
  default: {
    name: 'ConfigureCredential',
    props: ['updateApi', 'nonMacCount'],
    emits: ['done'],
    methods: {
      open() {
        globalThis.__openSpy()
      },
    },
    template: '<i class="cfg-cred" />',
  },
}))
vi.mock('@/modules/patch-management/components/delete.vue', () => ({
  default: {
    name: 'DeleteAction',
    props: ['bulkDeleteItems', 'showNote'],
    emits: ['trigger'],
    template: '<i class="del" />',
  },
}))

import BulkActions from '../bulk-actions.vue'
import { deleteComputerApi } from '../../patch-management-api'
import {
  bulkAddTagsEndpointsApi,
  bulkScanEndpointsApi,
  bulkRebootEndpointsApi,
  updateAdminCredentialApi,
} from '@modules/computer/computer-api'

describe('BulkActions Component', () => {
  let wrapper

  const defaultProps = {
    selectedItemIds: [1, 2, 3],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('computes actions as [credential, delete] when scan/reboot are not allowed', () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    expect(wrapper.vm.actions).toEqual(['credential', 'delete'])
  })

  it('includes addTags alongside scan/reboot only when allowScanReboot is set', () => {
    wrapper = shallowMount(BulkActions, {
      props: { ...defaultProps, allowScanReboot: true },
    })
    expect(wrapper.vm.actions).toEqual(['scan', 'reboot', 'addTags', 'credential', 'delete'])
  })

  it('handleBulkAddTags calls bulkAddTagsEndpointsApi with the selected ids and tags, then refreshes', async () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    await wrapper.vm.handleBulkAddTags(['finance', 'vip'])
    expect(bulkAddTagsEndpointsApi).toHaveBeenCalledWith([1, 2, 3], ['finance', 'vip'])
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('handleBulkAddTags emits bulk-action-error with enriched failures', async () => {
    bulkAddTagsEndpointsApi.mockResolvedValueOnce({
      successCount: 2,
      failed: [{ id: 2, message: 'Endpoint not found' }],
    })
    wrapper = shallowMount(BulkActions, {
      props: {
        ...defaultProps,
        selectedItemFullDetails: [{ id: 2, name: 'PC-2', hostName: 'host-2' }],
      },
    })
    await wrapper.vm.handleBulkAddTags(['vip'])
    const emitted = wrapper.emitted('bulk-action-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([
      { id: 2, message: 'Endpoint not found', name: 'PC-2', subject: 'host-2' },
    ])
  })

  it('bulkDelete calls deleteComputerApi with selected ids', async () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    await wrapper.vm.bulkDelete()
    expect(deleteComputerApi).toHaveBeenCalledWith([1, 2, 3])
  })

  it('bulkDelete calls refreshList after delete', async () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    await wrapper.vm.bulkDelete()
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('defaults showNote to false', () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    expect(wrapper.props('showNote')).toBe(false)
  })

  it('includes credential regardless of endpoint platform', () => {
    wrapper = shallowMount(BulkActions, {
      props: {
        ...defaultProps,
        selectedItemFullDetails: [{ id: 1, platform: 'windows' }],
      },
    })
    expect(wrapper.vm.actions).toEqual(['credential', 'delete'])
  })

  it('updateCredential saves against all selected ids', async () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    await wrapper.vm.updateCredential({ adminUserName: 'admin' })
    expect(updateAdminCredentialApi).toHaveBeenCalledWith([1, 2, 3], { adminUserName: 'admin' })
  })

  it('updateCredential emits bulk-action-error with enriched failures for non-macOS endpoints, but resolves so the drawer still closes', async () => {
    updateAdminCredentialApi.mockResolvedValueOnce({
      successCount: 1,
      failed: [{ id: 2, message: 'Not a macOS endpoint' }],
    })
    wrapper = shallowMount(BulkActions, {
      props: {
        ...defaultProps,
        selectedItemFullDetails: [
          { id: 1, name: 'Mac-1', platform: 'mac' },
          { id: 2, name: 'Win-2', platform: 'windows', hostName: 'host-2' },
        ],
      },
    })
    await expect(wrapper.vm.updateCredential({ adminUserName: 'admin' })).resolves.toBeTruthy()
    const emitted = wrapper.emitted('bulk-action-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([
      { id: 2, message: 'Not a macOS endpoint', name: 'Win-2', subject: 'host-2' },
    ])
  })

  it('updateCredential does not emit bulk-action-error when all endpoints succeed', async () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    await wrapper.vm.updateCredential({ adminUserName: 'admin' })
    expect(wrapper.emitted('bulk-action-error')).toBeFalsy()
  })

  it('handleCredentialDone refreshes the list', () => {
    wrapper = shallowMount(BulkActions, { props: defaultProps })
    wrapper.vm.handleCredentialDone()
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  describe('menu slots', () => {
    const mountFull = (extra = {}) => {
      globalThis.__hideSpy = vi.fn()
      return mount(BulkActions, {
        props: {
          ...defaultProps,
          allowScanReboot: true,
          selectedItemFullDetails: [
            { id: 1, name: 'Mac-1', platform: 'mac' },
            { id: 2, name: 'Win-2', platform: 'windows', hostName: 'host-2' },
          ],
          ...extra,
        },
      })
    }

    it('renders every action slot with the selected ids', () => {
      const w = mountFull({ showNote: true })
      expect(w.findComponent({ name: 'BulkScan' }).props('selectedItemIds')).toEqual([1, 2, 3])
      expect(w.findComponent({ name: 'BulkScan' }).props('resource')).toBe('endpoints')
      expect(w.findComponent({ name: 'BulkReboot' }).props('resource')).toBe('endpoints')
      expect(w.findComponent({ name: 'DeleteAction' }).props('showNote')).toBe(true)
      expect(w.findComponent({ name: 'ConfigureCredential' }).props('nonMacCount')).toBe(1)
      expect(w.text()).toContain('add_tag')
      expect(w.text()).toContain('credential')
    })

    it('hides the menu when scan, reboot, tags and delete trigger', () => {
      const w = mountFull()
      for (const name of ['BulkScan', 'BulkReboot', 'BulkAddTags', 'DeleteAction']) {
        w.findComponent({ name }).vm.$emit('trigger')
      }
      expect(globalThis.__hideSpy).toHaveBeenCalledTimes(4)
    })

    it('scan and reboot handlers call their APIs, refresh and emit enriched failures', async () => {
      bulkScanEndpointsApi.mockResolvedValueOnce({ failed: [{ id: 2, message: 'scan failed' }] })
      bulkRebootEndpointsApi.mockResolvedValueOnce({
        failed: [{ id: 9, message: 'reboot failed' }],
      })
      const w = mountFull()
      await w.findComponent({ name: 'BulkScan' }).props('bulkScan')()
      await w.findComponent({ name: 'BulkReboot' }).props('bulkReboot')()
      expect(bulkScanEndpointsApi).toHaveBeenCalledWith([1, 2, 3])
      expect(bulkRebootEndpointsApi).toHaveBeenCalledWith([1, 2, 3])
      expect(defaultProps.refreshList).toHaveBeenCalledTimes(2)
      expect(w.emitted('bulk-action-error')).toEqual([
        [[{ id: 2, message: 'scan failed', name: 'Win-2', subject: 'host-2' }]],
        [[{ id: 9, message: 'reboot failed', name: '#9', subject: '' }]],
      ])
    })

    it('scan and reboot do not emit when nothing failed', async () => {
      const w = mountFull()
      await w.findComponent({ name: 'BulkScan' }).props('bulkScan')()
      await w.findComponent({ name: 'BulkReboot' }).props('bulkReboot')()
      expect(w.emitted('bulk-action-error')).toBeFalsy()
    })

    it('credential trigger hides the menu then opens the credential drawer after a delay', () => {
      vi.useFakeTimers()
      try {
        globalThis.__openSpy = vi.fn()
        const w = mountFull()
        const links = w.findAllComponents({ name: 'FlotoAnchorLink' })
        links[links.length - 1].vm.$emit('click')
        expect(globalThis.__hideSpy).toHaveBeenCalledTimes(1)
        expect(globalThis.__openSpy).not.toHaveBeenCalled()
        vi.advanceTimersByTime(400)
        expect(globalThis.__openSpy).toHaveBeenCalledTimes(1)
      } finally {
        vi.useRealTimers()
      }
    })

    it('refreshes the list when the credential drawer is done', () => {
      const w = mountFull()
      w.findComponent({ name: 'ConfigureCredential' }).vm.$emit('done')
      expect(defaultProps.refreshList).toHaveBeenCalled()
    })
  })
})

/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-movement-detail/primary-row-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/modules/asset-management/composables/useAssetMovementStatus', async () => {
  const { ref } = await import('vue')
  return {
    useAssetMovementStatus: () => ({
      currentStatus: ref({ color: '#0a0' }),
      statusLabel: ref('Transfer Approval: Pending'),
    }),
  }
})
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: {
    name: 'DetailMetaRow',
    props: ['entries'],
    template:
      '<div><span v-for="e in entries" :key="e.key" :class="`entry-${e.key}`"><slot name="entry-icon" :entry="e" /></span></div>',
  },
}))

import PrimaryRowV2 from '@/modules/asset-management/components/asset-movement-detail/primary-row-v2.vue'

const UserDrawer = { name: 'FlotoUserDrawer', props: ['userId'], template: '<i class="user" />' }

function mountRow(props = {}) {
  return mount(PrimaryRowV2, {
    props: {
      resource: {
        createdTime: 1,
        movementDate: 2,
        returnableType: 'temporary_transfer',
        approvalStatus: 'pending',
      },
      moduleName: 'asset_movement',
      ...props,
    },
    global: { stubs: { FlotoUserDrawer: UserDrawer, FlotoDot: { template: '<i class="dot" />' } } },
  })
}
const entries = (w) => w.findComponent({ name: 'DetailMetaRow' }).props('entries')

describe('AssetMovementPrimaryRowV2', () => {
  it('lists created, status, movement date, returnable type and approval status', () => {
    const list = entries(mountRow())
    expect(list.map((e) => e.key)).toEqual([
      'createdTime',
      'status',
      'movementDate',
      'returnableType',
      'approvalStatus',
    ])
    expect(list.find((e) => e.key === 'status')).toMatchObject({
      value: 'Transfer Approval: Pending',
      color: '#0a0',
    })
    expect(list.find((e) => e.key === 'returnableType').value).toBe('Temporary Transfer')
  })

  it('adds the approval requester at the end of the row on the approval screen', () => {
    const wrapper = mountRow({ approval: { createdById: 12 } })
    const last = entries(wrapper).at(-1)
    expect(last).toEqual({ key: 'approvalRequester', label: 'approval_requester' })
    const drawer = wrapper.find('.entry-approvalRequester').findComponent(UserDrawer)
    expect(drawer.props('userId')).toBe(12)
  })

  it('has no requester entry off the approval screen', () => {
    expect(entries(mountRow()).some((e) => e.key === 'approvalRequester')).toBe(false)
  })

  it('keeps the coloured dot for status-like entries', () => {
    expect(mountRow().find('.entry-status .dot').exists()).toBe(true)
  })
})

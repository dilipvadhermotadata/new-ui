/**
 * Test type: Component
 * Covers: modules/os-deployment/components/detail/primary-row-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago:${v}` }))
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: {
    name: 'DetailMetaRow',
    props: ['entries'],
    template:
      '<div><span v-for="e in entries" :key="e.key" :class="`entry-${e.key}`"><slot name="entry-icon" :entry="e" /></span></div>',
  },
}))

import PrimaryRowV2 from '@/modules/os-deployment/components/detail/primary-row-v2.vue'

const UserDrawer = {
  name: 'FlotoUserDrawer',
  props: ['userId', 'disabled'],
  template: '<i class="user" />',
}

function mountRow(resource = {}, image = { name: 'IMG-3', displayName: 'Win 11' }) {
  return mount(PrimaryRowV2, {
    props: {
      resource: {
        deploymentType: 'passcode',
        createdById: 5,
        createdTime: 100,
        ...resource,
      },
      image,
    },
    global: { stubs: { FlotoUserDrawer: UserDrawer } },
  })
}

const entries = (w) => w.findComponent({ name: 'DetailMetaRow' }).props('entries')
const entry = (w, key) => entries(w).find((e) => e.key === key)

describe('OsDeploymentPrimaryRowV2', () => {
  it('shows the legacy primary row fields, then the creator line', () => {
    expect(entries(mountRow()).map((e) => e.key)).toEqual([
      'imageId',
      'imageName',
      'deploymentType',
      'appliesTo',
      'createdById',
      'createdTime',
    ])
  })

  it("reads the image id and name from the deployment's image", () => {
    const w = mountRow()
    expect(entry(w, 'imageId')).toMatchObject({ label: 'image_id', value: 'IMG-3' })
    expect(entry(w, 'imageName')).toMatchObject({ label: 'image_name', value: 'Win 11' })
  })

  it('shows dashes before the image has loaded', () => {
    const w = mountRow({}, {})
    expect(entry(w, 'imageId').value).toBe('---')
    expect(entry(w, 'imageName').value).toBe('---')
  })

  it('labels each deployment type as the legacy row did', () => {
    expect(entry(mountRow(), 'deploymentType').value).toBe('passcode_based')
    expect(entry(mountRow({ deploymentType: 'manual' }), 'deploymentType').value).toBe('manual')
    expect(entry(mountRow({ deploymentType: 'other' }), 'deploymentType').value).toBe('other')
    expect(entry(mountRow({ deploymentType: undefined }), 'deploymentType').value).toBe('---')
  })

  it('falls back to all machines for the applies-to scope', () => {
    expect(entry(mountRow(), 'appliesTo').value).toBe('all_machines')
    expect(entry(mountRow({ appliesTo: 'Lab' }), 'appliesTo').value).toBe('Lab')
  })

  it('renders the creator through the read-only user drawer', () => {
    const drawer = mountRow().find('.entry-createdById').findComponent({ name: 'FlotoUserDrawer' })
    expect(drawer.props('userId')).toBe(5)
    expect(drawer.props('disabled')).toBe(true)
  })

  it('shows when it was created, with the relative time', () => {
    expect(entry(mountRow(), 'createdTime')).toMatchObject({
      label: 'created',
      value: 'dt:100',
      suffix: '(ago:100)',
    })
    expect(entry(mountRow({ createdTime: 0 }), 'createdTime')).toMatchObject({
      value: '---',
      suffix: undefined,
    })
  })
})

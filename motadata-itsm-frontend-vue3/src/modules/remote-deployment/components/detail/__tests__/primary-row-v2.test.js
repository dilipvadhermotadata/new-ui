import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}:${Object.values(params).join(',')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))

import PrimaryRowV2 from '@/modules/remote-deployment/components/detail/primary-row-v2.vue'

function mountRow(resource = {}) {
  return shallowMount(PrimaryRowV2, { props: { resource } })
}

const metaRow = (wrapper) => wrapper.findComponent({ name: 'DetailMetaRow' })
const entries = (wrapper) => metaRow(wrapper).props('entries')
const entry = (wrapper, key) => entries(wrapper).find((e) => e.key === key)

describe('RemoteDeploymentPrimaryRowV2 — stage', () => {
  it('maps the stage to its label and the shared dot color', () => {
    const e = entry(mountRow({ remoteDeployStage: 'in_progress' }), 'remoteDeployStage')
    expect(e.value).toBe('In Progress')
    expect(e.color).toBe('var(--secondary-orange)')
  })

  it('falls back to the raw stage when it is not a known option', () => {
    expect(entry(mountRow({ remoteDeployStage: 'nope' }), 'remoteDeployStage').value).toBe('nope')
  })

  it('omits the stage entry entirely when the resource has none', () => {
    expect(entry(mountRow({}), 'remoteDeployStage')).toBeUndefined()
  })
})

describe('RemoteDeploymentPrimaryRowV2 — task type', () => {
  it('maps the origin key to its readable label', () => {
    expect(entry(mountRow({ origin: 'patch_test_task' }), 'origin').value).toBe('Patch Test Task')
  })

  it('falls back to the raw origin when unknown', () => {
    expect(entry(mountRow({ origin: 'nope' }), 'origin').value).toBe('nope')
  })

  it('omits the task type entry when the resource has no origin', () => {
    expect(entry(mountRow({}), 'origin')).toBeUndefined()
  })
})

describe('RemoteDeploymentPrimaryRowV2 — always-present entries', () => {
  // The strip carries exactly the five the design names; deployment policy and
  // configuration type moved to the sidebar's Key Information card.
  it('carries only status, task type, deployment date, install after and expiry', () => {
    const w = mountRow({ remoteDeployStage: 'in_progress', origin: 'patch_test_task' })
    expect(entries(w).map((e) => e.key)).toEqual([
      'remoteDeployStage',
      'origin',
      'deploymentDate',
      'installAfterTime',
      'expireTime',
    ])
  })

  it('formats the date entries', () => {
    const w = mountRow({ installAfterTime: 100, expireTime: 200, createdAt: 300 })
    expect(entry(w, 'installAfterTime').value).toBe('dt(100)')
    expect(entry(w, 'expireTime').value).toBe('dt(200)')
    // No deployment-date field exists on the record; createdAt is what it reads.
    expect(entry(w, 'deploymentDate').value).toBe('dt(300)')
  })

  it('keeps the date entries with --- rather than dropping them when unset', () => {
    const w = mountRow({})
    expect(entry(w, 'installAfterTime').value).toBe('---')
    expect(entry(w, 'expireTime').value).toBe('---')
    expect(entry(w, 'deploymentDate').value).toBe('---')
  })

  it('does not carry the deployment policy as an entry', () => {
    const w = mountRow({ deploymentPolicyId: 9 })
    expect(entry(w, 'deploymentPolicyId')).toBeUndefined()
  })
})

describe('RemoteDeploymentPrimaryRowV2 — configuration type tag', () => {
  it('closes the row with a warning-toned configuration type tag when action is set', () => {
    const w = mountRow({ action: 'install' })
    expect(metaRow(w).props('tags')).toEqual([
      { key: 'action', label: 'configuration_type_value:install', tone: 'warning' },
    ])
  })

  it('renders no tag when the resource has no action', () => {
    expect(metaRow(mountRow({})).props('tags')).toEqual([])
  })
})

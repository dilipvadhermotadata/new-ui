/**
 * Test type: Unit
 * Covers: modules/asset-management/composables/useAssetConfigurationFields.js
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a ? `${k}:${JSON.stringify(a)}` : k), tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

import { useDeploymentPolicyStore } from '@/state/deployment-policy/deploymentPolicyStore'
import {
  useAssetConfigurationFields,
  NOTIFY_EDITABLE_STAGES,
} from '@/modules/asset-management/composables/useAssetConfigurationFields'

function makeApi(propOverrides = {}, opts = {}) {
  const props = {
    resource: {},
    moduleName: 'asset_configuration',
    disabled: false,
    ...propOverrides,
  }
  const emit = vi.fn()
  const api = useAssetConfigurationFields(props, {
    emit,
    searchQuery: ref(''),
    fieldFilter: ref('all'),
    isPinned: () => false,
    ...opts,
  })
  return { api, emit }
}

describe('useAssetConfigurationFields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const store = useDeploymentPolicyStore()
    store.policies = [{ id: 3, name: 'Weekend' }]
    store.loaded = true
  })

  it('carries every legacy primary-row and sidebar field, in their order', () => {
    const { api } = makeApi({ resource: { assetConfiguration: 'usb' } })
    expect(api.unpinnedFieldKeysBySection.value).toEqual({
      key: [
        'remoteDeployStage',
        'origin',
        'deploymentPolicyId',
        'installAfterTime',
        'expireTime',
        'assetConfiguration',
        'notifiedTechnicians',
        'enableRetryForFail',
        'retryCount',
      ],
      system: ['createdById', 'createdAt', 'updatedAt'],
    })
  })

  it('reads the stage, task type and policy as the legacy row did', () => {
    const { api } = makeApi({
      resource: { remoteDeployStage: 'in_progress', origin: 'manual', deploymentPolicyId: 3 },
    })
    expect(api.fieldProps('remoteDeployStage')).toEqual({
      text: 'In Progress',
      color: 'var(--secondary-orange)',
    })
    expect(api.fieldProps('origin').text).toBe('manual')
    expect(api.fieldProps('deploymentPolicyId').text).toBe('Weekend')
  })

  it("shows '---' for unset values", () => {
    const { api } = makeApi()
    for (const key of [
      'remoteDeployStage',
      'origin',
      'deploymentPolicyId',
      'installAfterTime',
      'expireTime',
      'retryCount',
    ]) {
      expect(api.fieldProps(key).text).toBe('---')
    }
  })

  it('formats dates with their relative time in the system card', () => {
    const { api } = makeApi({ resource: { installAfterTime: 5, createdAt: 1, updatedAt: 2 } })
    expect(api.fieldProps('installAfterTime').text).toBe('dt:5')
    expect(api.fieldProps('createdAt')).toEqual({ text: 'dt:1', subText: 'ta:1' })
    expect(api.fieldProps('updatedAt')).toEqual({ text: 'dt:2', subText: 'ta:2' })
  })

  it('reads retry settings as enabled/disabled and the count', () => {
    const { api } = makeApi({ resource: { enableRetryForFail: true, retryCount: 3 } })
    expect(api.fieldProps('enableRetryForFail').text).toBe('enabled')
    expect(api.fieldProps('retryCount').text).toBe('3')
    expect(makeApi().api.fieldProps('enableRetryForFail').text).toBe('disabled')
  })

  it.each(NOTIFY_EDITABLE_STAGES)('keeps Notify To editable in %s', (stage) => {
    const { api } = makeApi({ resource: { remoteDeployStage: stage } })
    expect(api.fieldComponent('notifiedTechnicians')).toBe('FlotoTechnicianPicker')
    expect(api.fieldProps('notifiedTechnicians').disabled).toBe(false)
    expect(api.fieldProps('notifiedTechnicians').placeholder).toBeUndefined()
  })

  it.each(['completed', 'cancelled', 'expired', 'partial_completed'])(
    'locks Notify To once %s',
    (stage) => {
      const { api } = makeApi({ resource: { remoteDeployStage: stage } })
      expect(api.fieldProps('notifiedTechnicians').disabled).toBe(true)
      expect(api.fieldProps('notifiedTechnicians').placeholder).toBe('---')
    }
  )

  it('locks Notify To on a disabled host', () => {
    const { api } = makeApi({ resource: { remoteDeployStage: 'draft' }, disabled: true })
    expect(api.fieldProps('notifiedTechnicians').disabled).toBe(true)
  })

  it('emits a Notify To change as a patch', () => {
    const { api, emit } = makeApi({ resource: { remoteDeployStage: 'draft' } })
    api.fieldProps('notifiedTechnicians')['onUpdate:modelValue']([1, 2])
    expect(emit).toHaveBeenCalledWith('update:model-value', { notifiedTechnicians: [1, 2] })
  })

  it('shows the last updater only when the record names one', () => {
    expect(
      makeApi({ resource: { lastUpdatedByData: {} } }).api.unpinnedFieldKeys.value
    ).not.toContain('lastUpdatedBy')
    expect(
      makeApi({ resource: { lastUpdatedByData: { id: 2 } } }).api.unpinnedFieldKeys.value
    ).toContain('lastUpdatedBy')
  })

  it('moves pinned fields out of their section', () => {
    const { api } = makeApi({}, { isPinned: (k) => k === 'retryCount' })
    expect(api.pinnedFieldKeys.value).toEqual(['retryCount'])
    expect(api.unpinnedFieldKeysBySection.value.key).not.toContain('retryCount')
  })

  it('filters by label search and by filled/empty', () => {
    const search = makeApi({}, { searchQuery: ref('retry') }).api
    expect(search.unpinnedFieldKeys.value).toEqual(['enableRetryForFail', 'retryCount'])
    const filled = makeApi(
      { resource: { origin: 'manual', retryCount: 2 } },
      { fieldFilter: ref('filled') }
    ).api
    expect(filled.unpinnedFieldKeys.value).toEqual(['origin', 'retryCount'])
  })
})

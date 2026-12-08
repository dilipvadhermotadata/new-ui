import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago(${v})` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))

const { isPortalLogin } = vi.hoisted(() => ({ isPortalLogin: { value: false } }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin }),
}))

const { policyOptions } = vi.hoisted(() => ({
  policyOptions: { value: [{ key: 9, text: 'Weekly Policy', value: 9 }] },
}))
vi.mock('@/state/deployment-policy/deploymentPolicyStore', () => ({
  useDeploymentPolicyStore: () => ({
    get options() {
      return policyOptions.value
    },
  }),
}))

import { useRemoteDeploymentFields } from '../useRemoteDeploymentFields'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'

const baseResource = {
  id: 1,
  remoteDeployStage: 'in_progress',
  origin: 'patch_test_task',
  deploymentPolicyId: 9,
  installAfterTime: 1000,
  expireTime: 2000,
  action: 'install',
  notifiedTechnicians: [4],
  enableRetryForFail: true,
  retryCount: 3,
  createdAt: 111,
  updatedAt: 222,
  createdById: 55,
  lastUpdatedByData: { id: 66, name: 'Ann' },
}

function setup(resource = {}, opts = {}) {
  isPortalLogin.value = opts.portal || false
  const props = { resource: { ...baseResource, ...resource }, disabled: opts.disabled || false }
  const searchQuery = ref(opts.search || '')
  const pinned = new Set(opts.pinned || [])
  const emit = vi.fn()
  const api = useRemoteDeploymentFields(props, {
    emit,
    searchQuery,
    isPinned: (k) => pinned.has(k),
  })
  return { ...api, emit, searchQuery, props }
}

// One case per FIELD_DEFS entry: right label, right component.
const FIELD_CASES = [
  ['remoteDeployStage', 'status', ReadonlyDotValue],
  ['origin', 'task_type', ReadonlyFieldValue],
  ['deploymentPolicyId', 'deployment_policy', ReadonlyFieldValue],
  ['installAfterTime', 'install_after', ReadonlyFieldValue],
  ['expireTime', 'expiry_date', ReadonlyFieldValue],
  ['action', 'configuration_type', ReadonlyFieldValue],
  ['notifiedTechnicians', 'notify_to', 'FlotoTechnicianPicker'],
  ['enableRetryForFail', 'retry_failed_configuration', ReadonlyFieldValue],
  ['retryCount', 'retry_count', ReadonlyFieldValue],
  ['createdDate', 'created_date', ReadonlyFieldValue],
  ['lastUpdatedDate', 'last_updated_date', ReadonlyFieldValue],
  ['createdBy', 'created_by', 'FlotoUserDrawer'],
  ['lastUpdatedBy', 'last_updated_by', 'FlotoUserDrawer'],
]

describe('useRemoteDeploymentFields — field table', () => {
  it.each(FIELD_CASES)('%s renders with the right label and component', (key, label, comp) => {
    const { fieldLabel, fieldComponent } = setup()
    expect(fieldLabel(key)).toBe(label)
    expect(fieldComponent(key)).toBe(comp)
  })

  it('exposes every field in legacy display order', () => {
    const { unpinnedFieldKeys } = setup()
    expect(unpinnedFieldKeys.value).toEqual(FIELD_CASES.map(([k]) => k))
  })
})

describe('useRemoteDeploymentFields — value mapping', () => {
  it('maps the stage to its label and shared dot color', () => {
    const { fieldProps } = setup()
    expect(fieldProps('remoteDeployStage')).toEqual({
      text: 'In Progress',
      color: 'var(--secondary-orange)',
    })
  })

  it('maps the origin key to its readable label', () => {
    expect(setup().fieldProps('origin').text).toBe('Patch Test Task')
  })

  it('resolves the deployment policy id to its name from the store', () => {
    expect(setup().fieldProps('deploymentPolicyId').text).toBe('Weekly Policy')
  })

  it('falls back to --- when the policy id is not in the store', () => {
    expect(setup({ deploymentPolicyId: 404 }).fieldProps('deploymentPolicyId').text).toBe('---')
  })

  it('formats dates and pairs them with a relative sub-line', () => {
    const { fieldProps } = setup()
    expect(fieldProps('createdDate')).toEqual({ text: 'dt(111)', subText: 'ago(111)' })
    expect(fieldProps('lastUpdatedDate')).toEqual({ text: 'dt(222)', subText: 'ago(222)' })
  })

  it('shows --- for missing dates without a sub-line', () => {
    const { fieldProps } = setup({ createdAt: undefined, installAfterTime: undefined })
    expect(fieldProps('createdDate')).toEqual({ text: '---', subText: undefined })
    expect(fieldProps('installAfterTime').text).toBe('---')
  })

  it('renders the retry toggle as enabled/disabled', () => {
    expect(setup().fieldProps('enableRetryForFail').text).toBe('enabled')
    expect(setup({ enableRetryForFail: false }).fieldProps('enableRetryForFail').text).toBe(
      'disabled'
    )
  })

  it('keeps a zero retry count instead of falling back to ---', () => {
    expect(setup({ retryCount: 0 }).fieldProps('retryCount').text).toBe('0')
    expect(setup({ retryCount: null }).fieldProps('retryCount').text).toBe('---')
  })

  it('passes user references through to FlotoUserDrawer', () => {
    const { fieldProps } = setup()
    expect(fieldProps('createdBy')).toMatchObject({ userId: 55, showAvatar: true })
    expect(fieldProps('lastUpdatedBy')).toMatchObject({ user: { id: 66, name: 'Ann' } })
  })

  // The legacy sidebar let technicians open the user drawer and only froze it
  // for portal logins; keep that rather than hard-disabling both.
  it('leaves the user drawers openable for a technician login', () => {
    const { fieldProps } = setup()
    expect(fieldProps('createdBy').disabled).toBe(false)
    expect(fieldProps('lastUpdatedBy').disabled).toBe(false)
  })

  it('freezes the user drawers for a portal login', () => {
    const { fieldProps } = setup({}, { portal: true })
    expect(fieldProps('createdBy').disabled).toBe(true)
    expect(fieldProps('lastUpdatedBy').disabled).toBe(true)
  })

  // options-map's configurationTypeOptions text is untranslated English, so the
  // action key itself is what gets translated — as the legacy tag row did.
  it('translates the configuration type rather than using the options-map text', () => {
    expect(setup().fieldProps('action').text).toBe('install')
    expect(setup({ action: 'uninstall' }).fieldProps('action').text).toBe('uninstall')
  })
})

describe('useRemoteDeploymentFields — conditional fields', () => {
  it('hides configuration type when the resource has no action', () => {
    const { unpinnedFieldKeys } = setup({ action: undefined })
    expect(unpinnedFieldKeys.value).not.toContain('action')
  })
})

describe('useRemoteDeploymentFields — notify-to editability', () => {
  const editable = ['draft', 'ready_to_deploy', 'in_progress']

  it.each(editable)('leaves Notify To editable while the stage is %s', (stage) => {
    expect(setup({ remoteDeployStage: stage }).fieldProps('notifiedTechnicians').disabled).toBe(
      false
    )
  })

  it.each(['completed', 'expired', 'cancelled', 'partial_completed'])(
    'freezes Notify To once the stage is %s',
    (stage) => {
      const p = setup({ remoteDeployStage: stage }).fieldProps('notifiedTechnicians')
      expect(p.disabled).toBe(true)
      expect(p.placeholder).toBe('---')
    }
  )

  it('freezes Notify To when the whole page is disabled, even in an editable stage', () => {
    const { fieldProps } = setup({ remoteDeployStage: 'draft' }, { disabled: true })
    expect(fieldProps('notifiedTechnicians').disabled).toBe(true)
  })

  // The panel body scrolls, so the dropdown has to render at the body or it
  // gets clipped — the legacy sidebar passed the same container and placement.
  it('escapes the technician dropdown out of the scrolling panel', () => {
    const p = setup().fieldProps('notifiedTechnicians')
    expect(p.getPopupContainer).toBeTypeOf('function')
    expect(p.popoverPlacement).toBe('bottomRight')
  })

  it('emits update:model-value when the technician picker changes', () => {
    const { fieldProps, emit } = setup()
    fieldProps('notifiedTechnicians')['onUpdate:modelValue']([1, 2])
    expect(emit).toHaveBeenCalledWith('update:model-value', { notifiedTechnicians: [1, 2] })
  })
})

describe('useRemoteDeploymentFields — search and pinning', () => {
  it('filters fields by label', () => {
    const { unpinnedFieldKeys } = setup({}, { search: 'retry' })
    expect(unpinnedFieldKeys.value).toEqual(['enableRetryForFail', 'retryCount'])
  })

  it('is case-insensitive', () => {
    expect(setup({}, { search: 'RETRY_COUNT' }).unpinnedFieldKeys.value).toEqual(['retryCount'])
  })

  it('splits pinned fields out of the unpinned list', () => {
    const { pinnedFieldKeys, unpinnedFieldKeys } = setup({}, { pinned: ['retryCount'] })
    expect(pinnedFieldKeys.value).toEqual(['retryCount'])
    expect(unpinnedFieldKeys.value).not.toContain('retryCount')
  })

  it('does not surface a pinned field that the search excludes', () => {
    const { pinnedFieldKeys } = setup({}, { pinned: ['retryCount'], search: 'status' })
    expect(pinnedFieldKeys.value).toEqual([])
  })
})

describe('useRemoteDeploymentFields — unknown keys', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns undefined label/component and empty props', () => {
    const { fieldLabel, fieldComponent, fieldProps } = setup()
    expect(fieldLabel('nope')).toBeUndefined()
    expect(fieldComponent('nope')).toBeUndefined()
    expect(fieldProps('nope')).toEqual({})
  })
})

describe('useRemoteDeploymentFields — section grouping', () => {
  const SYSTEM = ['createdDate', 'lastUpdatedDate', 'createdBy', 'lastUpdatedBy']

  it('routes the audit fields to system and everything else to key', () => {
    const { unpinnedFieldKeysBySection } = setup()
    expect(unpinnedFieldKeysBySection.value.system).toEqual(SYSTEM)
    expect(unpinnedFieldKeysBySection.value.key).toEqual(
      FIELD_CASES.map(([k]) => k).filter((k) => !SYSTEM.includes(k))
    )
  })

  it('preserves the display order within each section', () => {
    const { unpinnedFieldKeys, unpinnedFieldKeysBySection } = setup()
    const { key, system } = unpinnedFieldKeysBySection.value
    expect([...key, ...system]).toEqual(unpinnedFieldKeys.value)
  })

  it('always exposes both buckets, even when a search empties one', () => {
    const { unpinnedFieldKeysBySection } = setup({}, { search: 'retry' })
    expect(unpinnedFieldKeysBySection.value).toEqual({
      key: ['enableRetryForFail', 'retryCount'],
      system: [],
    })
  })

  it('keeps pinned fields out of both sections', () => {
    const { unpinnedFieldKeysBySection } = setup({}, { pinned: ['retryCount', 'createdBy'] })
    expect(unpinnedFieldKeysBySection.value.key).not.toContain('retryCount')
    expect(unpinnedFieldKeysBySection.value.system).toEqual([
      'createdDate',
      'lastUpdatedDate',
      'lastUpdatedBy',
    ])
  })

  it('drops a field from its section when the resource hides it', () => {
    const { unpinnedFieldKeysBySection } = setup({ action: undefined })
    expect(unpinnedFieldKeysBySection.value.key).not.toContain('action')
  })
})

// FlotoUserDrawer renders a placeholder avatar for a user that does not exist,
// so every user field has to hand it a dash to fall back to.
describe('useRemoteDeploymentFields — user fields', () => {
  it.each([['createdBy'], ['lastUpdatedBy']])('%s gives the user drawer a --- fallback', (key) => {
    const { fieldComponent, fieldProps } = setup({ createdById: undefined })
    expect(fieldComponent(key)).toBe('FlotoUserDrawer')
    expect(fieldProps(key).defaultText).toBe('---')
  })
})

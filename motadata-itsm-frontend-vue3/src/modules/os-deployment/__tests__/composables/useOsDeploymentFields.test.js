/**
 * Test type: Unit
 * Covers: modules/os-deployment/composables/useOsDeploymentFields.js
 */
import { describe, it, expect, vi } from 'vitest'
import { ref, reactive } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago:${v}` }))

import {
  useOsDeploymentFields,
  deploymentTypeText,
  appliesToText,
  FIELD_SECTIONS,
} from '@/modules/os-deployment/composables/useOsDeploymentFields'

const t = (k) => k

function setup(
  resource = {},
  { image = { name: 'IMG-1', displayName: 'Win 11' }, pins = [] } = {}
) {
  const props = reactive({
    resource: {
      deploymentType: 'passcode',
      passcode: 'ABC123',
      startTime: 10,
      expiryTime: 20,
      passcodeExpiryDate: 'Oct 30',
      passcodeExpiryRemaining: '2 days',
      isPasscodeExpired: false,
      createdById: 5,
      createdTime: 1,
      updatedTime: 2,
      ...resource,
    },
    image,
  })
  const searchQuery = ref('')
  const pinned = ref(pins)
  const fields = useOsDeploymentFields(props, {
    searchQuery,
    isPinned: (k) => pinned.value.includes(k),
  })
  return { props, searchQuery, pinned, ...fields }
}

describe('deploymentTypeText / appliesToText', () => {
  it('labels the deployment types as the legacy primary row did', () => {
    expect(deploymentTypeText(t, 'passcode')).toBe('passcode_based')
    expect(deploymentTypeText(t, 'manual')).toBe('manual')
    expect(deploymentTypeText(t, 'odd')).toBe('odd')
    expect(deploymentTypeText(t, undefined)).toBe('---')
  })

  it('defaults the scope to all machines', () => {
    expect(appliesToText(t, undefined)).toBe('all_machines')
    expect(appliesToText(t, 'Lab')).toBe('Lab')
  })
})

describe('useOsDeploymentFields', () => {
  it('covers every sectioned field with a definition', () => {
    const { fieldLabel } = setup()
    for (const key of [...FIELD_SECTIONS.key, ...FIELD_SECTIONS.system]) {
      expect(fieldLabel(key)).toBeTruthy()
    }
  })

  it('renders the read-only values from the deployment and its image', () => {
    const { fieldProps, fieldComponent } = setup()
    expect(fieldProps('deploymentType')).toEqual({ text: 'passcode_based' })
    expect(fieldProps('imageId')).toEqual({ text: 'IMG-1' })
    expect(fieldProps('imageName')).toEqual({ text: 'Win 11' })
    expect(fieldProps('appliesTo')).toEqual({ text: 'all_machines' })
    expect(fieldProps('startTime')).toEqual({ text: 'dt:10' })
    expect(fieldProps('createdTime')).toEqual({ text: 'dt:1', subText: 'ago:1' })
    expect(fieldProps('updatedTime')).toEqual({ text: 'dt:2', subText: 'ago:2' })
    expect(fieldComponent('createdById')).toBe('FlotoUserDrawer')
    expect(fieldProps('createdById')).toMatchObject({ userId: 5, showAvatar: true, disabled: true })
  })

  it('shows dashes for unset dates and a missing image', () => {
    const { fieldProps } = setup({ startTime: 0, createdTime: 0, updatedTime: 0 }, { image: {} })
    expect(fieldProps('startTime')).toEqual({ text: '---' })
    expect(fieldProps('createdTime')).toEqual({ text: '---', subText: undefined })
    expect(fieldProps('updatedTime')).toEqual({ text: '---', subText: undefined })
    expect(fieldProps('imageId')).toEqual({ text: '---' })
    expect(fieldProps('imageName')).toEqual({ text: '---' })
  })

  it('feeds the passcode expiry row from the computed expiry fields', () => {
    const { fieldProps, fieldLabel, fieldComponent } = setup()
    expect(fieldLabel('passcodeExpiry')).toBe('passcode_expired_in')
    expect(fieldComponent('passcodeExpiry').name).toBe('OsDeploymentPasscodeExpiryValue')
    expect(fieldProps('passcodeExpiry')).toEqual({
      startTime: 10,
      expiryTime: 20,
      expiryDate: 'Oct 30',
      remaining: '2 days',
      isExpired: false,
    })
    expect(fieldProps('passcode')).toEqual({ passcode: 'ABC123' })
  })

  it('relabels the expiry and hides the passcode once it has expired', () => {
    const { fieldLabel, unpinnedFieldKeysBySection } = setup({ isPasscodeExpired: true })
    expect(fieldLabel('passcodeExpiry')).toBe('passcode_expired')
    expect(unpinnedFieldKeysBySection.value.key).toContain('passcodeExpiry')
    expect(unpinnedFieldKeysBySection.value.key).not.toContain('passcode')
  })

  it('shows no passcode rows for a manual deployment', () => {
    const { unpinnedFieldKeysBySection } = setup({ deploymentType: 'manual' })
    expect(unpinnedFieldKeysBySection.value.key).toEqual([
      'deploymentType',
      'imageId',
      'imageName',
      'appliesTo',
      'startTime',
    ])
  })

  it('splits pinned fields out of their section', () => {
    const { pinnedFieldKeys, unpinnedFieldKeysBySection } = setup({}, { pins: ['createdById'] })
    expect(pinnedFieldKeys.value).toEqual(['createdById'])
    expect(unpinnedFieldKeysBySection.value.system).toEqual(['createdTime', 'updatedTime'])
  })

  it('matches the search against labels, case-insensitively', () => {
    const { searchQuery, unpinnedFieldKeysBySection } = setup()
    searchQuery.value = 'PASSCODE'
    expect(unpinnedFieldKeysBySection.value.key).toEqual(['passcodeExpiry', 'passcode'])
    expect(unpinnedFieldKeysBySection.value.system).toEqual([])
  })

  it('follows the resource when it is replaced after a refresh', () => {
    const { props, fieldProps } = setup()
    props.resource = { ...props.resource, deploymentType: 'manual' }
    expect(fieldProps('deploymentType')).toEqual({ text: 'manual' })
  })
})

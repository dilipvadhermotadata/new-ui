import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { DEPLOYMENT_TYPE } from '@/data/os-deployment'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import PasscodeExpiryValue from '../components/detail/sidebar-v2/passcode-expiry-value.vue'
import PasscodeValue from '../components/detail/sidebar-v2/passcode-value.vue'

// Shared by the meta strip and the sidebar so both read a value the same way.
export function deploymentTypeText(t, deploymentType) {
  if (deploymentType === DEPLOYMENT_TYPE.PASSCODE) return t('passcode_based')
  if (deploymentType === DEPLOYMENT_TYPE.MANUAL) return t('manual')
  return deploymentType || '---'
}

export function appliesToText(t, appliesTo) {
  return appliesTo || t('all_machines')
}

// Key Information = the legacy primary row, then the legacy sidebar's passcode
// block and start date; System Information = the rest of that sidebar.
export const FIELD_SECTIONS = {
  key: [
    'deploymentType',
    'imageId',
    'imageName',
    'appliesTo',
    'startTime',
    'passcodeExpiry',
    'passcode',
  ],
  system: ['createdTime', 'createdById', 'updatedTime'],
}

/**
 * FIELD_DEFS for the OS deployment sidebar. Every field is read-only, as on the
 * legacy page: start/expiry change only through the header's edit drawer.
 */
export function useOsDeploymentFields(props, { searchQuery, isPinned }) {
  const { t, tc } = useI18n()

  const r = computed(() => props.resource || {})
  const img = computed(() => props.image || {})
  const isPasscodeBased = computed(() => r.value.deploymentType === DEPLOYMENT_TYPE.PASSCODE)

  const dateWithAgo = (ts) => ({
    text: ts ? datetime(ts) : '---',
    subText: ts ? timeago(ts) : undefined,
  })

  const FIELD_DEFS = {
    deploymentType: {
      label: () => t('deployment_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: deploymentTypeText(t, r.value.deploymentType) }),
    },
    imageId: {
      label: () => t('image_id'),
      component: ReadonlyFieldValue,
      props: () => ({ text: img.value.name || '---' }),
    },
    imageName: {
      label: () => t('image_name'),
      component: ReadonlyFieldValue,
      props: () => ({ text: img.value.displayName || '---' }),
    },
    appliesTo: {
      label: () => t('deployment_applies_to'),
      component: ReadonlyFieldValue,
      props: () => ({ text: appliesToText(t, r.value.appliesTo) }),
    },
    startTime: {
      label: () => t('start_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: r.value.startTime ? datetime(r.value.startTime) : '---' }),
    },
    passcodeExpiry: {
      when: () => isPasscodeBased.value,
      label: () => (r.value.isPasscodeExpired ? t('passcode_expired') : t('passcode_expired_in')),
      component: PasscodeExpiryValue,
      props: () => ({
        startTime: r.value.startTime,
        expiryTime: r.value.expiryTime,
        expiryDate: r.value.passcodeExpiryDate,
        remaining: r.value.passcodeExpiryRemaining,
        isExpired: !!r.value.isPasscodeExpired,
      }),
    },
    // An expired passcode is no longer shown at all, as on the legacy sidebar.
    passcode: {
      when: () => isPasscodeBased.value && !r.value.isPasscodeExpired,
      label: () => t('generated_passcode'),
      component: PasscodeValue,
      props: () => ({ passcode: r.value.passcode }),
    },
    createdTime: {
      label: () => t('created_time'),
      component: ReadonlyFieldValue,
      props: () => dateWithAgo(r.value.createdTime),
    },
    createdById: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: r.value.createdById,
        showAvatar: true,
        size: 16,
        disabled: true,
        defaultText: '---',
      }),
    },
    updatedTime: {
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => dateWithAgo(r.value.updatedTime),
    },
  }

  const FIELD_ORDER = Object.keys(FIELD_DEFS)

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    return FIELD_DEFS[key]?.component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  function isVisible(key) {
    if (!searchQuery.value) return true
    return fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())
  }

  const isDefined = (key) => {
    const def = FIELD_DEFS[key]
    return !!def && (!def.when || def.when())
  }

  const visibleFieldKeys = computed(() =>
    FIELD_ORDER.filter((key) => isDefined(key) && isVisible(key))
  )
  const pinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => isPinned(key)))

  const unpinnedFieldKeysBySection = computed(() =>
    Object.fromEntries(
      Object.entries(FIELD_SECTIONS).map(([section, keys]) => [
        section,
        keys.filter((key) => isDefined(key) && isVisible(key) && !isPinned(key)),
      ])
    )
  )

  return {
    pinnedFieldKeys,
    unpinnedFieldKeysBySection,
    fieldLabel,
    fieldComponent,
    fieldProps,
    isVisible,
  }
}

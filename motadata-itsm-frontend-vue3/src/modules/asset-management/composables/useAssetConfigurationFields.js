import { computed, toRef } from 'vue'
import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import { useAssetConfigurationDisplay } from '@/modules/asset-management/composables/useAssetConfigurationDisplay'

// Stages during which the legacy sidebar left Notify To editable.
export const NOTIFY_EDITABLE_STAGES = ['draft', 'ready_to_deploy', 'in_progress']

// Key Information follows the legacy primary row then its sidebar; System holds
// the bookkeeping the legacy header and sidebar footer showed.
const FIELD_SECTIONS = {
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
  system: ['createdById', 'createdAt', 'updatedAt', 'lastUpdatedBy'],
}

/**
 * FIELD_DEFS for the asset configuration sidebar (same shape as useAssetMovementFields).
 * Only Notify To is editable, and only while the deployment can still notify.
 */
export function useAssetConfigurationFields(props, { emit, searchQuery, fieldFilter, isPinned }) {
  const { t, tc } = useI18n()
  const r = computed(() => props.resource || {})
  const { stageLabel, stageColor, originLabel, deploymentPolicyLabel } =
    useAssetConfigurationDisplay(toRef(props, 'resource'))

  // Legacy gated this on stage alone; `disabled` also locks it on a read-only host.
  const notifyDisabled = computed(
    () => props.disabled || !NOTIFY_EDITABLE_STAGES.includes(r.value.remoteDeployStage)
  )

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const dateText = (ts) => (ts ? datetime(ts) : '---')

  const FIELD_DEFS = {
    remoteDeployStage: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => ({ text: stageLabel.value, color: stageColor.value }),
    },
    origin: {
      label: () => tc('task_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: originLabel.value }),
    },
    deploymentPolicyId: {
      label: () => tc('deployment_policy'),
      component: ReadonlyFieldValue,
      props: () => ({ text: deploymentPolicyLabel.value }),
    },
    installAfterTime: {
      label: () => t('install_after'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateText(r.value.installAfterTime) }),
    },
    expireTime: {
      label: () => t('expiry_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateText(r.value.expireTime) }),
    },
    assetConfiguration: {
      when: () => !!r.value.assetConfiguration,
      label: () => t('configuration_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: t(r.value.assetConfiguration) }),
    },
    notifiedTechnicians: {
      label: () => t('notify_to'),
      component: 'FlotoTechnicianPicker',
      props: () => ({
        modelValue: r.value.notifiedTechnicians,
        multiple: true,
        asInput: true,
        inputClasses: 'material-input-no-border',
        getPopupContainer,
        popoverPlacement: 'bottomRight',
        disabled: notifyDisabled.value,
        placeholder: notifyDisabled.value ? '---' : undefined,
        'onUpdate:modelValue': (val) => handleFieldChange({ notifiedTechnicians: val }),
      }),
    },
    enableRetryForFail: {
      label: () => t('retry_failed_configuration'),
      component: ReadonlyFieldValue,
      props: () => ({ text: r.value.enableRetryForFail ? tc('enabled') : tc('disabled') }),
    },
    retryCount: {
      label: () => t('retry_count'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: r.value.retryCount == null ? '---' : String(r.value.retryCount),
      }),
    },
    createdById: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: r.value.createdById,
        showAvatar: true,
        size: 16,
        defaultText: '---',
      }),
    },
    createdAt: {
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: dateText(r.value.createdAt),
        subText: r.value.createdAt ? timeago(r.value.createdAt) : undefined,
      }),
    },
    updatedAt: {
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: dateText(r.value.updatedAt),
        subText: r.value.updatedAt ? timeago(r.value.updatedAt) : undefined,
      }),
    },
    lastUpdatedBy: {
      when: () => !!r.value.lastUpdatedByData?.id,
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({ user: r.value.lastUpdatedByData, showAvatar: true, size: 16 }),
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

  // Read-only rows render '---' when unset, so "filled" looks at the record.
  const FIELD_VALUE_KEY = { lastUpdatedBy: 'lastUpdatedByData' }
  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', {
      value: r.value[FIELD_VALUE_KEY[key] || key],
      required: false,
    })
  }

  const isDefined = (key) => {
    const def = FIELD_DEFS[key]
    return def && (!def.when || def.when())
  }

  const visibleFieldKeys = computed(() =>
    FIELD_ORDER.filter((key) => isDefined(key) && isVisible(key))
  )
  const pinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => isPinned(key)))
  const unpinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => !isPinned(key)))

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
    unpinnedFieldKeys,
    unpinnedFieldKeysBySection,
    fieldLabel,
    fieldComponent,
    fieldProps,
    isVisible,
    handleFieldChange,
  }
}

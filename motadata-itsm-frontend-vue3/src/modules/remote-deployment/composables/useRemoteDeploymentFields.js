import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { useAuthComputed } from '@/state/auth/helpers'
import { useDeploymentPolicyStore } from '@/state/deployment-policy/deploymentPolicyStore'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import {
  remoteDeployStageOptions,
  remoteDeployStageColor,
  originOptions,
} from '@/modules/remote-deployment/helpers/options-map'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'

// Stages during which the legacy sidebar left the Notify To picker editable;
// afterwards the deployment is finished and its notification list is frozen.
const NOTIFY_EDITABLE_STAGES = ['draft', 'ready_to_deploy', 'in_progress']

// Field dispatch for the sidebar's properties panel — mirrors usePatchFields.js's
// shape: one FIELD_DEFS table holds every field's label/component/props together.
// Ported field-by-field from the legacy detail primary-row/sidebar pair (deleted
// in this change), in that display order.
export function useRemoteDeploymentFields(props, { emit, searchQuery, isPinned }) {
  const { t, tc } = useI18n()
  const { isPortalLogin } = useAuthComputed()
  const deploymentPolicyStore = useDeploymentPolicyStore()

  const STAGE_LABEL = Object.fromEntries(remoteDeployStageOptions().map((o) => [o.key, o.text]))
  const STAGE_COLOR = remoteDeployStageColor()
  const ORIGIN_LABEL = Object.fromEntries(originOptions().map((o) => [o.key, o.text]))

  const stageLabel = computed(
    () => STAGE_LABEL[props.resource.remoteDeployStage] || props.resource.remoteDeployStage
  )
  const stageColor = computed(() => STAGE_COLOR[props.resource.remoteDeployStage])

  // The legacy row rendered a disabled DeploymentPolicyPicker purely to resolve
  // the id to its name; read the same store directly instead of mounting a
  // picker that can never be opened.
  const deploymentPolicyLabel = computed(() => {
    const id = props.resource.deploymentPolicyId
    if (!id) return undefined
    return (deploymentPolicyStore.options.find((o) => o.key === id) || {}).text
  })

  // Legacy sidebar froze the picker once the deployment left its editable
  // stages, independently of the page-level `disabled` prop.
  const notifyDisabled = computed(
    () => props.disabled || !NOTIFY_EDITABLE_STAGES.includes(props.resource.remoteDeployStage)
  )

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const FIELD_DEFS = {
    remoteDeployStage: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => ({ text: stageLabel.value, color: stageColor.value }),
    },
    origin: {
      label: () => tc('task_type'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: ORIGIN_LABEL[props.resource.origin] || props.resource.origin || '---',
      }),
    },
    deploymentPolicyId: {
      label: () => tc('deployment_policy'),
      component: ReadonlyFieldValue,
      props: () => ({ text: deploymentPolicyLabel.value || '---' }),
    },
    installAfterTime: {
      label: () => tc('install_after'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.installAfterTime ? datetime(props.resource.installAfterTime) : '---',
      }),
    },
    expireTime: {
      label: () => tc('expiry_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.expireTime ? datetime(props.resource.expireTime) : '---',
      }),
    },
    action: {
      when: () => !!props.resource.action,
      label: () => t('configuration_type'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: tc(props.resource.action),
      }),
    },
    notifiedTechnicians: {
      label: () => t('notify_to'),
      component: 'FlotoTechnicianPicker',
      props: () => ({
        modelValue: props.resource.notifiedTechnicians,
        multiple: true,
        asInput: true,
        inputClasses: 'material-input-no-border',
        // The panel scrolls, so the dropdown has to escape it to the body.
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
      props: () => ({
        text: props.resource.enableRetryForFail ? tc('enabled') : tc('disabled'),
      }),
    },
    retryCount: {
      label: () => t('retry_count'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.retryCount == null ? '---' : String(props.resource.retryCount),
      }),
    },
    createdDate: {
      section: 'system',
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.createdAt ? datetime(props.resource.createdAt) : '---',
        subText: props.resource.createdAt ? timeago(props.resource.createdAt) : undefined,
      }),
    },
    lastUpdatedDate: {
      section: 'system',
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.updatedAt ? datetime(props.resource.updatedAt) : '---',
        subText: props.resource.updatedAt ? timeago(props.resource.updatedAt) : undefined,
      }),
    },
    createdBy: {
      section: 'system',
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.createdById,
        showAvatar: true,
        size: 16,
        disabled: isPortalLogin.value,
        defaultText: '---',
      }),
    },
    lastUpdatedBy: {
      section: 'system',
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        user: props.resource.lastUpdatedByData,
        showAvatar: true,
        size: 16,
        disabled: isPortalLogin.value,
        defaultText: '---',
      }),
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

  const visibleFieldKeys = computed(() =>
    FIELD_ORDER.filter((key) => {
      const def = FIELD_DEFS[key]
      if (def.when && !def.when()) return false
      return isVisible(key)
    })
  )
  const pinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => isPinned(key)))
  const unpinnedFieldKeys = computed(() => visibleFieldKeys.value.filter((key) => !isPinned(key)))

  // Unpinned fields grouped into the panel's cards; a field without its own
  // `section` belongs to Key Information. Pinned fields appear in neither —
  // they move to the Pinned Fields card above both.
  const unpinnedFieldKeysBySection = computed(() =>
    unpinnedFieldKeys.value.reduce(
      (acc, key) => {
        acc[FIELD_DEFS[key].section || 'key'].push(key)
        return acc
      },
      { key: [], system: [] }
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

import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { KnowledgeStatusOptions } from '@utils/status'
import { kbStatusColor, kbApprovalStatusColor } from '@/modules/knowledge/helpers/options-map'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'

// Same FIELD_DEFS shape as usePatchFields.js. Every `when: () => !isPortal`
// mirrors a read.vue `!isPortalLogin` gate (P1) — don't drop one unchecked.
export function useKnowledgeFields(props, { emit, searchQuery, isPinned }) {
  const { t, tc } = useI18n()

  const STATUS_COLOR = kbStatusColor()
  const APPROVAL_COLOR = kbApprovalStatusColor()

  // Inside the computed, not at setup: on a cold load the module translator
  // resolves later, freezing a setup-built map at the raw key.
  const statusLabel = computed(() => {
    const found = KnowledgeStatusOptions().find((o) => o.key === props.resource.status)
    return (found && found.text) || props.resource.status || '---'
  })
  const statusColor = computed(() => STATUS_COLOR[props.resource.status])

  const approvalLabel = computed(() => {
    const s = props.resource.approvalStatus
    return s ? tc(s) : '---'
  })
  const approvalColor = computed(() => APPROVAL_COLOR[props.resource.approvalStatus])

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const FIELD_DEFS = {
    status: {
      label: () => t('status'),
      component: ReadonlyDotValue,
      props: () => ({ text: statusLabel.value, color: statusColor.value }),
    },
    approvalStatus: {
      when: () => !props.isPortal && !!props.resource.approvalStatus,
      label: () => t('approval_status'),
      component: ReadonlyDotValue,
      props: () => ({ text: approvalLabel.value, color: approvalColor.value }),
    },
    createdDate: {
      when: () => !props.isPortal,
      label: () => t('created_on'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.createdAt ? datetime(props.resource.createdAt) : '---',
      }),
    },
    lastUpdatedBy: {
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        user: props.resource.lastUpdatedByData,
        showAvatar: true,
        size: 16,
        // read.vue passes `:disabled="isPortalLogin"` — a requester can see who
        // last touched the article but can't open their user drawer.
        disabled: props.isPortal,
      }),
    },
    lastUpdatedDate: {
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.updatedAt ? datetime(props.resource.updatedAt) : '---',
      }),
    },
    folder: {
      when: () => !props.isPortal,
      label: () => tc('folder'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.folderName || '---' }),
    },
    author: {
      when: () => !props.isPortal,
      label: () => tc('author'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.owner,
        showAvatar: true,
        size: 16,
      }),
    },
    // Read count/time are Analytics tiles in the reference, not fields here.
    tags: {
      when: () => !props.isPortal,
      label: () => t('tags'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.resource.tags || [],
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        // Read-only with nothing set renders '---', like the other value rows.
        showEmpty: true,
        // read.vue renders tags read-only; the port must not add a new edit
        // surface as a side effect of the layout change.
        disabled: true,
      }),
    },
    expiryDate: {
      when: () => !props.isPortal && !!props.resource.expiryDate,
      label: () => t('expiry_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: datetime(props.resource.expiryDate) }),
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
    return (fieldLabel(key) || '').toLowerCase().includes(searchQuery.value.toLowerCase())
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

  return {
    pinnedFieldKeys,
    unpinnedFieldKeys,
    fieldLabel,
    fieldComponent,
    fieldProps,
    isVisible,
    handleFieldChange,
  }
}

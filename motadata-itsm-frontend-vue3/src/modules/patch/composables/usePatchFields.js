import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import bytes from '@/filters/bytes'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import {
  patchCategoryOptions,
  patchSeverityColor,
  patchApprovalStatusOptions,
  patchApprovalStatusColor,
  patchUploadStatusOptions,
} from '@/modules/patch/helpers/options-map'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import ReadonlyLinkValue from '@/components/detail-field-row/readonly-link-value.vue'
import ReadonlyCveValue from '@/components/detail-field-row/readonly-cve-value.vue'
import PatchCategoryPicker from '@/components/data-picker/patch-category-picker.vue'

// Field dispatch for the "Key Information" section — mirrors useTicketFields.js's
// shape: one FIELD_DEFS table holds every field's label/component/props
// together (instead of three separate label/component/props lookups keyed by
// the same field names). Ported field-by-field from the legacy sidebar.vue.
export function usePatchFields(props, { emit, searchQuery, isPinned }) {
  const { t, tc } = useI18n()

  const SEVERITY_COLOR = patchSeverityColor()
  const CATEGORY_LABEL = Object.fromEntries(patchCategoryOptions().map((o) => [o.key, o.text]))
  const UPLOAD_STATUS_LABEL = Object.fromEntries(
    patchUploadStatusOptions().map((o) => [o.key, o.text])
  )

  const APPROVAL_COLOR = patchApprovalStatusColor()
  const APPROVAL_LABEL = Object.fromEntries(
    patchApprovalStatusOptions().map((o) => [o.key, o.text])
  )

  // These enum values are themselves translation keys, so they read straight
  // from i18n rather than through their pickers' option maps.
  const enumLabel = (value) => (value ? t(value) : '---')

  const categoryLabel = computed(
    () => CATEGORY_LABEL[props.resource.category] || props.resource.category
  )
  const severityLabel = computed(() => {
    const s = props.resource.severity
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : undefined
  })
  const severityColor = computed(() => SEVERITY_COLOR[props.resource.severity])
  const approvalLabel = computed(
    () => APPROVAL_LABEL[props.resource.approvalStatus] || props.resource.approvalStatus
  )
  const approvalColor = computed(() => APPROVAL_COLOR[props.resource.approvalStatus])

  // Same rule as the legacy primary row: only a manual patch's category is
  // user-set, and publishing freezes it.
  const categoryEditable = computed(
    () =>
      !props.disabled && props.resource.source === 'manual' && props.resource.status !== 'published'
  )

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  // ── FIELD_DEFS — one entry per field: label, component (or a getter when it
  // swaps between a picker and read-only text), props, and an optional `when`
  // gate. Tags and a manual draft's category are editable; the rest is
  // read-only text built from `props.resource`. ──
  const FIELD_DEFS = {
    patchCategory: {
      label: () => t('patch_category'),
      component: () => (categoryEditable.value ? PatchCategoryPicker : ReadonlyFieldValue),
      props: () =>
        categoryEditable.value
          ? {
              modelValue: props.resource.category,
              asInput: false,
              inputClasses: 'material-input-no-border',
              getPopupContainer,
              'onUpdate:modelValue': (val) => handleFieldChange({ category: val }),
            }
          : { text: categoryLabel.value || '---' },
    },
    severity: {
      label: () => t('severity'),
      component: ReadonlyDotValue,
      props: () => ({ text: severityLabel.value, color: severityColor.value }),
    },
    approvalStatus: {
      label: () => t('approval_status'),
      component: ReadonlyDotValue,
      props: () => ({ text: approvalLabel.value, color: approvalColor.value }),
    },
    testStatus: {
      label: () => t('test_status'),
      component: ReadonlyFieldValue,
      props: () => ({ text: enumLabel(props.resource.testStatus) }),
    },
    releaseDate: {
      label: () => tc('release_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.releaseDate
          ? datetime(props.resource.releaseDate, undefined, false)
          : '---',
      }),
    },
    kbId: {
      label: () => tc('kb_number'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.kbId || '---' }),
      // KB numbers are Windows-only; matches the meta strip's condition.
      when: () => props.resource.platform === 'windows',
    },
    superseded: {
      label: () => t('superseded_status'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.superseded ? tc('yes') : tc('no') }),
    },
    bulletinId: {
      label: () => t('bulletin_id'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.bulletinId || '---' }),
    },
    referenceUrl: {
      label: () => t('reference_url'),
      component: ReadonlyLinkValue,
      props: () => ({ href: props.resource.supportUrl, text: props.resource.supportUrl }),
    },
    resolvedCves: {
      label: () => t('resolved_cves'),
      component: ReadonlyCveValue,
      props: () => ({ value: props.resource.resolvedCves, label: t('resolved_cves') }),
    },
    tags: {
      label: () => t('tags'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.resource.tags,
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        // Read-only with nothing set renders '---', like the other value rows.
        showEmpty: true,
        disabled: props.disabled,
        linkAddButton: true,
        // The sidebar's value column is narrow enough that the tags wrap; the
        // picker only spaces them horizontally, so wrapped rows touch without
        // this.
        useYMargin: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ tags: val }),
      }),
    },
    uuid: {
      label: () => t('uuid'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.uuid || '---' }),
    },
    arch: {
      label: () => tc('architecture'),
      component: ReadonlyFieldValue,
      props: () => ({ text: enumLabel(props.resource.arch) }),
    },
    source: {
      label: () => tc('source'),
      component: ReadonlyFieldValue,
      props: () => ({ text: enumLabel(props.resource.source) }),
    },
    status: {
      label: () => t('status'),
      component: ReadonlyFieldValue,
      props: () => ({ text: enumLabel(props.resource.status) }),
    },
    uploadStatus: {
      label: () => t('upload_status'),
      component: ReadonlyFieldValue,
      props: () => {
        const status = props.resource.uploadStatus
        return { text: (status && (UPLOAD_STATUS_LABEL[status] || status)) || '---' }
      },
      // Only a manual patch's files are uploaded by the user.
      when: () => props.resource.source === 'manual',
    },
    downloadStatus: {
      label: () => t('download_status'),
      component: ReadonlyFieldValue,
      props: () => ({ text: enumLabel(props.resource.downloadStatus) }),
    },
    downloadOn: {
      label: () => t('download_on'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.downloadOn ? datetime(props.resource.downloadOn) : '---',
      }),
    },
    downloadSize: {
      label: () => t('download_size'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.downloadSize
          ? bytes(props.resource.downloadSize, undefined, true)
          : '---',
      }),
    },
    rebootBehaviour: {
      label: () => t('reboot_required'),
      component: ReadonlyFieldValue,
      props: () => ({ text: enumLabel(props.resource.rebootBehaviour) }),
    },
    supportUninstallation: {
      label: () => t('support_uninstallation'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.patchUnInstallationSupported ? tc('yes') : tc('no') }),
    },
    approvedBy: {
      label: () => t('approved_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.approvedBy,
        showAvatar: true,
        size: 16,
        defaultText: '---',
      }),
    },
    approvedOn: {
      label: () => t('approved_on'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.approvedOn ? datetime(props.resource.approvedOn) : '---',
      }),
    },
    patchType: {
      when: () => !!props.resource.patchType,
      label: () => t('patch_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: tc(props.resource.patchType) }),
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
        userId: props.resource.createdBy,
        showAvatar: true,
        size: 16,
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
        defaultText: '---',
      }),
    },
  }

  const FIELD_ORDER = Object.keys(FIELD_DEFS)

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    const component = FIELD_DEFS[key]?.component
    return typeof component === 'function' ? component() : component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  // Search filters by field label — mirrors the old sidebar.vue's plain
  // per-field template (no data-driven field list upstream).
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

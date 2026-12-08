import { computed } from 'vue'
import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import { baselineStatusOtions } from '@/modules/asset-management/helpers/option-map'

/** The status option ({ text, color }) the legacy BaselineStatusPicker showed. */
export function baselineStatusOption(status) {
  return baselineStatusOtions().find((o) => o.key === status) || {}
}

// Key Information mirrors the legacy primary row's order; `system` is the bookkeeping card.
const FIELD_SECTIONS = {
  key: ['status', 'assetTypeId', 'publishedDate', 'totalAssociatedAssetCount', 'technicianIds'],
  system: ['createdById', 'createdAt', 'updatedAt'],
}

/**
 * FIELD_DEFS for the baseline sidebar (same shape as useAssetMovementFields).
 * Every field is read-only, as on the legacy page: a baseline changes only
 * through its edit form or the Publish action.
 */
export function useBaselineFields(props, { searchQuery, fieldFilter, isPinned }) {
  const { t, tc } = useI18n()

  const r = computed(() => props.resource || {})
  const withAgo = (ts) => (ts ? { text: datetime(ts), subText: timeago(ts) } : { text: '---' })

  const FIELD_DEFS = {
    status: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => {
        const option = baselineStatusOption(r.value.status)
        return { text: option.text || '---', color: option.color }
      },
    },
    assetTypeId: {
      label: () => tc('asset_type'),
      component: 'FlotoAssetTypePicker',
      props: () => ({
        modelValue: r.value.assetTypeId,
        placeholder: '---',
        disabled: true,
        asInput: false,
        inputClasses: 'material-input-no-border',
      }),
    },
    publishedDate: {
      label: () => t('published_on'),
      component: ReadonlyFieldValue,
      props: () => ({ text: r.value.publishedDate ? datetime(r.value.publishedDate) : '---' }),
    },
    totalAssociatedAssetCount: {
      label: () => tc('total_asset', 2),
      component: ReadonlyFieldValue,
      props: () => ({ text: String(r.value.totalAssociatedAssetCount || 0) }),
    },
    technicianIds: {
      label: () => t('notify_to'),
      component: 'FlotoTechnicianPicker',
      getComponent: () =>
        (r.value.technicianIds || []).length ? 'FlotoTechnicianPicker' : ReadonlyFieldValue,
      props: () =>
        (r.value.technicianIds || []).length
          ? {
              modelValue: r.value.technicianIds,
              size: 'default',
              asTag: true,
              disabled: true,
              multiple: true,
              wrap: false,
            }
          : { text: '---' },
    },
    createdById: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({ userId: r.value.createdById, showAvatar: true, size: 16 }),
    },
    createdAt: {
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => withAgo(r.value.createdAt),
    },
    updatedAt: {
      label: () => t('updated_on'),
      component: ReadonlyFieldValue,
      props: () => withAgo(r.value.updatedAt),
    },
  }

  const FIELD_ORDER = Object.keys(FIELD_DEFS)

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label()
  }
  function fieldComponent(key) {
    const def = FIELD_DEFS[key]
    return def?.getComponent ? def.getComponent() : def?.component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  // Baselines have no form, so no field is ever "required".
  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', { value: r.value[key], required: false })
  }

  const isDefined = (key) => !!FIELD_DEFS[key]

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
  }
}

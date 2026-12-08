import { computed } from 'vue'
import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import {
  SURVEY_STATUS_LABEL_KEY,
  SURVEY_SOURCE_LABEL_KEY,
  surveyStatusColor,
} from '@/modules/user-survey/helpers/options-map'

// Key Information carries the legacy header rows (status, assignee, duration, tags)
// and the editable sidebar pickers; `more` holds the read-only audience block.
const FIELD_SECTIONS = {
  key: [
    'surveyStatus',
    'owner',
    'surveyStartDate',
    'surveyEndDate',
    'serviceCatalogId',
    'departmentId',
    'companyId',
    'locationId',
    'tags',
  ],
  more: ['totalAudience', 'externalEmails', 'requesterGroup', 'source'],
  system: ['updatedAt', 'lastCancelledTime', 'lastClosedTime', 'createdBy', 'createdAt'],
}

/**
 * FIELD_DEFS for the user survey sidebar (same shape as useAssetMovementFields).
 * Edit gates are the legacy ones: status is never edited here (only through the
 * actions), every editable picker locks on `disabled` (closed/cancelled survey).
 */
export function useUserSurveyFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, isRequiredFn }
) {
  const { t, tc } = useI18n()
  const { isPortalLogin } = useAuthComputed()
  const { enableMsp } = useMspConfigComputed()

  const STATUS_COLOR = surveyStatusColor()
  const r = computed(() => props.resource || {})

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  // Legacy duration printed the absolute values; the server can store them signed.
  const surveyDate = (ts) => (ts ? datetime(Math.abs(ts)) : '---')
  const stamp = (ts) => ({
    text: ts ? datetime(ts) : '---',
    subText: ts ? timeago(ts) : undefined,
  })

  // Legacy sidebar pickers listened to `change`, so these do too.
  function pickerProps(valueKey, extra = {}) {
    return {
      modelValue: r.value[valueKey],
      inputClasses: 'material-input-no-border',
      popoverPlacement: 'bottomRight',
      disabled: props.disabled,
      placeholder: props.disabled ? '---' : undefined,
      getPopupContainer,
      onChange: (val) => handleFieldChange({ [valueKey]: val }),
      ...extra,
    }
  }

  const FIELD_DEFS = {
    surveyStatus: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => ({
        text: SURVEY_STATUS_LABEL_KEY[r.value.surveyStatus]
          ? t(SURVEY_STATUS_LABEL_KEY[r.value.surveyStatus])
          : undefined,
        color: STATUS_COLOR[r.value.surveyStatus],
      }),
    },
    owner: {
      label: () => tc('assignee'),
      component: 'FlotoTechnicianPicker',
      props: () => ({
        modelValue: r.value.owner,
        asInput: true,
        inputClasses: 'material-input-no-border',
        getPopupContainer,
        disabled: props.disabled,
        placeholder: props.disabled ? '---' : undefined,
        'onUpdate:modelValue': (val) => handleFieldChange({ owner: val }),
      }),
    },
    surveyStartDate: {
      label: () => t('survey_start_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: surveyDate(r.value.surveyStartDate) }),
    },
    surveyEndDate: {
      label: () => t('survey_end_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: surveyDate(r.value.surveyEndDate) }),
    },
    serviceCatalogId: {
      label: () => tc('service_catalog'),
      component: ServiceCatalogPicker,
      props: () => pickerProps('serviceCatalogId', { asInput: true }),
    },
    departmentId: {
      label: () => tc('department'),
      component: 'FlotoDepartmentPicker',
      props: () => pickerProps('departmentId', { asInput: true }),
    },
    companyId: {
      when: () => !!enableMsp.value,
      label: () => tc('company'),
      component: CompanyPicker,
      props: () => pickerProps('companyId', { asInput: true }),
    },
    locationId: {
      label: () => tc('location'),
      component: 'FlotoLocationPicker',
      props: () => pickerProps('locationId', { class: 'material-input-no-border w-full' }),
    },
    tags: {
      label: () => t('tags'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: r.value.tags,
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        showEmpty: true,
        disabled: props.disabled,
        linkAddButton: true,
        // Wrapped tag rows touch in the narrow column without the vertical margin.
        useYMargin: true,
        onChange: (val) => handleFieldChange({ tags: val }),
      }),
    },
    // The audience is fixed at launch, so the legacy block was read-only throughout.
    totalAudience: {
      label: () => t('audience'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: r.value.totalAudience != null ? String(r.value.totalAudience) : '---',
      }),
    },
    externalEmails: {
      label: () => tc('email_plural', 2),
      component: 'FlotoTagsInput',
      props: () => ({
        modelValue: r.value.externalEmails,
        type: 'email',
        maxVisible: 1,
        class: 'material-input-no-border',
        compact: true,
        disabled: true,
        showEmpty: true,
      }),
    },
    requesterGroup: {
      label: () => t('requester_group'),
      component: 'FlotoRequesterGroupPicker',
      props: () => ({
        modelValue: r.value.requesterGroup,
        class: 'read-only material-input-no-border w-full',
        inputClasses: 'material-input-no-border',
        disabled: true,
        placeholder: '---',
        multiple: true,
        asInput: true,
      }),
    },
    source: {
      label: () => t('source'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: SURVEY_SOURCE_LABEL_KEY[r.value.source]
          ? t(SURVEY_SOURCE_LABEL_KEY[r.value.source])
          : '---',
      }),
    },
    updatedAt: {
      when: () => !isPortalLogin.value,
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => stamp(r.value.updatedAt),
    },
    lastCancelledTime: {
      when: () => r.value.lastCancelledTime > 0,
      label: () => t('cancled_date'),
      component: ReadonlyFieldValue,
      props: () => stamp(r.value.lastCancelledTime),
    },
    lastClosedTime: {
      when: () => r.value.lastClosedTime > 0,
      label: () => t('closed_date'),
      component: ReadonlyFieldValue,
      props: () => stamp(r.value.lastClosedTime),
    },
    createdBy: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({ userId: r.value.createdBy, showAvatar: true, size: 16 }),
    },
    createdAt: {
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => stamp(r.value.createdAt),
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

  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', {
      value: r.value[key],
      required: isRequiredFn?.(key),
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

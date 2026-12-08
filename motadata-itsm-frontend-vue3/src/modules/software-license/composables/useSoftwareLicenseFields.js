import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import ProductPicker from '@/components/data-picker/product-picker.vue'
import SoftwareLicenseTypePicker from '@/components/data-picker/software-license-type-picker.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import { licenseTypeSystemNameMap } from '@/modules/software-license/helpers/license-type'
import { matchesFieldFilter } from '@/composables/useFieldFilter'

// These types license exactly one seat, so picking one pins the purchase count,
// as the legacy primary row did.
const SINGLE_SEAT_TYPES = [
  licenseTypeSystemNameMap.SINGLE_MACHINE,
  licenseTypeSystemNameMap.NODE_LOCKED,
  licenseTypeSystemNameMap.SINGLE_USER,
  licenseTypeSystemNameMap.OEM,
]

// The prototype keeps this panel to the two identifying fields — dates, cost and
// keys live on the Overview's License Info card. No `more` fields, so no "View more".
const FIELD_SECTIONS = {
  key: ['productId', 'licenceTypeId'],
  more: [],
  system: ['createdBy', 'createdAt'],
}

// Same FIELD_DEFS shape as usePurchaseFields.js. `fieldFilter` is optional
// (all | empty | filled); callers without one see every field.
export function useSoftwareLicenseFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, isRequiredFn }
) {
  const { t, tc } = useI18n()

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  // `selected` carries the whole option; the picker also fires it for the value
  // it mounts with, which must not turn into a save.
  function handleLicenseTypeSelected(option) {
    if (!option || option.id === props.resource.licenceTypeId) return
    const singleSeat = SINGLE_SEAT_TYPES.includes(option.systemName || option.name)
    handleFieldChange({ licenceTypeId: option.id, ...(singleSeat ? { purchaseCount: 1 } : {}) })
  }

  const FIELD_DEFS = {
    productId: {
      label: () => tc('product'),
      component: ProductPicker,
      props: () => ({
        modelValue: props.resource.productId,
        asInput: false,
        textOnly: true,
        disabled: true,
        placeholder: '---',
      }),
    },
    licenceTypeId: {
      label: () => t('license_type'),
      component: SoftwareLicenseTypePicker,
      props: () => ({
        modelValue: props.resource.licenceTypeId,
        asInput: true,
        allowClear: false,
        inputClasses: 'material-input-no-border',
        getPopupContainer,
        disabled: props.disabled,
        placeholder: props.disabled ? '---' : undefined,
        onSelected: handleLicenseTypeSelected,
      }),
    },
    createdBy: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.createdBy,
        showAvatar: true,
        size: 16,
      }),
    },
    createdAt: {
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.createdAt ? datetime(props.resource.createdAt) : '---',
        subText: props.resource.createdAt ? timeago(props.resource.createdAt) : undefined,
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
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', {
      value: props.resource?.[key],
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

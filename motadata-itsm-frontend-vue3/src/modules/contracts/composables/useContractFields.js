import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { h, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { useAuthComputed } from '@/state/auth/helpers'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import ContractTypePicker from '@/components/data-picker/contract-type-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import ParentContractValue from '@/modules/contracts/components/detail/parent-contract-value.vue'
import {
  contractStatusColor,
  contractSignatureStatusColor,
} from '@/modules/contracts/helpers/options-map'

// VendorPicker renders nothing without a #trigger slot, and slots can't travel through
// PinnableFieldRow's `componentProps` — so the catalog code would be dropped.
// Editable, as the legacy primary row's vendor picker was.
const VendorFieldValue = (props) =>
  h(
    VendorPicker,
    { ...props, allowClear: false, asInput: false },
    {
      trigger: (slotData) =>
        slotData.currentItem
          ? `${slotData.currentItem.name}: ${slotData.currentItem.text}`
          : props.placeholder,
    }
  )
VendorFieldValue.props = ['modelValue', 'placeholder', 'disabled', 'onUpdate:modelValue']

// Key Information shows `key` fields and folds `more` behind "View more"; `system`
// is the bookkeeping card. Order follows the prototype, then legacy detail/sidebar.vue.
const FIELD_SECTIONS = {
  key: [
    'status',
    'contractNumber',
    'activationStartTime',
    'activationEndTime',
    'maintainceCost',
    'contractTypeId',
    'vendorId',
    'tags',
  ],
  more: ['technicianId', 'departmentId', 'parentId', 'renewed', 'digitalSignatureApprovalStatus'],
  system: [
    'updatedAt',
    'lastDigitalSignatureApprovedDate',
    'createdBy',
    'createdAt',
    'lastUpdatedBy',
  ],
}

// Same FIELD_DEFS shape as usePurchaseFields.js. `fieldFilter` is optional
// (all | empty | filled); callers without one see every field.
export function useContractFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, isRequiredFn }
) {
  const { t, tc } = useI18n()
  const { isPortalLogin } = useAuthComputed()
  const { formatCurrency } = useCurrencyFormatter()

  const STATUS_COLOR = contractStatusColor()
  const SIGNATURE_COLOR = contractSignatureStatusColor()

  const date = (value) => (value ? datetime(value, undefined, false) : '---')
  const dateTime = (value) => (value ? datetime(value) : '---')
  // The legacy rows showed '---' for a zero cost as well as for none.
  const money = (amount) =>
    amount ? formatCurrency(amount, props.resource.currencyId, 'code') : '---'

  const pickerProps = () => ({
    asInput: true,
    inputClasses: 'material-input-no-border',
    getPopupContainer,
    disabled: props.disabled,
    placeholder: props.disabled ? '---' : undefined,
  })

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const FIELD_DEFS = {
    status: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => ({
        text: props.resource.contractStatus ? tc(props.resource.contractStatus) : '---',
        color: STATUS_COLOR[props.resource.contractStatus],
      }),
    },
    contractNumber: {
      label: () => t('contract_number'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.contractNumber || '---' }),
    },
    activationStartTime: {
      label: () => t('contract_start_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: date(props.resource.activationStartTime) }),
    },
    activationEndTime: {
      label: () => t('contract_end_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: date(props.resource.activationEndTime) }),
    },
    maintainceCost: {
      label: () => tc('cost'),
      component: ReadonlyFieldValue,
      props: () => ({ text: money(props.resource.maintainceCost) }),
    },
    contractTypeId: {
      label: () => t('contract_type'),
      component: ContractTypePicker,
      props: () => ({
        ...pickerProps(),
        modelValue: props.resource.contractTypeId,
        allowClear: false,
        'onUpdate:modelValue': (val) => handleFieldChange({ contractTypeId: val }),
      }),
    },
    vendorId: {
      label: () => tc('vendor'),
      component: VendorFieldValue,
      props: () => ({
        modelValue: props.resource.vendorId,
        disabled: props.disabled,
        placeholder: '---',
        'onUpdate:modelValue': (val) => handleFieldChange({ vendorId: val }),
      }),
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
        // Tags wrap in the narrow sidebar column and the picker only spaces them
        // horizontally, so wrapped rows touch without this.
        useYMargin: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ tags: val }),
      }),
    },
    technicianId: {
      label: () => tc('owner'),
      component: 'FlotoTechnicianPicker',
      props: () => ({
        ...pickerProps(),
        modelValue: props.resource.technicianId,
        popoverPlacement: 'bottomRight',
        'onUpdate:modelValue': (val) => handleFieldChange({ technicianId: val }),
      }),
    },
    departmentId: {
      label: () => tc('department'),
      component: 'FlotoDepartmentPicker',
      props: () => ({
        ...pickerProps(),
        modelValue: props.resource.departmentId,
        'onUpdate:modelValue': (val) => handleFieldChange({ departmentId: val }),
      }),
    },
    parentId: {
      label: () => t('parent_contract'),
      component: ParentContractValue,
      props: () => ({
        modelValue: props.resource.parentId || undefined,
        contractId: props.resource.id,
        disabled: props.disabled,
        // 0 clears the parent, which is what the legacy tag's remove sent too.
        onChange: (val) => handleFieldChange({ parentId: val || 0 }),
      }),
    },
    renewed: {
      label: () => t('renewed'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.renewed ? t('yes') : t('no') }),
    },
    digitalSignatureApprovalStatus: {
      when: () => !!props.resource.digitalSignatureApprovalStatus,
      label: () => tc('signature'),
      component: ReadonlyDotValue,
      props: () => ({
        text: t(props.resource.digitalSignatureApprovalStatus),
        color: SIGNATURE_COLOR[props.resource.digitalSignatureApprovalStatus],
      }),
    },
    updatedAt: {
      when: () => !isPortalLogin.value,
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: dateTime(props.resource.updatedAt),
        subText: props.resource.updatedAt ? timeago(props.resource.updatedAt) : undefined,
      }),
    },
    lastDigitalSignatureApprovedDate: {
      when: () => !isPortalLogin.value,
      label: () => t('last_signed_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: dateTime(props.resource.lastDigitalSignatureApprovedDate) }),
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
        text: dateTime(props.resource.createdAt),
        subText: props.resource.createdAt ? timeago(props.resource.createdAt) : undefined,
      }),
    },
    lastUpdatedBy: {
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        user: props.resource.lastUpdatedByData,
        showAvatar: true,
        size: 16,
        // Requesters can't open a technician's profile, as on the legacy sidebar.
        disabled: isPortalLogin.value,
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

  // Read-only money/date fields render '---' when unset, so "filled" has to look
  // at the record, not the rendered text.
  const FIELD_VALUE_KEY = {
    status: 'contractStatus',
    lastUpdatedBy: 'lastUpdatedByData',
  }
  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', {
      value: props.resource?.[FIELD_VALUE_KEY[key] || key],
      required: isRequiredFn?.(FIELD_VALUE_KEY[key] || key),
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

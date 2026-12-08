import { computed, h, toRef } from 'vue'
import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { useI18n } from '@/composables/useI18n'
import { useStatusMethods } from '@/state/status/helpers'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import Constants from '@/constants'
import {
  assetMovementTypeOptions,
  assetTypeOptions,
  returnableTypeOptions,
  transferTypeOptions,
  assetMovementApprovalStatusColor,
} from '@/modules/asset-management/helpers/option-map'
import { useAssetMovementStatus } from '@/modules/asset-management/composables/useAssetMovementStatus'

// VendorPicker renders nothing without a #trigger slot, and slots can't travel
// through PinnableFieldRow's `componentProps` (typed String | Object, so no functional component).
const VendorFieldValue = {
  name: 'VendorFieldValue',
  props: ['modelValue', 'placeholder'],
  setup(props) {
    return () =>
      h(
        VendorPicker,
        {
          modelValue: props.modelValue,
          placeholder: props.placeholder,
          allowClear: false,
          asInput: false,
          disabled: true,
        },
        { trigger: (slotData) => (slotData.currentItem || {}).name || '---' }
      )
  },
}

// Key Information shows `key` and folds `more` behind "View more"; `system` is
// the bookkeeping card. Order follows the legacy header rows, then its sidebar.
const FIELD_SECTIONS = {
  key: [
    'status',
    'movementType',
    'movementDate',
    'returnableType',
    'fromLocation',
    'toLocation',
    'fromDepartment',
    'toDepartment',
    'vendorId',
    'expectedDate',
  ],
  more: ['approvalStatus', 'referenceNumber', 'assetType', 'approvalStage'],
  system: ['closedDate', 'updatedTime', 'createdById', 'createdTime', 'lastUpdatedBy'],
}

const isTransfer = (r) => r.movementType === 'asset_transfer'

/**
 * FIELD_DEFS for the asset movement sidebar (same shape as usePurchaseFields).
 * Edit gates are the legacy primary/secondary rows' rules, unchanged: a transfer's
 * "from" side locks once the draft is submitted, its "to" side once received.
 */
export function useAssetMovementFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, isRequiredFn }
) {
  const { t, tc } = useI18n()
  const { findStatusFromId } = useStatusMethods()

  const APPROVAL_COLOR = assetMovementApprovalStatusColor()
  const MOVEMENT_TYPE_LABEL = Object.fromEntries(
    assetMovementTypeOptions().map((o) => [o.key, o.text])
  )
  const RETURNABLE_LABEL = Object.fromEntries(
    [...returnableTypeOptions(), ...transferTypeOptions()].map((o) => [o.key, o.text])
  )
  const ASSET_TYPE_LABEL = Object.fromEntries(assetTypeOptions().map((o) => [o.key, o.text]))

  const r = computed(() => props.resource || {})
  const status = computed(() => findStatusFromId(props.moduleName, r.value.statusId) || {})
  const { currentStatus, statusLabel, stageKey, stageStatusId } = useAssetMovementStatus(
    toRef(props, 'resource'),
    toRef(props, 'moduleName')
  )

  const fromLocationDisabled = computed(() => {
    if (r.value.movementType === 'send_to_repair') return true
    if (isTransfer(r.value)) return r.value.toLocation ? props.disabled || !props.isDraft : true
    return props.disabled
  })
  const toLocationDisabled = computed(() => {
    if (r.value.movementType === 'return_from_repair') return true
    if (isTransfer(r.value)) {
      return r.value.fromLocation ? props.disabled || props.isTransferReceived : true
    }
    return props.disabled
  })
  const fromDepartmentDisabled = computed(() =>
    r.value.toDepartment ? props.disabled || !props.isDraft : true
  )
  const toDepartmentDisabled = computed(() =>
    r.value.fromDepartment ? props.disabled || props.isTransferReceived : true
  )
  // Legacy gated this on status alone; `disabled` also locks it on the approval screen.
  const expectedDateDisabled = computed(() => {
    const { systemName, stage } = status.value
    return (
      props.disabled ||
      (r.value.movementType === 'send_to_repair' && systemName === 'Completed') ||
      (isTransfer(r.value) && (stage === 'complete' || stage === 'receive_return')) ||
      systemName === 'Cancelled'
    )
  })

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const date = (ts) => (ts ? datetime(ts, undefined, false) : '---')

  function pickerProps(valueKey, disabled, extra = {}) {
    return {
      modelValue: r.value[valueKey],
      asInput: false,
      inputClasses: 'material-input-no-border',
      disabled,
      placeholder: disabled ? '---' : undefined,
      getPopupContainer,
      'onUpdate:modelValue': (val) => handleFieldChange({ [valueKey]: val }),
      ...extra,
    }
  }

  const FIELD_DEFS = {
    // Editable for an open transfer, stage-scoped like change/release; read-only otherwise.
    status: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      getComponent: () => (props.statusEditable ? 'FlotoStatusPicker' : ReadonlyDotValue),
      props: () =>
        props.statusEditable
          ? {
              modelValue: stageStatusId.value,
              moduleName: props.moduleName,
              stage: stageKey.value,
              searchable: false,
              allowClear: false,
              asInput: false,
              inputClasses: 'material-input-no-border',
              getPopupContainer,
              'onUpdate:modelValue': (val) => {
                if (val && val !== r.value.statusId) handleFieldChange({ statusId: val })
              },
            }
          : { text: statusLabel.value || '---', color: currentStatus.value.color },
    },
    movementType: {
      label: () => t('movement_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: MOVEMENT_TYPE_LABEL[r.value.movementType] || '---' }),
    },
    movementDate: {
      label: () => t('movement_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: date(r.value.movementDate) }),
    },
    returnableType: {
      label: () => tc('returnable_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: RETURNABLE_LABEL[r.value.returnableType] || '---' }),
    },
    fromLocation: {
      label: () => t('from_location'),
      component: 'FlotoLocationPicker',
      props: () => pickerProps('fromLocation', fromLocationDisabled.value),
    },
    toLocation: {
      label: () => t('to_location'),
      component: 'FlotoLocationPicker',
      props: () => pickerProps('toLocation', toLocationDisabled.value),
    },
    fromDepartment: {
      when: () => isTransfer(r.value),
      label: () => t('from_department'),
      component: 'FlotoDepartmentPicker',
      props: () => pickerProps('fromDepartment', fromDepartmentDisabled.value),
    },
    toDepartment: {
      when: () => isTransfer(r.value),
      label: () => t('to_department'),
      component: 'FlotoDepartmentPicker',
      props: () => pickerProps('toDepartment', toDepartmentDisabled.value),
    },
    vendorId: {
      when: () => !isTransfer(r.value),
      label: () => tc('vendor'),
      component: VendorFieldValue,
      props: () => ({ modelValue: r.value.vendorId, placeholder: '---' }),
    },
    expectedDate: {
      when: () =>
        (r.value.movementType === 'send_to_repair' && r.value.returnableType === 'returnable') ||
        (isTransfer(r.value) && r.value.returnableType === 'temporary_transfer'),
      label: () => tc('expected_return_date'),
      component: 'FlotoDatePicker',
      props: () =>
        // The legacy picker kept the time, as the create form does.
        pickerProps('expectedDate', expectedDateDisabled.value, {
          minDate: r.value.movementDate,
          class: 'material-input-no-border w-full',
        }),
    },
    approvalStatus: {
      when: () => !!r.value.approvalStatus,
      label: () => t('approval_status'),
      component: ReadonlyDotValue,
      props: () => ({
        text: t(r.value.approvalStatus),
        color: APPROVAL_COLOR[r.value.approvalStatus],
      }),
    },
    referenceNumber: {
      label: () => t('reference_number'),
      component: ReadonlyFieldValue,
      props: () => ({ text: r.value.referenceNumber || '---' }),
    },
    assetType: {
      label: () => tc('asset_type'),
      component: ReadonlyFieldValue,
      props: () => ({ text: ASSET_TYPE_LABEL[r.value.assetType] || '---' }),
    },
    // The stage the approval was requested at, for temporary transfers on the approval screen.
    approvalStage: {
      when: () =>
        props.isApproval &&
        isTransfer(r.value) &&
        r.value.returnableType === 'temporary_transfer' &&
        !!findStatusFromId(Constants.ASSET_MOVEMENT, r.value.approvalAskOnStatusId)?.stage,
      label: () => t('approval_stage'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: tc(findStatusFromId(Constants.ASSET_MOVEMENT, r.value.approvalAskOnStatusId).stage),
      }),
    },
    closedDate: {
      label: () => t('closed_date'),
      component: ReadonlyFieldValue,
      props: () => ({ text: r.value.closedDate ? datetime(r.value.closedDate) : '---' }),
    },
    updatedTime: {
      label: () => tc('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: r.value.updatedTime ? datetime(r.value.updatedTime) : '---',
        subText: r.value.updatedTime ? timeago(r.value.updatedTime) : undefined,
      }),
    },
    createdById: {
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({ userId: r.value.createdById, showAvatar: true, size: 16 }),
    },
    createdTime: {
      label: () => tc('created_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: r.value.createdTime ? datetime(r.value.createdTime) : '---',
        subText: r.value.createdTime ? timeago(r.value.createdTime) : undefined,
      }),
    },
    lastUpdatedBy: {
      when: () => !!r.value.lastUpdatedByData,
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
    const def = FIELD_DEFS[key]
    return def?.getComponent ? def.getComponent() : def?.component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  // Read-only rows render '---' when unset, so "filled" looks at the record.
  const FIELD_VALUE_KEY = {
    status: 'statusId',
    lastUpdatedBy: 'lastUpdatedByData',
    approvalStage: 'approvalAskOnStatusId',
  }
  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter?.value || 'all', {
      value: r.value[FIELD_VALUE_KEY[key] || key],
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

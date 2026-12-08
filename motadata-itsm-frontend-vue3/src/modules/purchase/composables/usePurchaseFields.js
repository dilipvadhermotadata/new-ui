import { matchesFieldFilter } from '@/composables/useFieldFilter'
import { h, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { dropdownTypeMap } from '@/data/qualification'
import { useStatusMethods } from '@/state/status/helpers'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import CostCenterPicker from '@/components/data-picker/cost-center-picker.vue'
import GlCodePicker from '@/components/data-picker/gl-code-picker.vue'
import PrintTemplatePicker from '@/components/data-picker/print-template-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import { getPurchaseStatusSystemName } from '@/modules/purchase/helpers/status'
import {
  purchaseApprovalStatusColor,
  purchaseSignatureStatusColor,
} from '@/modules/purchase/helpers/options-map'

// VendorPicker renders nothing without a #trigger slot, and slots can't travel through
// PinnableFieldRow's `componentProps` — so the catalog code would be dropped.
const VendorFieldValue = (props) =>
  h(
    VendorPicker,
    { ...props, allowClear: false, asInput: true, disabled: true },
    {
      trigger: (slotData) =>
        `${(slotData.currentItem || {}).name}: ${(slotData.currentItem || {}).text}`,
    }
  )
VendorFieldValue.props = ['modelValue', 'placeholder', 'inputClasses']

// Key Information shows `key` fields and folds `more` behind "View more"; `system`
// is the bookkeeping card. Order follows the prototype, then legacy detail/sidebar.vue.
const FIELD_SECTIONS = {
  key: [
    'status',
    'orderNumber',
    'totalCost',
    'costCenter',
    'requiredByTime',
    'orderedDate',
    'tags',
  ],
  more: [
    'technicianId',
    'vendorId',
    'glCode',
    'printTemplateId',
    'invoiceReceived',
    'paymentStatus',
    'totalInvoiceAmount',
    'totalPaymentAmount',
    'approvalStatus',
    'digitalSignatureApprovalStatus',
  ],
  system: [
    'updatedTime',
    'receivedDate',
    'purchaseCloseDate',
    'lastDigitalSignatureApprovedDate',
    'createdBy',
    'createdAt',
    'lastUpdatedBy',
  ],
}

// Same FIELD_DEFS shape as usePatchFields.js / useTicketFields.js. `fieldFilter` is
// optional (all | empty | filled); callers without one see every field.
export function usePurchaseFields(
  props,
  { emit, searchQuery, fieldFilter, isPinned, isRequiredFn }
) {
  const { t, tc } = useI18n()
  const { findStatusFromId } = useStatusMethods()
  const { formatCurrency } = useCurrencyFormatter()

  const statusName = getPurchaseStatusSystemName
  const APPROVAL_COLOR = purchaseApprovalStatusColor()
  const SIGNATURE_COLOR = purchaseSignatureStatusColor()

  const invoiceOptions = dropdownTypeMap.invoiceStatus().options
  const paymentOptions = dropdownTypeMap.paymentStatus().options

  const status = computed(() => findStatusFromId(props.moduleName, props.resource.statusId) || {})

  // Invoice/payment are only settleable while the order is in flight — same
  // gate the legacy sidebar applied.
  const isInvoiceAndPaymentDisabled = computed(
    () =>
      props.disabled ||
      [statusName['ordered'], statusName['partially_received'], statusName['received']].indexOf(
        status.value.systemName
      ) === -1
  )

  const money = (amount) =>
    amount || amount === 0 ? formatCurrency(amount, props.resource.currencyId, 'code') : '---'

  function handleFieldChange(patch) {
    emit('update:model-value', patch)
  }

  const FIELD_DEFS = {
    status: {
      label: () => tc('status'),
      component: ReadonlyDotValue,
      props: () => ({ text: status.value.text || '---', color: status.value.color }),
    },
    orderNumber: {
      label: () => t('order_number'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.orderNumber || '---' }),
    },
    totalCost: {
      label: () => tc('cost'),
      component: ReadonlyFieldValue,
      props: () => ({ text: money(props.resource.totalCost) }),
    },
    costCenter: {
      label: () => tc('cost_center'),
      component: CostCenterPicker,
      props: () => ({
        modelValue: props.resource.costCenter,
        asInput: true,
        allowClear: false,
        inputClasses: 'material-input-no-border',
        disabled: props.disabled,
        placeholder: props.disabled ? '---' : undefined,
        'onUpdate:modelValue': (val) => handleFieldChange({ costCenter: val }),
      }),
    },
    requiredByTime: {
      label: () => t('purchase_required_by'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.requiredByTime
          ? datetime(props.resource.requiredByTime, undefined, false)
          : '---',
      }),
    },
    orderedDate: {
      label: () => t('purchase_order_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.orderedDate
          ? datetime(props.resource.orderedDate, undefined, false)
          : '---',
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
        modelValue: props.resource.technicianId,
        asInput: true,
        inputClasses: 'material-input-no-border',
        getPopupContainer,
        disabled: props.disabled,
        placeholder: props.disabled ? '---' : undefined,
        'onUpdate:modelValue': (val) => handleFieldChange({ technicianId: val }),
      }),
    },
    vendorId: {
      label: () => tc('vendor'),
      component: VendorFieldValue,
      props: () => ({
        modelValue: props.resource.vendorId,
        inputClasses: 'material-input-no-border',
        placeholder: '---',
      }),
    },
    glCode: {
      label: () => tc('gl_code'),
      component: GlCodePicker,
      props: () => ({
        modelValue: props.resource.glCode,
        asInput: true,
        inputClasses: 'material-input-no-border',
        disabled: props.disabled,
        placeholder: props.disabled ? '---' : undefined,
        'onUpdate:modelValue': (val) => handleFieldChange({ glCode: val }),
      }),
    },
    printTemplateId: {
      when: () => !!props.resource.printTemplateId,
      label: () => t('print_template'),
      component: PrintTemplatePicker,
      props: () => ({
        modelValue: props.resource.printTemplateId,
        moduleName: props.moduleName,
        textOnly: true,
        disabled: true,
        placeholder: '---',
      }),
    },
    invoiceReceived: {
      label: () => t('invoice_received'),
      component: 'FlotoDropdownPicker',
      props: () => ({
        modelValue: props.resource.invoiceReceived,
        options: invoiceOptions,
        asInput: true,
        inputClasses: 'material-input-no-border',
        disabled: isInvoiceAndPaymentDisabled.value,
        placeholder: isInvoiceAndPaymentDisabled.value ? '---' : undefined,
        // `?? null` clears the field server-side; `undefined` would be dropped
        // from the patch body instead of unsetting it.
        'onUpdate:modelValue': (val) => handleFieldChange({ invoiceReceived: val ?? null }),
      }),
    },
    paymentStatus: {
      label: () => t('payment_status'),
      component: 'FlotoDropdownPicker',
      props: () => ({
        modelValue: props.resource.paymentStatus,
        options: paymentOptions,
        asInput: true,
        allowClear: false,
        inputClasses: 'material-input-no-border',
        disabled: isInvoiceAndPaymentDisabled.value,
        placeholder: isInvoiceAndPaymentDisabled.value ? '---' : undefined,
        'onUpdate:modelValue': (val) => handleFieldChange({ paymentStatus: val }),
      }),
    },
    totalInvoiceAmount: {
      label: () => t('total_invoice_amount'),
      component: ReadonlyFieldValue,
      props: () => ({ text: money(props.resource.totalInvoiceAmount) }),
    },
    totalPaymentAmount: {
      label: () => t('total_payment_amount'),
      component: ReadonlyFieldValue,
      props: () => ({ text: money(props.resource.totalPaymentAmount) }),
    },
    approvalStatus: {
      when: () => !!props.resource.approvalStatus,
      label: () => tc('approval'),
      component: ReadonlyDotValue,
      props: () => ({
        text: t(props.resource.approvalStatus),
        color: APPROVAL_COLOR[props.resource.approvalStatus],
      }),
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
    receivedDate: {
      label: () => t('received_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.receivedDate ? datetime(props.resource.receivedDate) : '---',
      }),
    },
    purchaseCloseDate: {
      label: () => t('purchase_close_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.purchaseCloseDate ? datetime(props.resource.purchaseCloseDate) : '---',
      }),
    },
    lastDigitalSignatureApprovedDate: {
      label: () => t('last_signed_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.lastDigitalSignatureApprovedDate
          ? datetime(props.resource.lastDigitalSignatureApprovedDate)
          : '---',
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
    updatedTime: {
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => ({
        text: props.resource.updatedTime ? datetime(props.resource.updatedTime) : '---',
        subText: props.resource.updatedTime ? timeago(props.resource.updatedTime) : undefined,
      }),
    },
    lastUpdatedBy: {
      label: () => t('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        user: props.resource.lastUpdatedByData,
        showAvatar: true,
        size: 16,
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
    status: 'statusId',
    totalCost: 'totalCost',
    costCenter: 'costCenter',
    createdBy: 'createdBy',
    createdAt: 'createdAt',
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

import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { popupAtBody as getPopupContainer } from '@/utils/popup'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { getAssetTypeSystemName, requiresUsedByConfirm } from '@/modules/asset/helpers/asset-type'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import SoftwareTypePicker from '@/components/data-picker/software-type-picker.vue'
import AssetPickerDrawer from '@/components/data-picker/asset-picker-drawer.vue'
import AssetGroupPicker from '@/components/data-picker/asset-group-picker.vue'
import ProductPicker from '@/components/data-picker/product-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import AssetConditionPicker from '@/components/data-picker/asset-condition-picker.vue'
import AssetMovementStatusPicker from '@/components/data-picker/asset-movement-status-picker.vue'
import OriginPicker from '@/components/data-picker/origin-picker.vue'
import UsedByPicker from '@/modules/asset/components/used-by-picker.vue'
import IPAddress from '@/components/data-picker/ip-address.vue'
import MacAddress from '@/components/data-picker/mac-address.vue'
import HostName from '@/components/data-picker/host-name.vue'
import DomainName from '@/components/data-picker/domain-name.vue'
import Version from '@/components/data-picker/version.vue'
import { matchesFieldFilter } from '@/composables/useFieldFilter'

// Field dispatch for the asset detail sidebar — same shape as useTicketFields.js
// / usePatchFields.js: ONE FIELD_DEFS table holds every field's label,
// component, props and visibility gate, instead of the three legacy templates
// (primary-row.vue, tags-row.vue, sidebar.vue) each re-deriving them inline.
//
// Ported field-for-field from those templates: `section: 'primary'` are the
// primary-row.vue fields (plus tags), `section: 'secondary'` are sidebar.vue's,
// in their original order. `when` reproduces each row's own v-if — module
// gating, form-rule `.hide`, and the portal `allowedFields` allow-list.
//
// Dropped on purpose: the `<template #icon>` slots primary-row.vue passed to
// the asset-type and technician pickers. Neither picker declares an `icon`
// slot (see _base-asset-type-picker.vue), so they never rendered; the asset
// type icon comes from `usePrefixIcon`, which is kept.
export function useAssetFields(props, { searchQuery, fieldFilter, isPinned, onChange }) {
  const { t, tc } = useI18n()
  const { isPortalLogin } = useAuthComputed()
  const { enableMsp } = useMspConfigComputed()

  // moduleName is fixed for the lifetime of a detail view (one route per asset
  // module), so the CMDB/asset branching resolves once rather than per render.
  const isCmdb = props.moduleName === constants.CMDB
  const inModule = (...modules) => modules.includes(props.moduleName)

  function handleFieldChange(patch) {
    onChange(patch)
  }

  function fieldRules(valueKey) {
    return props.singleFieldRulesStateFn(valueKey) || {}
  }

  function isHidden(valueKey) {
    return !!fieldRules(valueKey).hide
  }

  // Portal allow-list — `undefined` (technician detail) means "everything".
  function isAllowed(valueKey) {
    return !props.allowedFields || props.allowedFields.indexOf(valueKey) >= 0
  }

  // ── ONE prop-builder for every picker-backed field. What varies per field is
  // which extras it needs, not how modelValue/disabled/update are wired. ──
  function pickerProps(valueKey, extra = {}) {
    const rules = fieldRules(valueKey)
    return {
      modelValue: props.resource?.[valueKey],
      asInput: false,
      // Strips the bordered-input box multi-select and date triggers draw on
      // their own; the new sidebar shows every value borderless.
      inputClasses: 'material-input-no-border',
      disabled: props.disabled || rules.disable,
      placeholder: props.disabled ? '---' : undefined,
      getPopupContainer,
      hiddenOptionsKeys: rules.hiddenOptionsKeys || [],
      visibleOptionsKeys: rules.visibleOptionsKeys || [],
      'onUpdate:modelValue': (val) => handleFieldChange({ [valueKey]: val }),
      ...extra,
    }
  }

  // Inline-edit text fields (host name, IP, …) are plain inputs, not pickers —
  // no options/popup container, and they keep `can-delete: false` as the legacy
  // sidebar had them.
  function inlineEditProps(valueKey, extra = {}) {
    const rules = fieldRules(valueKey)
    return {
      modelValue: props.resource?.[valueKey],
      disabled: props.disabled || rules.disable,
      canDelete: false,
      'onUpdate:modelValue': (val) => handleFieldChange({ [valueKey]: val }),
      ...extra,
    }
  }

  function datetimeProps(value) {
    return value ? { text: datetime(value), subText: timeago(value) } : { text: '---' }
  }

  const FIELD_DEFS = {
    // ── Primary — the fields the legacy full-width header row carried ──
    assetType: {
      section: 'primary',
      valueKey: isCmdb ? 'ciTypeId' : 'assetTypeId',
      when: () => isCmdb || !isHidden('assetTypeId'),
      label: () => (isCmdb ? tc('ci_type') : tc('asset_type')),
      component: isCmdb ? 'FlotoCITypePicker' : 'FlotoAssetTypePicker',
      props: () =>
        isCmdb
          ? {
              modelValue: props.resource.ciTypeId,
              disabled: props.disabled,
              getPopupContainer,
              'onUpdate:modelValue': (val) => handleFieldChange({ ciTypeId: val }),
            }
          : pickerProps('assetTypeId', {
              usePrefixIcon: true,
              availableAssetType: props.resource.model
                ? getAssetTypeSystemName[props.resource.model]
                : undefined,
            }),
    },
    status: {
      section: 'primary',
      valueKey: isCmdb ? 'ciStatusId' : 'statusId',
      when: () => isCmdb || !isHidden('statusId'),
      label: () => t('status'),
      component: 'FlotoStatusPicker',
      props: () =>
        isCmdb
          ? {
              modelValue: props.resource.ciStatusId,
              moduleName: constants.CMDB,
              disabled: props.disabled,
              placeholder: props.disabled ? '---' : undefined,
              'onUpdate:modelValue': (val) => handleFieldChange({ ciStatusId: val }),
            }
          : pickerProps('statusId', { moduleName: constants.ASSET }),
    },
    impact: {
      section: 'primary',
      valueKey: 'impactId',
      when: () => isCmdb || !isHidden('impactId'),
      label: () => t('impact'),
      component: 'FlotoImpactPicker',
      props: () =>
        isCmdb
          ? {
              modelValue: props.resource.impactId,
              disabled: props.disabled,
              placeholder: props.disabled ? '---' : undefined,
              'onUpdate:modelValue': (val) => handleFieldChange({ impactId: val }),
            }
          : pickerProps('impactId'),
    },
    softwareType: {
      section: 'primary',
      valueKey: 'swTypeId',
      when: () => inModule(constants.ASSET_SOFTWARE),
      label: () => tc('software_type'),
      component: SoftwareTypePicker,
      // A software asset tied to a license has its type fixed by that license.
      props: () =>
        pickerProps('swTypeId', {
          disabled: Boolean(
            props.disabled || props.resource.softwareLicenseId || fieldRules('swTypeId').disable
          ),
        }),
    },
    managedByGroup: {
      section: 'primary',
      valueKey: 'managedByGroupId',
      when: () => isCmdb || !isHidden('managedByGroupId'),
      label: () => tc('managed_by_group', 1),
      component: 'FlotoTechnicianGroupPicker',
      props: () =>
        pickerProps('managedByGroupId', {
          mandatorySelection: isCmdb ? undefined : props.isRequiredFn('managedByGroupId'),
        }),
    },
    managedBy: {
      section: 'primary',
      valueKey: 'managedById',
      when: () => isCmdb || !isHidden('managedById'),
      label: () => tc('managed_by'),
      component: 'FlotoTechnicianPicker',
      props: () =>
        pickerProps('managedById', {
          size: 'default',
          groupId: props.resource.managedByGroupId,
          mandatorySelection: props.isRequiredFn('managedById'),
          // CMDB ignored the form-rule disable here, as it does for its other
          // primary-row fields.
          disabled: isCmdb ? props.disabled : props.disabled || fieldRules('managedById').disable,
        }),
    },
    // The counterpart record: a CI's linked asset, or a hardware asset's CI.
    // Read-only both ways — it is opened, not re-pointed, from here.
    linkedAssetOrCi: {
      section: 'primary',
      valueKey: 'id',
      when: () =>
        (isCmdb && !!props.resource.asset) ||
        (inModule(constants.ASSET_HARDWARE) && !!props.resource.ci),
      label: () => (isCmdb ? tc('asset') : tc('ci')),
      component: AssetPickerDrawer,
      props: () => ({
        clickable: true,
        moduleName: isCmdb ? constants.ASSET_HARDWARE : constants.CMDB,
        modelValue: props.resource.id,
        placeholder: props.disabled ? '---' : undefined,
        disabled: true,
      }),
    },
    tags: {
      section: 'primary',
      valueKey: 'tags',
      label: () => t('tags'),
      component: 'FlotoTagsPicker',
      props: () => ({
        modelValue: props.resource.tags,
        confirmBeforeRemove: true,
        variant: 'neutral-lighter',
        // Read-only with nothing set renders '---', like the other value rows.
        showEmpty: true,
        disabled: props.disabled || fieldRules('tags').disable,
        required: props.isRequiredFn('tags'),
        linkAddButton: true,
        // The sidebar's value column is narrow enough that the tags wrap; the
        // picker only spaces them horizontally, so wrapped rows touch without
        // this.
        useYMargin: true,
        'onUpdate:modelValue': (val) => handleFieldChange({ tags: val }),
      }),
    },

    // ── Secondary — sidebar.vue's "Other Info" list, in its original order ──
    group: {
      section: 'secondary',
      valueKey: isCmdb ? 'ciGroupId' : 'assetGroupId',
      when: () => isCmdb || !isHidden('assetGroupId'),
      label: () => (isCmdb ? tc('ci_group') : tc('asset_group')),
      component: AssetGroupPicker,
      props: () =>
        pickerProps(isCmdb ? 'ciGroupId' : 'assetGroupId', { moduleName: props.moduleName }),
    },
    product: {
      section: 'secondary',
      valueKey: 'productId',
      when: () => isCmdb || !isHidden('productId'),
      label: () => tc('product'),
      component: ProductPicker,
      props: () =>
        pickerProps('productId', {
          disabled: Boolean(
            props.disabled ||
            props.resource.softwareLicenseId ||
            (!isCmdb && fieldRules('productId').disable)
          ),
          placeholder: '---',
        }),
    },
    usedBy: {
      section: 'secondary',
      valueKey: 'assignedUserIds',
      when: () =>
        !inModule(constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE) &&
        !isHidden('assignedUserIds'),
      label: () => tc('used_by'),
      component: UsedByPicker,
      props: () =>
        pickerProps('assignedUserIds', {
          confirm: requiresUsedByConfirm(props.moduleName),
          triggerTagStyle: { maxWidth: '175px' },
        }),
    },
    version: {
      section: 'secondary',
      valueKey: 'version',
      when: () => inModule(constants.ASSET_SOFTWARE) && isAllowed('version'),
      label: () => tc('version'),
      component: Version,
      props: () => inlineEditProps('version', { disabled: props.disabled }),
    },
    location: {
      section: 'secondary',
      valueKey: 'locationId',
      when: () =>
        !inModule(constants.ASSET_SOFTWARE) && isAllowed('locationId') && !isHidden('locationId'),
      label: () => tc('location'),
      component: 'FlotoLocationPicker',
      props: () => pickerProps('locationId', { moduleName: props.moduleName, fullPath: true }),
    },
    category: {
      section: 'secondary',
      valueKey: 'categoryId',
      when: () =>
        inModule(
          constants.ASSET_HARDWARE,
          constants.ASSET_SOFTWARE,
          constants.ASSET_CONSUMABLE,
          constants.ASSET_NON_IT
        ) && !isHidden('categoryId'),
      label: () => tc('category'),
      component: 'FlotoCategoryPicker',
      props: () => pickerProps('categoryId', { moduleName: constants.ASSET, fullPath: true }),
    },
    softwareCategory: {
      section: 'secondary',
      valueKey: 'swCategoryId',
      when: () => inModule(constants.ASSET_SOFTWARE) && isAllowed('swCategoryId'),
      label: () => tc('software_category'),
      component: 'FlotoCategoryPicker',
      props: () =>
        pickerProps('swCategoryId', {
          moduleName: constants.ASSET_SOFTWARE,
          disabled: props.disabled,
        }),
    },
    department: {
      section: 'secondary',
      valueKey: 'assignedDepartmentId',
      when: () => isCmdb || !isHidden('assignedDepartmentId'),
      label: () => tc('department'),
      component: 'FlotoDepartmentPicker',
      props: () =>
        pickerProps('assignedDepartmentId', {
          moduleName: props.moduleName,
          fullPath: true,
          disabled: isCmdb
            ? props.disabled
            : props.disabled || fieldRules('assignedDepartmentId').disable,
        }),
    },
    company: {
      section: 'secondary',
      valueKey: 'companyId',
      when: () => enableMsp.value && !isHidden('companyId'),
      label: () => tc('company'),
      component: CompanyPicker,
      props: () => pickerProps('companyId'),
    },
    hostName: {
      section: 'secondary',
      valueKey: 'hostName',
      when: () =>
        inModule(constants.ASSET_HARDWARE, constants.CMDB) &&
        isAllowed('hostName') &&
        !isHidden('hostName'),
      label: () => tc('host_name'),
      component: HostName,
      props: () => inlineEditProps('hostName', { rules: { required: false, short_text: true } }),
    },
    domainName: {
      section: 'secondary',
      valueKey: 'domainName',
      when: () =>
        inModule(constants.ASSET_HARDWARE, constants.CMDB) &&
        isAllowed('domainName') &&
        !isHidden('domainName'),
      label: () => tc('domain_name'),
      component: DomainName,
      props: () => inlineEditProps('domainName'),
    },
    computerUuid: {
      section: 'secondary',
      valueKey: 'computerUuid',
      when: () =>
        inModule(constants.ASSET_HARDWARE, constants.CMDB) &&
        isAllowed('computerUuid') &&
        !isHidden('computerUuid'),
      label: () => tc('computerUuid'),
      component: HostName,
      props: () =>
        inlineEditProps('computerUuid', {
          field: tc('computerUuid'),
          rules: { required: false, short_text: true },
        }),
    },
    ipAddress: {
      section: 'secondary',
      valueKey: 'ipAddress',
      when: () =>
        inModule(constants.ASSET_HARDWARE, constants.CMDB) &&
        isAllowed('ipAddress') &&
        !isHidden('ipAddress'),
      label: () => tc('ip_address'),
      component: IPAddress,
      props: () => inlineEditProps('ipAddress', { rules: { required: false } }),
    },
    macAddress: {
      section: 'secondary',
      valueKey: 'macAddress',
      when: () =>
        inModule(constants.ASSET_HARDWARE, constants.CMDB) &&
        isAllowed('macAddress') &&
        !isHidden('macAddress'),
      label: () => tc('mac_address'),
      component: MacAddress,
      props: () => inlineEditProps('macAddress', { rules: { required: false } }),
    },
    subnetMask: {
      section: 'secondary',
      valueKey: 'subnetMask',
      when: () => inModule(constants.ASSET_HARDWARE, constants.CMDB) && isAllowed('subnetMask'),
      label: () => tc('subnet_mask'),
      component: IPAddress,
      props: () =>
        inlineEditProps('subnetMask', {
          field: tc('subnet_mask'),
          rules: { required: false },
          disabled: props.disabled,
        }),
    },
    vendor: {
      section: 'secondary',
      valueKey: 'vendorId',
      when: () => !inModule(constants.ASSET_CONSUMABLE) && isAllowed('vendorId'),
      label: () => tc('vendor'),
      component: VendorPicker,
      props: () => pickerProps('vendorId', { disabled: props.disabled }),
    },
    assetCondition: {
      section: 'secondary',
      valueKey: 'assetCondition',
      when: () =>
        !inModule(constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE, constants.CMDB) &&
        isAllowed('assetCondition'),
      label: () => tc('asset_condition'),
      component: AssetConditionPicker,
      // Locked while the asset is mid-movement — the movement flow owns the
      // condition until it settles back to 'none'.
      props: () =>
        pickerProps('assetCondition', {
          allowClear: false,
          disabled: props.disabled || props.resource.movementStatus !== 'none',
        }),
    },
    movementStatus: {
      section: 'secondary',
      valueKey: 'movementStatus',
      when: () =>
        !inModule(constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE, constants.CMDB) &&
        isAllowed('movementStatus'),
      label: () => tc('movement_status'),
      component: AssetMovementStatusPicker,
      props: () =>
        pickerProps('movementStatus', {
          allowClear: false,
          disabled: true,
          placeholder: '---',
        }),
    },
    underChangeControl: {
      section: 'secondary',
      valueKey: 'underChangeControl',
      when: () =>
        !inModule(constants.ASSET_CONSUMABLE, constants.CMDB) && isAllowed('underChangeControl'),
      label: () => tc('under_change_control'),
      component: ReadonlyFieldValue,
      props: () => ({ text: props.resource.underChangeControl === true ? tc('yes') : tc('no') }),
    },
    businessService: {
      section: 'secondary',
      valueKey: 'businessServiceId',
      when: () => !inModule(constants.ASSET_CONSUMABLE),
      label: () => tc('business_service'),
      component: 'FlotoBusinessServicePicker',
      props: () => pickerProps('businessServiceId', { disabled: props.disabled }),
    },
    origin: {
      section: 'secondary',
      valueKey: 'origin',
      when: () => isAllowed('origin'),
      label: () => tc('origin'),
      component: OriginPicker,
      // Always read-only: origin records how the asset entered the system.
      props: () => pickerProps('origin', { disabled: true }),
    },
    resourceId: {
      section: 'secondary',
      valueKey: 'resourceId',
      when: () => !!props.resource.resourceId && isAllowed('resourceId'),
      label: () => tc('resource_id'),
      component: ReadonlyFieldValue,
      props: () => ({ text: String(props.resource.resourceId) }),
    },
    acquisitionDate: {
      section: 'secondary',
      valueKey: 'acquitionTime',
      when: () =>
        !inModule(constants.ASSET_CONSUMABLE, constants.CMDB) &&
        isAllowed('acquitionTime') &&
        !isHidden('acquitionTime'),
      label: () => t('acquisition_date'),
      component: 'FlotoDatePicker',
      props: () =>
        pickerProps('acquitionTime', { showTime: false, class: 'material-input-no-border w-full' }),
    },
    assignmentDate: {
      section: 'secondary',
      valueKey: 'assignmentTime',
      when: () =>
        !inModule(constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE) &&
        isAllowed('assignmentTime') &&
        !isHidden('assignmentTime'),
      label: () => t('assignment_date'),
      component: 'FlotoDatePicker',
      props: () =>
        pickerProps('assignmentTime', {
          showTime: false,
          class: 'material-input-no-border w-full',
        }),
    },
    lastScanBy: {
      section: 'secondary',
      valueKey: 'lastQRAndBarcodeScanBy',
      when: () => !inModule(constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE, constants.CMDB),
      label: () => tc('last_barcode_qrcode_scan_by'),
      // No requester to render when nothing was ever scanned — a text-only
      // picker with no value renders an empty control, not a dash.
      component: () =>
        props.resource.lastQRAndBarcodeScanBy ? 'FlotoRequesterPicker' : ReadonlyFieldValue,
      props: () =>
        props.resource.lastQRAndBarcodeScanBy
          ? {
              modelValue: props.resource.lastQRAndBarcodeScanBy,
              disabled: true,
              textOnly: true,
              placeholder: '---',
              getPopupContainer,
              triggerTagStyle: { maxWidth: '65%' },
            }
          : { text: '---' },
    },
    lastScanDate: {
      section: 'secondary',
      valueKey: 'lastQRAndBarcodeScanDate',
      when: () => !inModule(constants.ASSET_SOFTWARE, constants.ASSET_CONSUMABLE, constants.CMDB),
      label: () => tc('last_barcode_qrcode_scan_date'),
      component: ReadonlyFieldValue,
      props: () => datetimeProps(props.resource.lastQRAndBarcodeScanDate),
    },
    createdTime: {
      section: 'secondary',
      valueKey: 'createdAt',
      when: () => !!props.resource.createdAt,
      label: () => t('created_time'),
      component: ReadonlyFieldValue,
      props: () => datetimeProps(props.resource.createdAt),
    },
    lastUpdatedDate: {
      section: 'secondary',
      valueKey: 'updatedAt',
      label: () => t('last_updated_date'),
      component: ReadonlyFieldValue,
      props: () => datetimeProps(props.resource.updatedAt),
    },
    createdBy: {
      section: 'secondary',
      valueKey: 'createdBy',
      when: () =>
        inModule(
          constants.ASSET_HARDWARE,
          constants.ASSET_SOFTWARE,
          constants.ASSET_CONSUMABLE,
          constants.ASSET_NON_IT,
          constants.CMDB
        ),
      label: () => tc('created_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        userId: props.resource.createdBy,
        showAvatar: true,
        disabled: isPortalLogin.value,
      }),
    },
    lastUpdatedBy: {
      section: 'secondary',
      valueKey: 'lastUpdatedByData',
      when: () =>
        inModule(
          constants.ASSET_HARDWARE,
          constants.ASSET_SOFTWARE,
          constants.ASSET_CONSUMABLE,
          constants.ASSET_NON_IT,
          constants.CMDB
        ),
      label: () => tc('last_updated_by'),
      component: 'FlotoUserDrawer',
      props: () => ({
        user: props.resource.lastUpdatedByData,
        showAvatar: true,
        disabled: isPortalLogin.value,
      }),
    },
  }

  function fieldLabel(key) {
    return FIELD_DEFS[key]?.label() ?? ''
  }
  // A function `component` picks per value (only lastScanBy needs that); SFCs
  // are plain objects, so they are never mistaken for one.
  function fieldComponent(key) {
    const component = FIELD_DEFS[key]?.component
    return typeof component === 'function' ? component() : component
  }
  function fieldProps(key) {
    return FIELD_DEFS[key]?.props() ?? {}
  }

  const fieldValueKeyMap = Object.fromEntries(
    Object.entries(FIELD_DEFS).map(([key, def]) => [key, def.valueKey])
  )

  const FIELD_ORDER = Object.keys(FIELD_DEFS)

  function sectionKeys(section) {
    return FIELD_ORDER.filter((key) => {
      const def = FIELD_DEFS[key]
      if (def.section !== section) return false
      if (def.when && !def.when()) return false
      return !props.hiddenFields.includes(def.valueKey)
    })
  }

  const primaryFieldKeys = computed(() => sectionKeys('primary'))
  const secondaryFieldKeys = computed(() => sectionKeys('secondary'))
  const assetFieldKeys = computed(() => [...primaryFieldKeys.value, ...secondaryFieldKeys.value])

  function isVisible(key) {
    if (searchQuery.value) {
      if (!fieldLabel(key).toLowerCase().includes(searchQuery.value.toLowerCase())) return false
    }
    return matchesFieldFilter(fieldFilter.value, {
      value: props.resource?.[fieldValueKeyMap[key]],
      required: props.isRequiredFn(fieldValueKeyMap[key]),
    })
  }

  const pinnedFieldKeys = computed(() =>
    assetFieldKeys.value.filter((key) => isPinned(key) && isVisible(key))
  )
  const unpinnedPrimaryKeys = computed(() => primaryFieldKeys.value.filter((key) => !isPinned(key)))
  const unpinnedSecondaryKeys = computed(() =>
    secondaryFieldKeys.value.filter((key) => !isPinned(key))
  )

  return {
    primaryFieldKeys,
    secondaryFieldKeys,
    assetFieldKeys,
    fieldValueKeyMap,
    pinnedFieldKeys,
    unpinnedPrimaryKeys,
    unpinnedSecondaryKeys,
    fieldLabel,
    fieldComponent,
    fieldProps,
    isVisible,
    handleFieldChange,
  }
}

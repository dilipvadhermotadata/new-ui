<template>
  <TreePicker
    ref="treePickerRef"
    :key="pickerKey"
    :options="availableOptions"
    :value="parsedValue"
    searchable
    :placeholder="placeholderText"
    :unassigned-value="unassignedValue"
    :multiple="multiple"
    :disabled="disabled"
    v-bind="$attrs"
    @blur="emit('blur')"
    @update:value="handleUpdateValue"
    @change="handleChange"
    @selected="emit('selected', $event)"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData" :get-icon-name="iconName"></slot>
    </template>
    <template v-slot:item="{ item, select }">
      <div
        class="cursor-pointer pl-2 pr-1 py-1 rounded flex"
        :style="{ margin: '2px 0px', height: 'auto' }"
        @click="select"
      >
        <template v-if="displayIcon">
          <img
            loading="lazy"
            v-if="item.iconSrc"
            :src="item.iconSrc"
            class="mr-2"
            style="max-height: 20px"
          />
          <CutomIcon
            v-else
            style="max-height: 20px"
            :name="iconName(item)"
            size="sm"
            class="mr-2"
          />
        </template>
        {{ item.name }}
      </div>
    </template>
    <template v-if="usePrefixIcon" v-slot:trigger-prefix-text="{ item }">
      <div class="trigger-custom-icon">
        <img
          loading="lazy"
          v-if="item.iconSrc"
          :src="item.iconSrc"
          class="mr-2"
          style="max-height: 20px"
        />
        <CutomIcon
          v-else
          style="max-height: 15px"
          :name="iconName(item)"
          size="sm"
          class="text-primary"
        />
      </div>
    </template>
  </TreePicker>
</template>

<script setup>
import { computed, ref, watch, onMounted, getCurrentInstance } from 'vue'
import CutomIcon from '@components/custom-icon/custom-icon.vue'
import TreePicker from '@/components/tree-picker/_base-tree-picker.vue'
import SortBy from 'lodash/sortBy'
import { flattenRecursive, buildHierarchy, findValueObject } from '@data/recursive'
import { useI18n } from '@/composables/useI18n'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useAssetTypeLookupMethods } from '@state/asset-type-lookup/helpers'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import Constants from '@constants'

defineOptions({
  name: 'FlotoAssetTypePicker',
})

// Props
const props = defineProps({
  multiple: { type: Boolean, default: false },
  placeholder: {
    type: String,
    default: undefined,
  },
  unassignedValue: { type: [String, Number], default: 0 },
  mandatory: { type: Boolean, default: false },
  systemName: { type: String, default: 'Hardware' },
  modelValue: { type: [Number, Array, String], default: undefined },
  // availableAssetType will be array or string with systemName, or a numeric id
  availableAssetType: { type: [String, Array, Number], default: undefined },
  displayIcon: { type: Boolean, default: true },
  availableFlatAssetType: {
    type: Array,
    default: () => [],
  },
  usePrefixIcon: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['blur', 'update:modelValue', 'change', 'selected'])

// Translation
const { t } = useI18n()

// Instance and stores
const instance = getCurrentInstance()
const { myAllowedModules } = usePreferenceComputed()
const { assetTypes } = useAssetTypeComputed()
const { resolveAssetTypes } = useAssetTypeLookupMethods()

// Reactive data
const archivedOptions = ref([])
const treePickerRef = ref(null)

// Computed properties
const placeholderText = computed(() => {
  return props.placeholder || t('select')
})

const availableTypesBasedOnPermissions = computed(() => {
  const assetHardwareSystemName = getAssetTypeSystemName[Constants.ASSET_HARDWARE]

  const assetSoftwareSystemName = getAssetTypeSystemName[Constants.ASSET_SOFTWARE]

  const assetNonItSystemName = getAssetTypeSystemName[Constants.ASSET_NON_IT]

  const assetConsumableSystemName = getAssetTypeSystemName[Constants.ASSET_CONSUMABLE]

  // If parent explicitly provides allowed types, use them as-is
  if (props.availableAssetType) {
    return props.availableAssetType
  }

  // If permissions have not loaded yet, do not filter (return undefined)
  if (!myAllowedModules.value || myAllowedModules.value.length === 0) {
    return undefined
  }

  let availableTypesBasedOnPermissions = []
  if (myAllowedModules.value.indexOf('asset.hardware_software_asset') >= 0) {
    availableTypesBasedOnPermissions = [
      ...availableTypesBasedOnPermissions,
      assetHardwareSystemName,
      assetSoftwareSystemName,
    ]
  }
  if (myAllowedModules.value.indexOf('asset.non_it_asset') >= 0) {
    availableTypesBasedOnPermissions = [...availableTypesBasedOnPermissions, assetNonItSystemName]
  }
  if (myAllowedModules.value.indexOf('asset.consumable_asset') >= 0) {
    availableTypesBasedOnPermissions = [
      ...availableTypesBasedOnPermissions,
      assetConsumableSystemName,
    ]
  }
  return availableTypesBasedOnPermissions
})

const pickerKey = computed(() => {
  if (!availableTypesBasedOnPermissions.value) {
    return '1'
  }
  const arr = Array.isArray(availableTypesBasedOnPermissions.value)
    ? availableTypesBasedOnPermissions.value
    : [availableTypesBasedOnPermissions.value]
  return arr.length ? arr.join() : '1'
})

const parsedValue = computed(() => {
  // Handle undefined/null values
  if (props.modelValue === undefined || props.modelValue === null) {
    return undefined
  }

  // parsed string value to integer
  return Array.isArray(props.modelValue)
    ? (props.modelValue || []).map((v) => (isNaN(v) ? v : +v))
    : isNaN(props.modelValue)
      ? props.modelValue
      : +props.modelValue
})

// A value counts as "set" when the parent passed a real value — including 0,
// which is the unassigned sentinel but still a legitimate, intentional choice.
// Only null / undefined / '' (or an empty array in multiple mode) means "no
// value", so the mandatory default must never override an explicit 0.
const hasValue = computed(() => {
  const v = props.modelValue
  if (v === undefined || v === null || v === '') {
    return false
  }
  return Array.isArray(v) ? v.length > 0 : true
})

const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const options = assetTypes.value || []

  // Early return if no options available
  if (!options || !Array.isArray(options) || options.length === 0) {
    return archivedOptions.value || []
  }

  const flattenedOptions = flattenRecursive(options)
  const flatOptions = SortBy(
    flattenedOptions.filter((c) => !c.archived),
    'order'
  )
  const value = Array.isArray(parsedValue.value)
    ? parsedValue.value
    : parsedValue.value !== undefined && parsedValue.value !== null
      ? [parsedValue.value]
      : []
  const selectedOptions = value.length
    ? flattenedOptions
        .filter((o) => value.indexOf(o.id) >= 0)
        .map((o) => ({ ...o, disabled: true }))
    : []
  let hierarchy = buildHierarchy(flatOptions)
  if (availableTypesBasedOnPermissions.value) {
    const availableTypes = Array.isArray(availableTypesBasedOnPermissions.value)
      ? availableTypesBasedOnPermissions.value
      : [availableTypesBasedOnPermissions.value]
    hierarchy = []
    availableTypes.forEach((type) => {
      const isId = /^\d+$/.test(type)
      let valueObject = findValueObject(
        assetTypes.value,
        isId ? +type : type,
        'children',
        isId ? 'id' : 'systemName'
      )

      // Skip if valueObject is not found
      if (!valueObject) {
        return
      }

      if (instance.attrs['excluded-children-asset-type']) {
        const excludedChildren = Array.isArray(instance.attrs['excluded-children-asset-type'])
          ? instance.attrs['excluded-children-asset-type']
          : [instance.attrs['excluded-children-asset-type']]
        valueObject = {
          ...valueObject,
          children: (valueObject.children || []).filter(
            (c) => excludedChildren.indexOf(c.systemName) === -1
          ),
        }
      }
      if (
        props.availableFlatAssetType.length &&
        props.availableFlatAssetType.indexOf(valueObject.systemName) >= 0
      ) {
        valueObject = {
          ...valueObject,
          children: [],
        }
      }
      return hierarchy.push(valueObject)
    })
    // The loop pushes in availableTypes order (permission list / caller prop),
    // which has nothing to do with the order configured under Admin > Asset Types.
    hierarchy = SortBy(hierarchy, 'order')
  }
  if (selectedOptions.length) {
    const availableIds = flatOptions.map((f) => f.id)
    hierarchy = hierarchy.concat(selectedOptions.filter((o) => availableIds.indexOf(o.id) === -1))
  }
  return hierarchy.concat(archivedOptions.value)
})

const availableOptions = computed(() => {
  if (instance.attrs['additional-options']) {
    return (instance.attrs['additional-options'] || []).concat(options.value)
  }
  return options.value
})

// Methods

const handleUpdateValue = (value) => {
  emit('update:modelValue', value)
}

const handleChange = (value) => {
  emit('change', value)
  try {
    const flattened = flattenRecursive(options.value || [])
    const selected = flattened.find((o) => o && (o.id === value || o.key === value))
    if (selected) {
      emit('selected', selected)
    } else if (value === 0 || value === undefined || value === null || value === '') {
      emit('selected', null)
    }
  } catch (_) {
    // no-op: keep backward compatible emission even if options not ready
  }
}

const setValueBasedOnSystemNameAsDefault = () => {
  const flattenedOptions = flattenRecursive(options.value)
  const hardwareAssetType = flattenedOptions.find((o) => o.systemName === props.systemName)
  if (hardwareAssetType) {
    emit('update:modelValue', hardwareAssetType.id)
    handleChange(hardwareAssetType.id)
  }
}

const iconName = (item) => {
  if (item.systemName) {
    const systemName = item.systemName.replace(/[() -]/g, '')
    return `${(systemName || '').split(' ').join('').toLowerCase() || ''}Icon`
  }
  return 'otherIcon'
}

const fetchMissingAssetTypes = (missingAssetTypes) => {
  return resolveAssetTypes(missingAssetTypes.map(Number))
    .then((items) => {
      archivedOptions.value = Object.freeze(
        items.map((c) => ({
          ...c,
          disabled: c.archived || c.disabled,
        }))
      )
    })
    .catch((error) => {
      console.error('Error fetching missing asset types:', error)
    })
}

// Watchers

watch(
  () => props.systemName,
  (newValue) => {
    if (!hasValue.value && props.mandatory && newValue) {
      setValueBasedOnSystemNameAsDefault()
    }
  }
)

// Apply the mandatory default once the asset-type store populates after mount.
// On a cold page load the store fills in asynchronously, so onMounted runs with
// empty options and the default is never selected. Trigger it on the
// empty -> populated transition only, so user interactions are not overridden.
watch(
  () => options.value,
  (newOptions, oldOptions) => {
    const wasEmpty = !oldOptions || oldOptions.length === 0
    const nowHasOptions = Array.isArray(newOptions) && newOptions.length > 0
    if (wasEmpty && nowHasOptions && props.mandatory && !hasValue.value) {
      setValueBasedOnSystemNameAsDefault()
    }
  }
)

// Lifecycle
onMounted(() => {
  if (parsedValue.value) {
    const v = Array.isArray(parsedValue.value) ? parsedValue.value : [parsedValue.value]
    const optionsValue = options.value
    const flattenedOptions = flattenRecursive(optionsValue)
    const allAvailableUserIds = flattenedOptions.map((u) => u.id)
    const missingAssetTypes = v.filter(
      (userId) => allAvailableUserIds.indexOf(userId) === -1 && !isNaN(userId)
    )
    if (missingAssetTypes.length) {
      fetchMissingAssetTypes(missingAssetTypes)
    }
  } else if (props.mandatory && !hasValue.value) {
    setValueBasedOnSystemNameAsDefault()
  }
})

// Expose refs for parent component access
defineExpose({
  treePickerRef,
})
</script>

<style lang="less" scoped>
.trigger-custom-icon {
  display: inline-block;
  float: left;
  max-width: 25px;
}
</style>

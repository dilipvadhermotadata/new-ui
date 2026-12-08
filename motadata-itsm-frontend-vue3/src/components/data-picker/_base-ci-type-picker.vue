<template>
  <FlotoTreePicker
    :options="availableOptions"
    :value="parsedValue"
    searchable
    :placeholder="placeholderText"
    :unassigned-value="unassignedValue"
    :multiple="multiple"
    v-bind="$attrs"
    @blur="emit('blur')"
    @update:model-value="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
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
    <!-- <template v-if="displayIcon" v-slot:trigger-prefix-text="{ item }">
      <div class="trigger-custom-icon">
        <CutomIcon
          style="max-height:15px"
          :name="iconName(item)"
          size="sm"
          class="mr-2"
        />
      </div>
    </template> -->
  </FlotoTreePicker>
</template>

<script setup>
import { computed, ref, watch, onMounted, getCurrentInstance } from 'vue'
import CutomIcon from '@components/custom-icon/custom-icon.vue'
import SortBy from 'lodash/sortBy'
import { flattenRecursive, buildHierarchy, findValueObject } from '@data/recursive'
import { useI18n } from '@/composables/useI18n'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import { useCiTypeLookupMethods } from '@state/ci-type-lookup/helpers'

defineOptions({
  name: 'FlotoCITypePicker',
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
  systemName: { type: String, default: 'Base CI' },
  modelValue: { type: [Number, Array, String], default: undefined },
  // availableCiType will be array or string with systemName
  availableCiType: { type: [String, Array, Number], default: undefined },
  displayIcon: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['blur', 'update:modelValue', 'change', 'selected'])

// Translation
const { t } = useI18n()

// Instance and stores
const instance = getCurrentInstance()
const { ciTypes } = useCiTypeComputed()
const { resolveCiTypes } = useCiTypeLookupMethods()

// Reactive data
const archivedOptions = ref([])

// Computed properties
const placeholderText = computed(() => {
  return props.placeholder || t('select')
})

const pickerKey = computed(() => {
  return '1'
})

const parsedValue = computed(() => {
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
  const options = ciTypes.value || []
  const flattenedOptions = flattenRecursive(options)
  const flatOptions = SortBy(
    flattenedOptions.filter((c) => !c.archived),
    'order'
  )
  const value = Array.isArray(parsedValue.value) ? parsedValue.value : [parsedValue.value]
  const selectedOptions = value.length
    ? flattenedOptions
        .filter((o) => value.indexOf(o.id) >= 0)
        .map((o) => ({ ...o, disabled: true }))
    : []
  let hierarchy = buildHierarchy(flatOptions)
  const availableCiType = props.availableCiType
  if (availableCiType) {
    const availableTypes = Array.isArray(availableCiType) ? availableCiType : [availableCiType]
    hierarchy = []
    availableTypes.forEach((type) => {
      const isId = /^\d+$/.test(type)
      let valueObject = findValueObject(
        ciTypes.value || [],
        isId ? +type : type,
        'children',
        isId ? 'id' : 'systemName'
      )
      if (!valueObject) return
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
      return hierarchy.push(valueObject)
    })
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
const setValueBasedOnSystemNameAsDefault = () => {
  const flattenedOptions = flattenRecursive(options.value)
  const hardwareAssetType = flattenedOptions.find((o) => o.systemName === props.systemName)
  if (hardwareAssetType) {
    emit('change', hardwareAssetType.id)
    emit('update:modelValue', hardwareAssetType.id)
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
  return resolveCiTypes(missingAssetTypes.map(Number))
    .then((items) => {
      archivedOptions.value = Object.freeze(
        items.map((c) => ({
          ...c,
          disabled: c.archived || c.disabled,
        }))
      )
    })
    .catch((error) => {
      console.error('Error fetching missing CI types:', error)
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

// Apply the mandatory default once the CI-type store populates after mount.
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
    const optionsValue = options.value || []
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
</script>

<style lang="less" scoped>
.trigger-custom-icon {
  display: inline-block;
  float: left;
  max-width: 25px;
  margin-top: 3px;
}
</style>

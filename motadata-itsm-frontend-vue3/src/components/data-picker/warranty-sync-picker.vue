<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    :mandatory="mandatory"
    :only-enabled-allowed="onlyEnabledAllowed"
    :overlay-class-name="overlayClassName"
    :additional-filters="additionalFilters"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted, reactive } from 'vue'
import IsEqual from 'lodash/isEqual'
import { getWarrantySyncSearchApi } from '@/modules/asset-management/api/warranty-sync-api'
import Constants from '@constants'
defineOptions({
  name: 'WarrantySyncPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [Number, String, Array],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: false,
  },
  mandatory: {
    type: Boolean,
    default: false,
  },
  onlyEnabledAllowed: {
    type: Boolean,
    default: false,
  },
  overlayClassName: {
    type: String,
    default: 'picker-overlay wide-picker-overlay',
  },
  additionalFilters: {
    type: Object,
    default: undefined,
  },
  moduleName: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['change', 'update:modelValue'])
const state = reactive({
  unassignedValue: null,
})

const warrantySyncs = ref([])

const options = computed(() => warrantySyncs.value)

const setDefaultValue = () => {
  if (!props.modelValue && props.mandatory) {
    const defaultValue = options.value.find((i) => i.primary)
    if (defaultValue) {
      emit('change', defaultValue.key)
    }
  }
}

onMounted(() => {
  // Build the filter object as per API structure
  const filter = {
    syncFor: props.moduleName
      ? props.moduleName === 'asset'
        ? [Constants.ASSET_HARDWARE]
        : [props.moduleName]
      : [Constants.ASSET_HARDWARE, Constants.CMDB],
  }

  getWarrantySyncSearchApi(filter).then(({ items }) => {
    let optionsData = items.map((t) => ({
      ...t,
      text: t.text || t.name,
      key: t.id,
    }))

    warrantySyncs.value = props.onlyEnabledAllowed
      ? optionsData.filter((f) => f.enabled)
      : optionsData
  })

  setDefaultValue()
})

watch(options, (newValue, prevValue) => {
  if (!IsEqual(newValue, prevValue)) {
    setDefaultValue()
  }
})
</script>

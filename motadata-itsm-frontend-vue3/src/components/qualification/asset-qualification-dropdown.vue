<template>
  <MPopover
    :key="renderCount"
    ref="dropdownPopoverRef"
    :placement="popoverPlacment"
    :disabled="disabled"
    transition-name="slide-up"
    overlay-class-name="picker-overlay"
    v-bind="attrs"
    :open="isOpen"
    @update:open="handleVisibilityChange"
    v-on="listeners"
  >
    <template v-slot:trigger="{ show }">
      <slot
        name="trigger"
        :show="handleShow"
        :hide="handleHide"
        :toggle="handleToggle"
        :current-item="selectedItem"
        @click="show"
      >
        <DropdownTrigger
          v-if="!multiple"
          :title="(selectedItem || {}).label"
          :toggle="handleToggle"
          :selected-item="selectedItem"
          :allow-clear="allowClear"
          :text-only="textOnly"
          :disabled="disabled"
          :as-input="asInput"
          :size="size"
          :input-classes="inputClasses"
          :placeholder="placeholder"
          @reset="handleChange(undefined)"
        >
          <template v-slot:prefix-text="{ item }">
            <slot name="trigger-prefix-text" :item="item"></slot>
          </template>
        </DropdownTrigger>
        <MultipleTrigger
          v-else
          :allow-clear="allowClear"
          :selected-items="selectedItem"
          :disabled="disabled"
          :placeholder="placeholder"
          :options="filteredOptions"
          @click="handleToggle"
          @update:model-value="handleChange"
        />
      </slot>
    </template>
    <template #content>
      <div class="flex flex-col h-100 min-h-0">
        <div v-if="assetTypeFilters.length" class="flex-col flex mb-2 mt-4 px-2">
          <MCol>
            <div>
              <MCheckableTag
                v-for="o in assetTypeFilters"
                :key="o.value"
                :class="{ disabled: o.disabled }"
                :checked="currentType.value === o.value"
                @change="currentType.value = o.value"
              >
                {{ o.name }}
              </MCheckableTag>
            </div>
            <div>
              <MDivider class="!mb-1 !mt-2" />
            </div>
          </MCol>
        </div>
        <div ref="scrollContainer" class="flex h-100 min-h-0 flex-col">
          <div v-if="searchable" class="mt-1 px-2">
            <MInput ref="searchBox" v-model="searchTerm" :placeholder="placeholder">
              <template v-slot:suffix>
                <MIcon name="search" />
              </template>
            </MInput>
          </div>
          <slot name="before-menu"></slot>
          <FlotoScrollView :key="currentType.value">
            <div class="px-2 py-1">
              <DropdownItemList
                :options="filteredOptions.filter((o) => !o.disabled)"
                :model-value="modelValue"
                :multiple="multiple"
                :show-no-data="showNoData"
                @update:model-value="handleChange"
              >
                <template v-slot:item="{ item, select }">
                  <slot name="item" :item="item" :select="select"> </slot>
                </template>
              </DropdownItemList>
            </div>
          </FlotoScrollView>
          <slot name="after-menu"></slot>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useAuthComputed } from '@state/auth/helpers'
import DropdownTrigger from '@components/DropdownTrigger.vue'
import MultipleTrigger from '@components/tree-picker/multiple-trigger.vue'
import DropdownItemList from './dropdown-item-list.vue'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'AssetQualificationDropdown',
})

// Props
const props = defineProps({
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: 'Select' },
  inputClasses: { type: [Array, Object, String], default: undefined },
  textOnly: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: false },
  size: { type: String, default: undefined },
  asInput: { type: Boolean, default: true },
  searchable: { type: Boolean, default: true },
  options: { type: Array, default: () => [] },
  modelValue: { type: [Array, Number, Object, String], default: undefined },
  unassignedValue: { type: [String, Number], default: 0 },
  showNoData: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['update:model-value', 'change', 'selected'])

// Composables
const { t, tc } = useI18n()
const attrs = useAttrs()
const { isRtl } = useAuthComputed()

// Reactive data
const currentOptions = ref(CloneDeep(props.options))
const searchTerm = ref('')
const isOpen = ref(false)
const multiple = ref(false)
const currentType = ref({ name: tc('all'), value: 'all' })
const renderCount = ref(1)
const dropdownPopoverRef = ref(null)
const scrollContainer = ref(null)
const searchBox = ref(null)

// Computed properties
const popoverPlacment = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

const handleVisibilityChange = (open) => {
  if (open) {
    handleShow()
  } else {
    handleHide()
  }
}

const assetTypeFilters = computed(() => {
  const isConsumable = attrs['asset-module-name'] === Constants.ASSET_CONSUMABLE
  return [
    { name: t('all'), value: 'all' },
    ...(isConsumable
      ? [
          { name: tc('quantity'), value: 'quantity_details' },
          { name: tc('allocation'), value: 'allocation_detail' },
        ]
      : [
          { name: tc('property'), value: 'property' },
          { name: tc('component'), value: 'component' },
        ]),
  ]
})

const filteredOptions = computed({
  get() {
    let options = currentOptions.value
    if (currentType.value.value !== 'all') {
      options = currentOptions.value.map((o) => ({
        ...o,
        disabled: o.groupName && o.groupName.indexOf(currentType.value.value) === -1,
      }))
    }
    return options
  },
  set(value) {
    currentOptions.value = value.filter((o) => !o.disabled)
  },
})

const selectedItem = computed(() => {
  if (multiple.value) {
    return props.modelValue || []
  } else {
    if (props.modelValue) {
      return props.options.find(
        (o) =>
          o.key === props.modelValue || o.id === props.modelValue || o.value === props.modelValue
      )
    }
  }
  return undefined
})

const listeners = computed(() => {
  const { change, selected, ...listeners } = attrs
  return listeners
})

// const attrs = computed(() => {
//   const { ...attrs } = attrs
//   return attrs
// })

// Watchers
watch(
  () => props.options,
  (newValue) => {
    if (newValue) {
      currentOptions.value = CloneDeep(newValue)
      if (props.modelValue) {
        const selected = props.options.find((o) => o.value === props.modelValue)
        if (selected) {
          const type = assetTypeFilters.value.find(
            (c) => (selected.groupName || '').indexOf(c.value) >= 0
          )
          if (type) {
            currentType.value = type
          }
        }
      }
    }
  },
  { immediate: true }
)

watch(searchTerm, (newValue) => {
  if (newValue) {
    currentOptions.value = props.options.filter(
      (o) => (o.label || '').toLowerCase().indexOf((newValue || '').toLowerCase()) >= 0
    )
  } else {
    currentOptions.value = props.options
  }
})

// Methods
const handleShow = () => {
  isOpen.value = true
  if (dropdownPopoverRef.value) {
    dropdownPopoverRef.value.show()
  }
  onDropdownShow()
}

const handleHide = () => {
  isOpen.value = false
  if (dropdownPopoverRef.value) {
    dropdownPopoverRef.value.hide()
  }
}

const handleToggle = () => {
  // Toggle logic handled by MPopover
}

const onDropdownShow = () => {
  if (props.disabled) {
    return
  }
  searchTerm.value = ''
  setTimeout(() => {
    searchBox.value && searchBox.value.focus()
  }, 100)
}

const handleChange = (value) => {
  if (props.multiple) {
    emit(
      'select',
      value.map((id) => currentOptions.value.find((o) => o.id === id))
    )
    emit('update:model-value', value)
  } else {
    emit(
      'select',
      currentOptions.value.find((o) => o.id === value)
    )
    emit('update:model-value', value)
  }
  handleHide()
}

// Expose methods
defineExpose({
  show: () => dropdownPopoverRef.value?.show(),
  hide: () => dropdownPopoverRef.value?.hide(),
  toggle: () => dropdownPopoverRef.value?.toggle(),
})
</script>

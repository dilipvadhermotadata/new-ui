<template>
  <FlotoScrollDropdown
    ref="dropdownRef"
    overlay-class-name="picker-overlay wide-picker-overlay"
    :disabled="disabled"
    v-bind="attrs"
    v-on="listeners"
    @show="handleShow"
  >
    <template v-slot:trigger="triggerSlotData">
      <MultipleTrigger
        v-if="multiple"
        :toggle="triggerSlotData.toggle"
        :allow-clear="allowClear"
        :as-input="asInput"
        :text-only="textOnly"
        :focus-event-brodcast="false"
        :selected-items="selectedItemFormMultiple"
        :disabled="disabled"
        :as-tag="asTag"
        v-bind="attrs"
        :placeholder="t('select')"
        :options="options"
        @change="handleChange"
      />
      <DropdownTrigger
        v-else
        :toggle="triggerSlotData.toggle"
        :as-input="asInput"
        :text-only="textOnly"
        :allow-clear="allowClear"
        :disabled="disabled"
        :selected-item="selectedItem"
        :input-classes="inputClasses"
        :placeholder="t('select')"
        @reset="handleChange(undefined)"
      />
    </template>
    <div class="p-2 pb-0">
      <FlotoFormItem
        ref="searchBox"
        v-model="searchTerm"
        class="search-box mb-0"
        :auto-focus="false"
        :placeholder="t('search')"
        @keydown="handleKeyDown"
      >
        <template v-slot:prefix>
          <MIcon name="search" />
        </template>
      </FlotoFormItem>
    </div>
    <FlotoScrollView ref="menuRef">
      <div v-for="(group, key) in groupedOptions" :key="key">
        <MMenu :class="menuClass">
          <MMenuItem :class="{ 'cursor-default': true, [menuItemSelectedClass]: true }">
            <h6 class="py-0 my-0">{{ t(key) }}</h6>
          </MMenuItem>
          <MMenuItem
            v-for="item in group"
            :id="`item-${item.key}`"
            :key="item.key"
            :class="{
              'scroll-dropdown-menu-item': true,
              [menuItemClass]: true,
              [menuItemDisabledClass]: item.disabled,
              [menuItemSelectedClass]:
                (Array.isArray(value) ? value.indexOf(item.key) >= 0 : value === item.key) ||
                Number(focusedItem) === Number(item.key),
              'value-active-item': Array.isArray(value)
                ? value.indexOf(item.key) >= 0
                : value === item.key,
            }"
            @click="selectItem(item)"
          >
            {{ item.text }}
          </MMenuItem>
        </MMenu>
      </div>
    </FlotoScrollView>
  </FlotoScrollDropdown>
</template>

<script setup>
import { ref, computed, onMounted, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getServiceCatalogsApi } from '@modules/service-catalog/service-catalog-api'
import { useCategoryComputed, useCategoryMethods } from '@/state/category/helpers'
import DropdownTrigger from '@/components/DropdownTrigger.vue'
import MultipleTrigger from '@/components/tree-picker/multiple-trigger.vue'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@utils/arr'
import { keyEvents } from '@utils/keyevents'

defineOptions({
  name: 'ServiceCatalogPicker',
})

// Props
const props = defineProps({
  disabled: { type: Boolean, default: false },
  status: { type: String, default: undefined },
  modelValue: {
    type: [String, Number, Array, Object, Boolean],
    default: undefined,
  },
  multiple: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: true },
  asInput: { type: Boolean, default: false },
  textOnly: { type: Boolean, default: false },
  asTag: { type: Boolean, default: false },
  inputClasses: { type: [String, Object, Array], default: undefined },
  excludeIds: { type: Array, default: () => [] },
})

// Emits
const emit = defineEmits([
  'update:modelValue',
  'change',
  'selected',
  'serviceCatalogSelected',
  'blur',
])

// Composables
const { t } = useI18n()
const allAttrs = useAttrs()
const { getCategoriesByModule } = useCategoryComputed()
const { fetchCategories } = useCategoryMethods()

// Refs
const dropdownRef = ref(null)
const searchBox = ref(null)
const menuRef = ref(null)

// Data
const loadedServiceCatalog = ref([])
const serviceCatalogCategories = ref([])
const searchTerm = ref('')
const focusedItem = ref(null)

// Constants
const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'
const unassignedValue = 0
const selectedEventName = 'serviceCatalogSelected'

// Computed
const attrs = computed(() => {
  const { options, ...restAttrs } = allAttrs
  return restAttrs
})

const listeners = computed(() => {
  const { change, hide, show, click, ...listeners } = allAttrs
  return listeners
})

const options = computed(() => {
  if (props.excludeIds.length) {
    return loadedServiceCatalog.value.filter((item) => !props.excludeIds.includes(item.key))
  }
  return loadedServiceCatalog.value
})

// Grouped options
const groupedOptions = computed(() => {
  let col = options.value
  if (searchTerm.value) {
    const results = searchList(options.value, searchTerm.value, 'text')
    // Handle Fuse.js results properly
    col = Array.isArray(results)
      ? results.map((r) => (r && typeof r === 'object' && 'item' in r ? r.item : r))
      : []
  }
  const grouped = GroupBy(col, 'categoryName')
  return grouped
})

const value = computed(() => props.modelValue)

const selectedItem = computed(() => {
  if (options.value.length) {
    if (props.multiple) {
      return (value.value || []).map((id) =>
        options.value.find((o) => {
          const optionKey = o.key
          return optionKey === id
        })
      )
    }
    return (options.value || []).find((p) => {
      const optionKey = p.key
      return optionKey === value.value || optionKey === parseInt(value.value)
    })
  }
  return undefined
})

const selectedItemFormMultiple = computed(() => {
  if (props.multiple && (selectedItem.value || []).length) {
    return selectedItem.value.filter((e) => e).map((i) => i.key)
  }
  return []
})

// Methods
const hide = () => {
  dropdownRef.value?.hide?.()
}

const handleKeyDown = (event) => {
  const allOptions = menuRef.value?.$el?.querySelectorAll?.('.scroll-dropdown-menu-item') || []
  const focusedOptionIndex = Array.from(allOptions).findIndex(
    (option) => option.id === `item-${focusedItem.value}`
  )

  if (event.key === keyEvents.ARROW_DOWN) {
    // Arrow Down: Focus next item
    const nextOption = allOptions[focusedOptionIndex + 1]
    if (nextOption && nextOption.id) {
      requestAnimationFrame(() => {
        focusedItem.value = nextOption.id.replace('item-', '')
      })
    }
    scrollActiveItemToView()
  } else if (event.key === keyEvents.ARROW_UP) {
    // Arrow Up: Focus previous item
    const prevOption = allOptions[focusedOptionIndex - 1]
    if (prevOption && prevOption.id) {
      requestAnimationFrame(() => {
        focusedItem.value = prevOption.id.replace('item-', '')
      })
    }
    scrollActiveItemToView()
  } else if (event.key === keyEvents.ENTER) {
    // Enter: Select the focused item
    selectItem(
      (options.value || []).find((option) => Number(option.key) === Number(focusedItem.value))
    )
  }
}

const scrollActiveItemToView = () => {
  if (focusedItem.value && menuRef.value && menuRef.value.$el) {
    const activeMenuItem = menuRef.value.$el.querySelector(`#item-${focusedItem.value}`)
    if (activeMenuItem) {
      activeMenuItem.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }
}

const loadServiceCatalogs = async () => {
  try {
    // First fetch categories
    await fetchCategories('service_catalog')
    // Get categories from store
    const categoriesGetter = getCategoriesByModule.value
    if (categoriesGetter) {
      serviceCatalogCategories.value = categoriesGetter('service_catalog') || []
    }

    // Load service catalogs (matching Vue 2 created() pattern exactly)
    const filter = {}
    if (props.status) {
      filter.status = props.status || attrs.value['status']
    }

    const { items } = await getServiceCatalogsApi(filter)

    const categoryMap = {}
    serviceCatalogCategories.value.forEach((c) => {
      categoryMap[c.id] = c.name
    })

    loadedServiceCatalog.value = items.map((t) => ({
      ...t,
      categoryName: categoryMap[t.categoryId] || 'Uncategorized',
      text: t.name,
      key: t.id,
    }))
  } catch (error) {
    loadedServiceCatalog.value = []
  }
}

const handleShow = () => {
  setTimeout(() => {
    searchBox.value && searchBox.value.focus?.()
    focusedItem.value = null
  }, 200)
}

const selectItem = (item) => {
  const currentValue = props.multiple ? value.value || [] : value.value
  if (Array.isArray(currentValue)) {
    if (currentValue.indexOf(item.key) === -1) {
      handleChange([...currentValue, item.key])
    } else {
      handleChange(currentValue.filter((i) => i !== item.key))
    }
  } else {
    handleChange(item.key)
    hide()
  }
}

const handleChange = (value) => {
  if (props.multiple) {
    emit(
      'selected',
      value.map((id) => options.value.find((o) => o.key === id))
    )
    // If template picker and needs custom event for template selection
    if (selectedEventName) {
      emit(
        selectedEventName,
        value.map((id) => options.value.find((o) => o.key === id))
      )
    }
    emit('update:modelValue', value)
    emit('change', value)
    emit('blur')
  } else {
    emit(
      'selected',
      options.value.find((o) => o.key === value)
    )
    if (selectedEventName) {
      emit(
        selectedEventName,
        options.value.find((o) => o.key === value)
      )
    }
    emit('update:modelValue', value || unassignedValue)
    emit('change', value || unassignedValue)
    dropdownRef.value?.hide?.()
  }
}

// Watch for store updates
watch(
  getCategoriesByModule,
  (newGetter) => {
    if (newGetter) {
      serviceCatalogCategories.value = newGetter('service_catalog') || []
    }
  },
  { immediate: true }
)

// Lifecycle - Vue 2 pattern: load data in created/mounted
onMounted(() => {
  loadServiceCatalogs()
})

defineExpose({ loadedServiceCatalog })
</script>

<style scoped>
.picker-overlay {
  z-index: 1050;
}

.wide-picker-overlay {
  min-width: 300px;
}
</style>

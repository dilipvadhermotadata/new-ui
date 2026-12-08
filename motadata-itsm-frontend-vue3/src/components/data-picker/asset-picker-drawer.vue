<template>
  <div>
    <slot>
      <a
        v-if="clickable"
        target="_blank"
        :href="
          valueItem && valueItem.name
            ? router.resolve(
                moduleName === constants.CMDB
                  ? modulesStore.getModuleRoute('cmdb', 'view', {
                      params: {
                        id: valueItem.id,
                        ciType: moduleName,
                      },
                    })
                  : modulesStore.getModuleRoute('asset', 'view', {
                      params: {
                        id: valueItem.id,
                        assetType: moduleName,
                      },
                    })
              ).href
            : undefined
        "
      >
        <span v-if="valueItem && modelValue && valueItem.name">
          {{ showOnlyName ? `${valueItem.name}` : `${valueItem.name} ${valueItem.displayName}` }}
        </span>
        <span v-else class="text-neutral-dark">
          {{ computedPlaceholder }}
        </span>
      </a>
      <FlotoDropdownPicker
        v-else
        :disabled="disabled"
        :options="[]"
        :show-no-data="false"
        :overlay-style="{ zIndex: 500 }"
      >
        <template v-slot:trigger="triggerSlotData">
          <DropdownTrigger
            :toggle="triggerSlotData.toggle"
            :disabled="disabled"
            :title="valueItem ? `${valueItem.name} ${valueItem.displayName}` : ''"
            :selected-item="
              valueItem
                ? {
                    text: `${valueItem.name} ${valueItem.displayName}`,
                    key: valueItem.id,
                  }
                : {}
            "
            :allow-clear="allowClear"
            :as-input="asInput"
            :is-open="false"
            :placeholder="computedPlaceholder"
            @click="handleTriggerClick"
            @reset="handleReset"
          />
        </template>
      </FlotoDropdownPicker>
    </slot>

    <FlotoDrawer :open="showDrawer" width="55%" @hide="hideDrawer">
      <template v-slot:title>
        {{ computedPlaceholder }}
      </template>
      <AssetSelectionList
        hide-search-selector
        selectable
        :fetch-fn="fetchAssetsFn"
        :module-name="moduleName"
        searchable
        :exclude-items-by-id="excludeItemsById"
        :max-allowed-selection="1"
        @selection-change="setSelectedItems"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="selectedItems.length === 0"
          outline
          :loading="processing"
          @click="handleSubmitSelection"
        >
          {{ t('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { getApi, searchSoftwareAssetsWithoutOSApi, searchAssetsApi } from '@modules/asset/asset-api'
import DropdownTrigger from '@components/DropdownTrigger.vue'
import AssetSelectionList from '@components/item-selection-list/asset-list.vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'AssetPickerDrawer',
})

const props = defineProps({
  modelValue: { type: Number, default: undefined },
  disabled: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: true },
  clickable: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
  moduleName: { type: String, default: undefined },
  asInput: { type: Boolean, default: true },
  placeholder: {
    type: String,
    default: undefined,
  },
  showOnlyName: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'update:modelValue'])

const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()
const constants = Constants

// Reactive data
const showDrawer = ref(false)
const processing = ref(false)
const selectedItems = ref([])
const valueItem = ref(null)

// Computed properties
const excludeItemsById = computed(() => {
  if (props.modelValue) {
    return [props.modelValue]
  }
  return []
})

const computedPlaceholder = computed(() => {
  const moduleLabel = props.moduleName ? t(props.moduleName) : ''
  return props.placeholder || `${t('select_module_label', { module: moduleLabel })}`
})

// Watch for value changes
watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      getApi(
        props.moduleName,
        newValue,
        {
          archived: true,
        },
        false
      )
        .then((data) => {
          valueItem.value = {
            ...data,
            ...(props.moduleName === constants.CMDB
              ? {
                  displayName: data.ciDisplayName,
                  name: data.ciName,
                }
              : {}),
          }
        })
        .catch(() => {
          handleReset()
        })
    } else {
      valueItem.value = null
    }
  },
  { immediate: true }
)

// Methods
const fetchAssetsFn = (moduleName, criterias, limit, offset) => {
  if (props.fetchFn) {
    return props.fetchFn(moduleName, criterias, limit, offset)
  }
  if (
    [constants.ASSET_HARDWARE, constants.CMDB, constants.ASSET_NON_IT].indexOf(props.moduleName) >=
    0
  ) {
    return searchAssetsApi(moduleName, criterias, limit, offset)
  }
  return searchSoftwareAssetsWithoutOSApi(criterias, limit, offset)
}

const handleSubmitSelection = () => {
  if (processing.value) {
    return
  }
  processing.value = true
  const selectedId = selectedItems.value.map((i) => i.id)[0]
  emit('update:modelValue', selectedId)
  emit('change', selectedId)
  processing.value = false
  hideDrawer()
}

const handleReset = () => {
  emit('update:modelValue', 0)
  emit('change', 0)
  valueItem.value = null
}

const hideDrawer = () => {
  selectedItems.value = []
  showDrawer.value = false
}

const setSelectedItems = (items) => {
  selectedItems.value = items
}

const handleTriggerClick = () => {
  if (props.disabled) {
    return
  }
  if (!props.moduleName) {
    return
  }
  setTimeout(() => {
    showDrawer.value = true
  }, 100)
}

defineExpose({ handleTriggerClick })
</script>

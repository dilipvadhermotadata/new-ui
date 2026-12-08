<template>
  <div>
    <MultipleFormItems
      v-model="configurableKeywordList"
      button-size="small"
      :show-icon="false"
      :max-items="resolvedKeywordOptions.length"
      :default-data="defaultData"
    >
      <template #add-item="{ add }">
        <MRow v-if="resolvedKeywordOptions.length">
          <MCol>
            <MButton class="items-center my-2" @click="add">
              <MIcon name="plus-circle" class="mr-1" />
              <slot name="button-title">
                {{ t('add_placeholder_configuration') }}
              </slot>
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #default="{ item, remove, index }">
        <div class="flex items-center">
          <div class="flex-1 min-w-0">
            <ConfigurableKeywordItem
              :key="item.guid"
              :keyword-options="getOptionsForItem(item)"
              class="rounded border border-solid border-neutral-lighter p-2 my-2"
              :item="item"
              :remove="remove"
              v-bind="$attrs"
            />
          </div>
        </div>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { generateId } from '@/utils/id'
import ConfigurableKeywordItem from './configurable-keyword-item.vue'
import { getConfigurableKeywordsApi } from './placeholder-configure-api'
import Constants from '@/constants'

defineOptions({ name: 'PlaceholderConfigureInput' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  moduleName: {
    type: String,
    default: '',
  },
  keywordOptions: {
    type: Array,
    default() {
      return []
    },
  },
  isKeywordOptionsAvailable: { type: Boolean, default: false },
  definedPropertyType: {
    type: String,
    default: 'print_template_type',
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const guid = generateId()
const placeholderOptions = ref([])
const localKeywordOptions = ref([])

// Seed new items empty so ConfigurableKeywordItem's per-keyword defaults
const defaultData = computed(() => ({
  keyword: '',
  fields: [],
}))

const resolvedKeywordOptions = computed(() => {
  return (props.keywordOptions || []).length > 0 ? props.keywordOptions : localKeywordOptions.value
})

const configurableKeywordList = computed({
  get() {
    return props.modelValue || []
  },
  set(val) {
    emit('update:modelValue', val || [])
  },
})

const configureKeywordModule = computed(() => {
  const assetMovementModules = [
    Constants.SEND_TO_REPAIR,
    Constants.RETURN_FROM_REPAIR,
    Constants.ASSET_TRANSFER,
  ]
  return assetMovementModules.includes(props.moduleName)
    ? Constants.ASSET_MOVEMENT
    : props.moduleName
})

// created() equivalent - only fetch if keywordOptions prop not provided
if (!props.isKeywordOptionsAvailable) {
  fetchKeywords()
}

function fetchKeywords() {
  getConfigurableKeywordsApi(configureKeywordModule.value, {
    definedPropertyType: props.definedPropertyType,
  }).then((data) => {
    localKeywordOptions.value = (data || []).map((option) => ({
      key: option.keyword,
      text: option.displayName,
    }))
  })
}

// Hide keywords already chosen by other items so each option is picked only
// once. The current item's own keyword stays visible so it can render and be
// re-picked.
function getOptionsForItem(currentItem) {
  const ownKeyword = currentItem?.keyword
  const usedByOthers = (configurableKeywordList.value || [])
    .filter((c) => c && c.guid !== currentItem?.guid && c.keyword)
    .map((c) => c.keyword)
  return (resolvedKeywordOptions.value || []).filter(
    (opt) => opt.key === ownKeyword || usedByOthers.indexOf(opt.key) === -1
  )
}
</script>

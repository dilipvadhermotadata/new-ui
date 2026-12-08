<template>
  <div class="get-record-action-input">
    <FlotoFormItem
      id="sort-field"
      :label="__t('sortBy')"
      :validation-label="__t('sortBy')"
      :model-value="formData.sortBy"
    >
      <FlotoDropdownPicker
        v-model="formData.sortBy"
        as-input
        :placeholder="tc('select')"
        :options="sortOptions"
        @update:model-value="emitChange"
      />
    </FlotoFormItem>

    <FlotoFormItem
      id="sort-order"
      :label="__t('sortByOrder')"
      :validation-label="__t('sortByOrder')"
      :model-value="formData.sortByOrder"
    >
      <FlotoDropdownPicker
        v-model="formData.sortByOrder"
        as-input
        :placeholder="tc('select')"
        :options="[
          { value: 'asc', label: __t('ascending') },
          { value: 'desc', label: __t('descending') },
        ]"
        @update:model-value="emitChange"
      />
    </FlotoFormItem>

    <IfElseList
      ref="ifElseListRef"
      no-default-group
      qual-type="batchQual"
      :model-value="formData.condition.groups"
      :operators="formData.condition.operators"
      :module-name="moduleName"
      :sub-module-name="subModuleName"
      :catalog-item-id="formData.serviceCatalogId"
      :qualification-options="qualificationOptions"
      :available-asset-type="availableAssetType"
      :use-description="true"
      show-labels
      :condition-size="4"
      :operator-size="3"
      :value-size="5"
      :max-days="365"
      v-bind="$attrs"
      @update:model-value="handleChange"
      @description-change="handleDescriptionChange"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import IfElseList from '../../if_else/if-else-list.vue'

defineOptions({ name: 'GetRecordInput' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  sortOptions: { type: Array, required: true },
  qualificationOptions: { type: Array, required: true },
  availableAssetType: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const { t, tc, __t } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const ifElseListRef = ref(null)

const formData = ref({
  sortBy: props.modelValue.sortBy || 'id',
  sortByOrder: props.modelValue.sortByOrder || 'asc',
  fetchLimit: props.modelValue.fetchLimit ?? 1,
  condition: props.modelValue.condition || { groups: [], operators: [] },
  ...props.modelValue,
})

const moduleName = computed(() => {
  const { moduleName: name } = canvasContext.selectedNode
  if (
    name &&
    [constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE, constants.ASSET_NON_IT].indexOf(name) >= 0
  ) {
    return constants.ASSET
  }
  return name
})

const subModuleName = computed(() => {
  return (canvasContext.selectedNode || {}).moduleName
})

watch(
  () => props.modelValue,
  (newValue) => {
    formData.value = {
      sortBy: newValue.sortBy || 'id',
      sortByOrder: newValue.sortByOrder || 'asc',
      fetchLimit: newValue.fetchLimit ?? 1,
      condition: newValue.condition || { groups: [], operators: [] },
      ...newValue,
    }
  },
  { deep: true }
)

onMounted(() => {
  nextTick(() => {
    emitChange()
  })
})

function emitChange() {
  emit('update:modelValue', { ...formData.value })
}

function handleChange(value) {
  formData.value = {
    ...formData.value,
    condition: value,
    conditionType: 'qualification',
  }
  emitChange()
}

function handleDescriptionChange(description) {
  emit('description-change', description)
}
</script>

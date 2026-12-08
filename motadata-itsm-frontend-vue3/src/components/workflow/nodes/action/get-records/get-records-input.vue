<template>
  <div class="get-record-action-input">
    <MCol>
      <MRow :gutter="12">
        <MCol :size="6">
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
        </MCol>

        <MCol :size="6">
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
        </MCol>
      </MRow>
    </MCol>

    <FlotoFormItem
      v-if="workflowContext.workflow.type !== 'periodic'"
      id="fetch-limit"
      :label="__t('fetchLimit')"
      :validation-label="__t('fetchLimit')"
      :model-value="formData.fetchLimit"
    >
      <MInputNumber
        v-model="formData.fetchLimit"
        :min="1"
        :max="500"
        :precision="0"
        :placeholder="__t('fetchLimit')"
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
import { resolveParentModule } from '../../../helpers/asset-modules'
import IfElseList from '../../if_else/if-else-list.vue'

defineOptions({ name: 'GetRecordsInput' })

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

const defaultFetchLimit =
  props.modelValue.fetchLimit ?? (workflowContext.workflow.type === 'periodic' ? 0 : 1)

const formData = ref({
  sortBy: props.modelValue.sortBy || 'id',
  sortByOrder: props.modelValue.sortByOrder || 'asc',
  fetchLimit: defaultFetchLimit,
  condition: props.modelValue.condition || { groups: [], operators: [] },
  ...props.modelValue,
})

const moduleName = computed(() => {
  const { moduleName: name } = canvasContext.selectedNode
  return name ? resolveParentModule(name) : name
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
      fetchLimit: newValue.fetchLimit ?? (workflowContext.workflow.type === 'periodic' ? 0 : 1),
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

<template>
  <div>
    <SortableList
      class="selected-columns-list"
      :model-value="columns"
      tag="div"
      :disabled="disabled"
      @update:model-value="handleChange"
    >
      <template #item="{ item }">
        <div
          :key="`${item.aggregateFunction || ''}${item.key}`"
          class="selected-column mb-2"
          :class="{ 'cursor-move': !disabled, 'cursor-text': disabled }"
        >
          <template v-if="columnName(item)">
            <small>
              {{ item.aggregateFunction ? t(`reportModule.${item.aggregateFunction}`) : '' }}
              {{ columnName(item) }}
            </small>
            <MTooltip v-if="reportContext?.columnValues?.[item.key] || reportType === 'summary'">
              <template #trigger>
                <FlotoAnchorLink
                  :aria-label="`${disabled ? 'view' : 'edit'} ${t('value')}`"
                  class="ml-2"
                  @click="handleValueSelection(item.key)"
                >
                  <MIcon class="text-neutral-light" :name="disabled ? 'eye' : 'pencil'" />
                </FlotoAnchorLink>
              </template>
              {{ t(disabled ? 'view_value' : 'edit_value') }}
            </MTooltip>
            <MTooltip v-if="reportType === 'tabular' && item.supportedNumericFunctions.length > 0">
              <template #trigger>
                <a class="ml-2" @click="handleNumberFunctionSelection(item.key)">
                  <MIcon class="text-neutral-light" :name="disabled ? 'eye' : 'pencil'" />
                </a>
              </template>
              {{ t(disabled ? 'view_summary_type' : 'select_summary_type') }}
            </MTooltip>
          </template>
          <template v-else>
            <span class="md-text-base font-light text-neutral-light">
              {{ tc('column_deleted') }}
            </span>
          </template>
          <FlotoAnchorLink
            v-if="!disabled"
            :ar-label="`${t('delete_value')}`"
            class="mx-2"
            @click="removeColumn(item)"
          >
            <MTooltip>
              <template #trigger>
                <MIcon name="trash-alt" class="text-secondary-red" />
              </template>
              {{ t('delete_value') }}
            </MTooltip>
          </FlotoAnchorLink>
        </div>
      </template>
    </SortableList>
    <FlotoDrawer :open="Boolean(editingColumn || editingNumberFunctionColumn)" @hide="handleHide">
      <template #title>
        <template v-if="!disabled">
          {{ t('select') }}
        </template>
        <template v-if="editingNumberFunctionColumn">
          {{ t('summary_type') }}
        </template>
        <template v-else>
          {{ tc('column', reportType === 'summary' ? 2 : 1) }}
          {{ reportType === 'summary' ? '' : t('value') }}
        </template>
      </template>
      <ValueSelection
        v-if="editingColumn"
        v-model="editingColumn.values"
        :disabled="disabled"
        sortable
        :type="reportType === 'summary' ? 'columns' : 'values'"
        :available-values="
          reportType === 'summary'
            ? sectionSelectableColumns || []
            : reportContext?.columnValues?.[editingColumn.key] || []
        "
      >
        <!-- <template v-if="reportType === 'summary'" v-slot:before-content>
          <div class="my-2">
            <MRadioGroup v-model="matchQualified">
              <MRow v-for="matchOption in matchOptions" :key="matchOption.text">
                <MCol>
                  <MRadio :key="matchOption.key" :value="matchOption.key">
                    {{ matchOption.text }}
                  </MRadio>
                </MCol>
              </MRow>
            </MRadioGroup>
          </div>
        </template> -->
      </ValueSelection>
      <NumberFunctionSelection
        v-if="editingNumberFunctionColumn"
        v-model="editingNumberFunctionColumn.numberFunctionsValue"
        :disabled="disabled"
        :available-values="sectionSelectableNumberFunctionColumns"
      />
      <template #actions="{ hide }">
        <MButton v-if="!disabled" class="mx-1" @click="handleUpdateSelection">
          {{ t('done') }}
        </MButton>
        <MButton variant="default" @click="hide">{{ t(disabled ? 'close' : 'cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import FindIndex from 'lodash/findIndex'
import SortableList from '@components/sortable/sortable-list.vue'
import ValueSelection from './value-selection.vue'
import NumberFunctionSelection from './number-function-selection.vue'
import constants from '@constants'

defineOptions({ name: 'SelectedColumns' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
  availableColumns: { type: Array, required: true },
  reportType: { type: String, required: true },
})

const emit = defineEmits(['update:model-value'])

// Inject reportContext from parent
const reportContext = inject('reportContext', {})

const editingColumn = ref(null)
const editingNumberFunctionColumn = ref(null)
const matchQualified = ref(false)
const sectionSelectableColumns = ref([])
const sectionSelectableNumberFunctionColumns = ref([])

const matchOptions = [
  { text: t('show_all_matched'), key: false },
  { text: t('show_some_matched'), key: true },
]

const columns = computed(() => {
  return props.modelValue.map((c) => ({
    ...c,
    ...props.availableColumns.find((x) => x.key === c.key),
  }))
})

function handleHide() {
  editingColumn.value = null
  editingNumberFunctionColumn.value = null
}

function columnName(column) {
  if (column.text) {
    if (
      reportContext?.collapsibleColumnSelection &&
      [
        constants.ASSET_HARDWARE,
        constants.ASSET_SOFTWARE,
        constants.ASSET_NON_IT,
        constants.ASSET_CONSUMABLE,
        constants.REQUEST,
        'general_properties',
      ].indexOf(column.groupName) === -1
    ) {
      return `${tc(column.groupName)} - ${column.text}`
    }
    return column.text
  }
  return undefined
}

function handleUpdateSelection() {
  if (editingNumberFunctionColumn.value) {
    updateNumberFunctionSelectedValues()
  } else {
    updateColumnSelectedValues()
  }
}

function updateColumnSelectedValues() {
  const index = FindIndex(props.modelValue, { key: editingColumn.value.key })
  emit('update:model-value', [
    ...props.modelValue.slice(0, index),
    { ...editingColumn.value, matchQualified: matchQualified.value },
    ...props.modelValue.slice(index + 1),
  ])
  editingColumn.value = null
  editingNumberFunctionColumn.value = null
  matchQualified.value = false
}

function updateNumberFunctionSelectedValues() {
  const index = FindIndex(props.modelValue, {
    key: editingNumberFunctionColumn.value.key,
  })
  emit('update:model-value', [
    ...props.modelValue.slice(0, index),
    {
      ...editingNumberFunctionColumn.value,
    },
    ...props.modelValue.slice(index + 1),
  ])
  editingColumn.value = null
  editingNumberFunctionColumn.value = null
}

function handleValueSelection(columnKey) {
  editingColumn.value = Object.assign(
    {},
    props.modelValue.find((c) => c.key === columnKey)
  )
  sectionSelectableColumns.value = editingColumn.value.availableColumns
  matchQualified.value = editingColumn.value.matchQualified || false
}

function handleNumberFunctionSelection(columnKey) {
  editingNumberFunctionColumn.value = Object.assign(
    {},
    props.modelValue.find((c) => c.key === columnKey)
  )
  sectionSelectableNumberFunctionColumns.value =
    editingNumberFunctionColumn.value.supportedNumericFunctions.map((i) => ({
      key: i,
      text: tc(`reportModule.numberFunction.${i}`),
    }))
}

function removeColumn(c) {
  emit(
    'update:model-value',
    props.modelValue.filter((column) => column.key !== c.key)
  )
}

function handleChange(items) {
  emit('update:model-value', items)
}
</script>

<style scoped>
.selected-column {
  border-radius: 0.5rem;
  display: inline-flex !important;
  padding: 0.25rem 0.5rem;
  margin-right: 0.5rem;
  align-items: center;
  border: 1px solid var(--border-color);
}

.selected-columns-list {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
}
</style>

<template>
  <div>
    <MRow :gutter="0">
      <MCol>
        <SortableList
          :model-value="modelValue"
          tag="div"
          class="flex flex-wrap !w-full"
          :disabled="disabled"
          @update="handleOrderChange"
        >
          <template #item="{ item }">
            <div
              class="selected-column mb-2 rounded-lg inline-flex px-2 py-1 mr-2 items-center"
              :class="{ 'cursor-move': true }"
            >
              <div class="flex items-center">
                {{ getSelectedColumnName(item) }}
              </div>
              <a v-if="!disabled" class="mx-2" @click="removeKeywordColumn(item)">
                <MTooltip>
                  <template #trigger>
                    <MIcon name="trash-alt" class="text-secondary-red" style="vertical-align: 0" />
                  </template>
                  {{ t('delete') }}
                </MTooltip>
              </a>
            </div>
          </template>
        </SortableList>
      </MCol>
    </MRow>
    <slot>
      <MButton outline @click="addNewColumn">
        {{ tc('select_column', 2) }}
      </MButton>
      <MButton
        v-if="modelValue.length"
        variant="error"
        class="mx-2 my-1"
        outline
        @click="handleRemoveAllFields"
      >
        {{ tc('remove_all_column', 2) }}
      </MButton>
    </slot>
    <FlotoDrawerForm :open="showDrawer" @cancel="hideDrawer" @submit="onSubmit">
      <template #header>
        <h5 class="mb-0">{{ t('select_columns') }}</h5>
      </template>
      <FlotoContentLoader :loading="loading">
        <FlotoFixedView>
          <MInput
            v-model="query"
            auto-focus
            class="search-box mt-2 mb-4"
            :placeholder="t('search')"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
          <div v-if="!MAX_SELECTION" class="ml-1 mb-2">
            <MCheckbox
              :checked="selectedFields.length === availableColumns.length"
              @change="handleSelectAll"
            >
              <strong>
                {{ tc('select_all_column', 2) }}
              </strong>
            </MCheckbox>
          </div>
          <FlotoScrollView>
            <MRow :gutter="0" class="pr-4">
              <MCol>
                <ColumnSelectionList
                  v-model="selectedFields"
                  :columns="availableColumns"
                  :query="query"
                  :max-selection="MAX_SELECTION"
                />
              </MCol>
            </MRow>
          </FlotoScrollView>
        </FlotoFixedView>
      </FlotoContentLoader>
      <template #actions="{ submit, hide }">
        <MButton
          id="export-btn"
          class="mx-1"
          variant="primary"
          :loading="processing"
          @click="submit"
        >
          {{ t('select') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { getKeywordColumnsApi } from './placeholder-configure-api'
import ColumnSelectionList from '@/modules/reports/components/form-components/column-selection-list.vue'
import SortableList from '@/components/sortable/sortable-list.vue'

defineOptions({ name: 'KeywordConfigureSelector' })

const MAX_SELECTION = 10

const props = defineProps({
  disabled: { type: Boolean, default: false },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  selectedKeyword: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const showDrawer = ref(false)
const processing = ref(false)
const selectedItems = ref([])
const availableColumns = ref([])
const loading = ref(false)
const query = ref('')
const selectedFields = ref([])

watch(
  () => props.modelValue,
  (newValue) => {
    selectedFields.value = [...(newValue || [])]
  },
  { immediate: true }
)

// Refetch columns whenever the selected keyword changes (and on initial
// mount). Clear the list synchronously so stale columns don't flash.
watch(
  () => props.selectedKeyword,
  (newVal, oldVal) => {
    if (!newVal || newVal === oldVal) return
    availableColumns.value = []
    getSupportData()
  },
  { immediate: true }
)

function onSubmit() {
  emit('update:modelValue', selectedFields.value)
  showDrawer.value = false
}

function handleSelectAll(event) {
  if (event === true) {
    const cols = availableColumns.value
    const selected = cols.map((a) => a.key)
    selectedFields.value = selected
  } else {
    selectedFields.value = []
  }
}

function hideDrawer() {
  query.value = ''
  showDrawer.value = false
}

function addNewColumn() {
  showDrawer.value = true
}

function getSupportData() {
  if (!props.selectedKeyword) return
  loading.value = true
  const requestedKeyword = props.selectedKeyword
  return getKeywordColumnsApi(requestedKeyword)
    .then((data) => {
      // Out-of-order response guard: ignore if the user already swapped keywords.
      if (requestedKeyword !== props.selectedKeyword) return
      availableColumns.value = data.keywords || []
    })
    .finally(() => {
      // Always reset loading — covers API rejections that would otherwise
      // leave the spinner stuck on screen.
      loading.value = false
    })
}

function getSelectedColumnName(field) {
  return (availableColumns.value.find((c) => c.key === field) || {}).text
}

function removeKeywordColumn(c) {
  emit(
    'update:modelValue',
    props.modelValue.filter((column) => column !== c)
  )
}

function handleOrderChange(data) {
  emit('update:modelValue', data.items)
}

function handleRemoveAllFields() {
  emit('update:modelValue', [])
}
</script>

<style lang="less" scoped>
.selected-column {
  border: 1px solid var(--border-color);
}
</style>

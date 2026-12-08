<template>
  <FlotoScrollDropdown
    ref="dropdownRef"
    :options="availableColumns"
    @show="handleChangeSelectedColumn"
    placement="bottomRight"
  >
    <template v-slot:trigger="triggerSlotData">
      <slot name="trigger" v-bind="triggerSlotData">
        <span @click="triggerSlotData.toggle">
          <MTooltip>
            <template v-slot:trigger>
              <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                <MIcon name="table" size="md" />
              </MButton>
            </template>
            {{ t('kanban_column_selection') }}
          </MTooltip>
        </span>
      </slot>
    </template>

    <MRow :gutter="0">
      <MCol>
        <MInput v-model="searchTerm" class="search-box" auto-focus :placeholder="t('search')">
          <template v-slot:prefix>
            <MIcon name="search" />
          </template>
        </MInput>
        <div class="my-3 column-check-list">
          <div v-if="!searchTerm" class="ant-dropdown-menu-item">
            <MCheckbox
              :checked="selectedColumns.length === filteredColumns.length"
              @change="handleSelectAll"
            >
              {{ t('select_all') }}
              {{ tc('column', 2) }}
            </MCheckbox>
          </div>
          <div class="w-full">
            <div
              v-for="column in filteredColumns"
              :id="column.key"
              :key="column.key"
              class="ant-dropdown-menu-item"
            >
              <MCheckbox
                id="field-checkbox"
                :checked="selectedColumns.includes(column.key)"
                :value="column.key"
                @change="handleKanbanColumnChange(column, $event)"
              >
                {{ column.text }}
              </MCheckbox>
            </div>
          </div>
          <div v-if="(filteredColumns || []).length === 0">
            <FlotoNoData size="small" :col-size="12" />
          </div>
        </div>
      </MCol>
    </MRow>
    <MDivider class="my-0" />
    <MRow class="my-2 justify-end" :gutter="0">
      <MButton
        id="apply-btn"
        size="small"
        outline
        variant="primary"
        class="mx-2"
        :disabled="(selectedColumns || []).length <= 0"
        @click="handleApplyColumnSelection"
      >
        {{ tc('apply') }}
      </MButton>
    </MRow>
  </FlotoScrollDropdown>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getCurrentInstance } from 'vue'
import { uniq } from 'lodash-es'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'

defineOptions({
  name: 'KanbanColumnSelector',
})

const props = defineProps({
  availableColumns: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()
const instance = getCurrentInstance()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()

const dropdownRef = ref(null)
const searchTerm = ref('')
const selectedColumns = ref([])

const filteredColumns = computed(() => {
  if (searchTerm.value) {
    return props.availableColumns.filter(
      (x) => x.text.toLowerCase().indexOf(searchTerm.value.toLowerCase()) >= 0
    )
  }
  return props.availableColumns
})

const handleKanbanColumnChange = (column, isChecked) => {
  if (isChecked) {
    selectedColumns.value = uniq([...(selectedColumns.value || []), column.key])
  } else {
    selectedColumns.value = selectedColumns.value.filter((c) => c !== column.key)
  }
}

const appliedColumnSelection = () => {
  const defaultKanbanColumns = preferenceComputed.defaultKanbanStatusColumns.value(props.moduleName)
  if (defaultKanbanColumns.length > 0) {
    selectedColumns.value = preferenceComputed.defaultKanbanStatusColumns.value(props.moduleName)
  } else {
    selectedColumns.value = props.availableColumns.map((item) => item.key)
  }
}

const handleSelectAll = (event) => {
  if (event === true) {
    selectedColumns.value = filteredColumns.value.map((i) => i.key)
  } else {
    selectedColumns.value = []
  }
}

const handleApplyColumnSelection = () => {
  dropdownRef.value.hide()
  if ((selectedColumns.value || []).length) {
    preferenceMethods
      .updateModulePreference({
        moduleName: props.moduleName,
        kanbanStatusColumns: selectedColumns.value,
      })
      .then(() => {
        emit('refresh')
      })
  } else {
    emit('refresh')
  }
}

const handleChangeSelectedColumn = () => {
  appliedColumnSelection()
}

onMounted(() => {
  appliedColumnSelection()
})
</script>

<style scoped>
.ant-dropdown-menu-item {
  padding: 5px;
}

.column-check-list {
  max-height: 150px;
  overflow-y: scroll;
}
</style>

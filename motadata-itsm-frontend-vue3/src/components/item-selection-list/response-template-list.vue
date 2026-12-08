<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :fetch-fn="getResponseTemplates"
    :columns="tableColumns"
    selectable
    :max-allowed-selection="1"
    @selection-change="emit('selection-change', $event)"
  >
    <template #add-controls="{ refreshList }">
      <MRow class="mb-2" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>
    <template #createdBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.createdAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template #updatedBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.updatedBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.updatedAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template #form>
      <span />
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getResponseTemplatesApi } from '@modules/response-template/response-template-api'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'ResponseTemplateList',
})

const { t } = useI18n()
const emit = defineEmits(['selection-change'])

// Refs
const list = ref(null)
const searchTerm = ref('')
const searchCriteria = ref({})

// Table columns
const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: t('created_by'),
    key: 'createdBy',
  },
  {
    name: t('updated_by'),
    key: 'updatedBy',
  },
]

// Methods
const getResponseTemplates = (limit, offset) => {
  return getResponseTemplatesApi({ name: searchTerm.value, enabled: true }, limit, offset)
}

const refresh = () => {
  list.value?.refresh()
}

// Expose methods for parent component access
defineExpose({
  refresh,
})
</script>

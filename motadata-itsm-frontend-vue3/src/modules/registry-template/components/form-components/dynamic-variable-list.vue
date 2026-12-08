<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :fetch-fn="getRegistryItems"
    :columns="tableColumns"
    selectable
    :per-page="10000"
    :max-allowed-selection="1"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-slot:form> </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getRegistryDynamicVariableApi } from '../../registry-template-api'

defineOptions({ name: 'DynamicVariableList' })

defineEmits(['selection-change'])

const { t } = useI18n()

const list = ref(null)

const tableColumns = [
  { name: t('display_name'), key: 'name' },
  {
    name: t('variable_name'),
    key: 'variableName',
  },
  { name: t('description'), key: 'description' },
]

function getRegistryItems() {
  return getRegistryDynamicVariableApi()
}

function refresh() {
  list.value.refresh()
}

defineExpose({ refresh })
</script>

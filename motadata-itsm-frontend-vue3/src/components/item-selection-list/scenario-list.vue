<template>
  <FlotoCrudContainer as-table :fetch-fn="getScenarios" :columns="tableColumns">
    <template v-slot:actions="{ item }">
      <td :class="{ 'hover-action-container': hoverableActions }">
        <slot name="action" :item="item" />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { getScenariosForResourceApi } from '@/modules/scenario/scenario-api'

defineOptions({ name: 'ScenarioSelectionList' })

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  hoverableActions: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('description'), key: 'description' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getScenarios(limit, offset) {
  return getScenariosForResourceApi(props.moduleName, props.resourceId, limit, offset)
}
</script>

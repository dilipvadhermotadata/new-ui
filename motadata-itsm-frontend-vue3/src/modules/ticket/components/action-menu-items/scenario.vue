<template>
  <FlotoDrawer
    :open="show"
    @update:open="(val) => $emit('update:show', val)"
    @hide="$emit('update:show', false)"
  >
    <template #title>
      {{ title }}
    </template>

    <ScenarioList :module-name="moduleName" :resource-id="resourceId">
      <template #action="{ item }">
        <MButton id="execute-btn" size="small" outline @click="handleScenarioExecute(item.id)">
          {{ t('execute') }}
        </MButton>
      </template>
    </ScenarioList>
  </FlotoDrawer>
</template>

<script setup>
import { executeScenarioApi } from '@/modules/scenario/scenario-api'
import ScenarioList from '@/components/item-selection-list/scenario-list.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  title: { type: String, required: true },
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  show: { type: Boolean, required: true },
})

const emit = defineEmits(['update:show', 'done'])

const { t, tc } = useI18n()

const handleScenarioExecute = (scenarioId) => {
  executeScenarioApi(scenarioId, props.resourceId).then(() => {
    emit('update:show', false)
    emit('done')
  })
}
</script>

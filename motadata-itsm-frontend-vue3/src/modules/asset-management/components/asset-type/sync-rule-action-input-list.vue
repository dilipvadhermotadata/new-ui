<template>
  <div>
    <template v-for="(syncRuleAction, index) in modelValue" :key="syncRuleAction.guid">
      <SyncRuleActionInput
        :model-value="syncRuleAction"
        :action-options="actionOptions"
        :qualification-options="qualificationOptions"
        :module-name="moduleName"
        :parent-id="parentId"
        :order="index + 1"
        @update:model-value="changeSyncRuleAction($event, syncRuleAction.guid)"
        @remove="removeResponseSyncRuleAction(syncRuleAction.guid)"
      />
      <MRow v-if="max > 1" :key="`${syncRuleAction.guid}-divider`" :gutter="0">
        <MCol :size="12">
          <MDivider />
        </MCol>
      </MRow>
    </template>
    <MRow :gutter="0">
      <MCol :size="12">
        <MButton v-if="modelValue.length < max" outline @click="addSyncRuleAction">
          {{ t('add_execution_group') }}
        </MButton>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import FindIndex from 'lodash/findIndex'
import { generateId } from '@/utils/id'
import { useI18n } from '@/composables/useI18n'
import SyncRuleActionInput from './sync-rule-action-input.vue'

defineOptions({ name: 'SyncRuleActionInputList' })

const { t } = useI18n()

const emit = defineEmits(['update:modelValue'])

const props = defineProps({
  parentId: { type: Number, default: undefined },
  max: { type: Number, required: true },
  modelValue: { type: Array, required: true },
  moduleName: { type: String, required: true },
  actionOptions: { type: Array, required: true },
  qualificationOptions: { type: Array, required: true },
})

function changeSyncRuleAction(change, guid) {
  const index = FindIndex(props.modelValue, { guid })
  emit('update:modelValue', [
    ...props.modelValue.slice(0, index),
    { ...props.modelValue[index], ...change },
    ...props.modelValue.slice(index + 1),
  ])
}

function removeResponseSyncRuleAction(guid) {
  emit(
    'update:modelValue',
    props.modelValue.filter((e) => e.guid !== guid)
  )
}

function addSyncRuleAction() {
  emit('update:modelValue', [
    ...props.modelValue,
    {
      guid: generateId(),
      qualifications: {
        groups: [],
        operators: [],
      },
      fieldMapping: [],
    },
  ])
}
</script>

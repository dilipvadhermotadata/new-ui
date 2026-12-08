<template>
  <div>
    <template v-for="(escalation, index) in modelValue" :key="escalation.guid">
      <EscalationInput
        :value="escalation"
        :action-options="actionOptions"
        :module-name="moduleName"
        :parent-id="parentId"
        :order="index + 1"
        @change="changeEscalation($event, escalation.guid)"
        @remove="removeResponseEscalation(escalation.guid)"
      />
      <MRow v-if="max > 1" :key="`${escalation.guid}-divider`" :gutter="0">
        <MCol :size="12">
          <MDivider />
        </MCol>
      </MRow>
    </template>
    <MRow :gutter="0">
      <MCol :size="12">
        <MButton v-if="modelValue.length < max" outline @click="addEscalation">
          {{ t('add_escalation') }}
        </MButton>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import FindIndex from 'lodash/findIndex'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import EscalationInput from './escalation-input.vue'

defineOptions({ name: 'EscalationInputList' })

const { t } = useI18n()

const props = defineProps({
  parentId: { type: Number, default: undefined },
  max: { type: Number, required: true },
  modelValue: { type: Array, required: true },
  moduleName: { type: String, required: true },
  actionOptions: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

function changeEscalation(change, guid) {
  const index = FindIndex(props.modelValue, { guid })
  emit('update:modelValue', [
    ...props.modelValue.slice(0, index),
    { ...props.modelValue[index], ...change },
    ...props.modelValue.slice(index + 1),
  ])
}

function removeResponseEscalation(guid) {
  emit(
    'update:modelValue',
    props.modelValue.filter((e) => e.guid !== guid)
  )
}

function addEscalation() {
  emit('update:modelValue', [
    ...props.modelValue,
    {
      guid: generateId(),
      durationType: 'before',
      timeUnit: 'minutes',
      actions: [],
    },
  ])
}
</script>

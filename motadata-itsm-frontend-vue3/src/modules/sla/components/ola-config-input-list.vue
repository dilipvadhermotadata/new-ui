<template>
  <div>
    <template v-for="(ola, index) in modelValue" :key="ola.guid">
      <OlaConfigInput
        :value="ola"
        :module-name="moduleName"
        :order="index + 1"
        @change="changeOla($event, ola.guid)"
        @remove="removeResponseOla(ola.guid)"
      />
      <MRow v-if="max > 1" :gutter="0"
        ><MCol :size="12"><MDivider /></MCol
      ></MRow>
    </template>
    <MRow :gutter="0">
      <MCol :size="12">
        <MButton v-if="modelValue.length < max" outline @click="addOla">{{
          t('add_operational_level_agreement')
        }}</MButton>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import FindIndex from 'lodash/findIndex'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import OlaConfigInput from './ola-config-input.vue'

defineOptions({ name: 'OlaConfigInputList' })

const { t } = useI18n()

const props = defineProps({
  max: { type: Number, required: true },
  modelValue: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])

function changeOla(change, guid) {
  const index = FindIndex(props.modelValue, { guid })
  emit('update:modelValue', [
    ...props.modelValue.slice(0, index),
    { ...props.modelValue[index], ...change },
    ...props.modelValue.slice(index + 1),
  ])
}

function removeResponseOla(guid) {
  emit(
    'update:modelValue',
    props.modelValue.filter((e) => e.guid !== guid)
  )
}

function addOla() {
  emit('update:modelValue', [
    ...props.modelValue,
    { guid: generateId(), timeUnit: 'minutes', groupId: [] },
  ])
}
</script>

<style lang="less" scoped>
.escalation-input-container {
}
</style>

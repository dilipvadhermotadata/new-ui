<template>
  <UtilityPropertyForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="goto-step-input"
            :model-value="modelValue.nextStepId"
            rules="required"
            :label="tc('goto_step')"
          >
            <FlotoDropdownPicker v-model="modelValue.nextStepId" as-input :options="gotoOptions" />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UtilityPropertyForm>
</template>

<script setup>
import { computed, inject, useAttrs } from 'vue'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import SortBy from 'lodash/sortBy'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UtilityGotoBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const canvasContext = inject('canvasContext')

const gotoOptions = computed(() => {
  const options = (canvasContext?.availableBrains || [])
    .map((brain) => ({
      key: brain.id,
      text: brain.name,
    }))
    .filter((o) => o.key !== canvasContext?.currentActiveBrain?.id)
  return SortBy(options, ['key'])
})
</script>

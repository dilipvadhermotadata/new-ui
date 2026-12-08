<template>
  <UtilityPropertyForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <template v-slot="{ availableKeywords }">
      <MCol :size="12">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <PlaceholderInput
              id="response-input"
              v-model="modelValue.response"
              :label="t('response')"
              :available-keywords="availableKeywords"
              :rules="{ required: true, description: true }"
            />
          </MCol>
        </MRow>
      </MCol>
    </template>
  </UtilityPropertyForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PlaceholderInput from './placehoder-input.vue'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'

defineOptions({ name: 'UtilityTransferChatBrainProperties' })

const attrs = useAttrs()
const { t } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])
const { handleSubmit } = useBaseBrainProperties(emit)
</script>

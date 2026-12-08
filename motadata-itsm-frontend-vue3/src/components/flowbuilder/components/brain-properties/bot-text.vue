<template>
  <BotPropertiesForm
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
              use-rich-text
              :label="t('response')"
              :available-keywords="availableKeywords"
              :rules="{ required: true, description: true }"
            />
          </MCol>
        </MRow>
      </MCol>
    </template>
  </BotPropertiesForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import PlaceholderInput from './placehoder-input.vue'
import BotPropertiesForm from './forms/bot-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'BotTextBrainProperties' })

const attrs = useAttrs()
const { t } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)
</script>

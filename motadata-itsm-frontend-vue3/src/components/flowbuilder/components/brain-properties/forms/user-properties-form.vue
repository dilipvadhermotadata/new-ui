<template>
  <BrainForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <template v-slot="{ availableKeywords }">
      <!-- single item -->
      <MCol :size="12">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <PlaceholderInput
              id="promptMessage-input"
              v-model="modelValue.promptMessage"
              :available-keywords="availableKeywords"
              :label="tc('prompt_message')"
              :rules="{ required: true, description: true }"
            />
          </MCol>
        </MRow>
      </MCol>
      <MCol :size="12">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <PlaceholderInput
              id="confirmationMessage-input"
              v-model="modelValue.confirmationMessage"
              :available-keywords="availableKeywords"
              :label="tc('confirm_mesaage')"
              :rules="{ description: true }"
              :use-rich-text="false"
            />
          </MCol>
        </MRow>
      </MCol>
      <MCol :size="12">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <FlotoFormItem
              id="retryCount-input"
              v-model="modelValue.retryCount"
              :label="tc('retry_count')"
              :placeholder="tc('retry_count')"
              type="number"
              :precision="0"
              :min="0"
              rules="min_value:0"
            />
          </MCol>
        </MRow>
      </MCol>
      <MCol v-if="modelValue.retryCount" :size="12">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <PlaceholderInput
              id="errorMessage-input"
              v-model="modelValue.errorMessage"
              :label="tc('error_message')"
              :available-keywords="availableKeywords"
              :rules="{ required: modelValue.retryCount > 0, description: true }"
            />
          </MCol>
        </MRow>
      </MCol>
      <slot :available-keywords="availableKeywords"></slot>
    </template>
    <!-- sigle item end -->
  </BrainForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import BrainForm from './brain-form.vue'
import PlaceholderInput from '../placehoder-input.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../../mixins/base-brain-properties.js'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserPropertiesForm' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)
</script>

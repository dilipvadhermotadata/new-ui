<template>
  <BotPropertiesForm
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
            id="displayName-input"
            v-model="modelValue.displayName"
            :label="tc('display_name')"
            :placeholder="tc('display_name')"
            rules="short_text"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="payload-input"
            v-model="modelValue.payload"
            :label="t('payload')"
            :placeholder="t('payload')"
            rules="short_text"
          />
        </MCol>
      </MRow>
    </MCol>
  </BotPropertiesForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import BotPropertiesForm from './forms/bot-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'BotButtonBrainProperties' })

const attrs = useAttrs()
const { t, tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)
</script>

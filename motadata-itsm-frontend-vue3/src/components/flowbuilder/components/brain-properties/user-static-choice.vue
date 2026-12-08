<template>
  <UserPropertiesForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <FlotoFormItem
            id="options-input"
            :model-value="modelValue.options"
            :label="tc('option', 2)"
            :placeholder="tc('option', 2)"
            rules="required"
          >
            <UserStaticChoiceSetInput v-model="modelValue.options" />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UserPropertiesForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import UserPropertiesForm from './forms/user-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import UserStaticChoiceSetInput from './user-static-choice-set-input.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserStaticChoiceBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)
</script>

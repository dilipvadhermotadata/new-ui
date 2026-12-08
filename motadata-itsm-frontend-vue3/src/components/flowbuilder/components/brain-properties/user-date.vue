<template>
  <UserPropertiesForm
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
            id="dateInputType-input"
            :label="tc('date_input_type')"
            :placeholder="tc('date_input_type')"
          >
            <FlotoDropdownPicker
              v-model="modelValue.dateInputType"
              :allow-clear="false"
              as-input
              rules="required|short_text"
              :options="dateInputTypeOptionsList"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UserPropertiesForm>
</template>

<script setup>
import { useAttrs } from 'vue'
import { dateInputTypeOptions } from '../../helpers/option-map'
import UserPropertiesForm from './forms/user-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserDateBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const dateInputTypeOptionsList = dateInputTypeOptions()
</script>

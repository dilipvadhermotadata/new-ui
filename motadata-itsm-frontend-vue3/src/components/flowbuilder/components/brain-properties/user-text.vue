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
          <FlotoFormItem id="input-type" :label="t('input_type')">
            <FlotoDropdownPicker
              v-model="modelValue.textUserInputType"
              :options="inputTypeOptions"
              as-input
              searchable
            />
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
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserTextBrainProperties' })

const attrs = useAttrs()
const { t, tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const inputTypeOptions = [
  { text: 'Integer', key: 'integer' },
  { text: 'Mobile Number', key: 'mobile_number' },
  { text: 'Email', key: 'email' },
  { text: 'Alpha Numeric', key: 'alpha_numeric' },
  { text: 'Alpha', key: 'alpha' },
]
</script>

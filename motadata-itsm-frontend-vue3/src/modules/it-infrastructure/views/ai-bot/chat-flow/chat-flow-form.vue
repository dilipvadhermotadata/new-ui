<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description')"
            type="textarea"
            :rows="3"
            :label="t('description')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="examples-input"
            :label="tc('list_of_examples')"
            :placeholder="tc('list_of_examples')"
          >
            <ChatFlowExamplesSetInput v-model="formData.examples" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="apply-to"
            :model-value="formData.applicableChatTypes"
            :placeholder="tc('apply_to')"
            :label="tc('apply_to')"
            rules="required|array_min_length:1"
          >
            <MCheckboxGroup :model-value="formData.applicableChatTypes" class="flex flex-col">
              <MCheckbox
                v-for="type in applicableChatTypeOptions"
                :key="type.value"
                :value="type.value"
                class="vertical-checkbox"
                @change="handleChange($event, type.value)"
              >
                {{ type.text }}
              </MCheckbox>
            </MCheckboxGroup>
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import Uniq from 'lodash/uniq'
import { useI18n } from '@/composables/useI18n'
import ChatFlowExamplesSetInput from './chatflow-example-set-input.vue'

defineOptions({ name: 'ChatFlowForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc } = useI18n()
const emit = defineEmits('update:model-value')

const applicableChatTypeOptions = computed(() => [
  {
    text: tc('select_all'),
    value: 'all',
  },
  {
    text: tc('ai_bot'),
    value: 'web',
  },
  {
    text: tc('teams'),
    value: 'teams',
  },
  {
    text: tc('slack'),
    value: 'slack',
  },
  {
    text: tc('telegram'),
    value: 'telegram',
  },
  {
    text: tc('facebook_messenger'),
    value: 'facebook_messenger',
  },
  {
    text: tc('whatsapp'),
    value: 'whatsapp',
  },
  {
    text: tc('viber'),
    value: 'viber',
  },
  {
    text: tc('line'),
    value: 'line',
  },
  {
    text: tc('google_chat'),
    value: 'google_chat',
  },
])

const allChatTypes = computed(() => applicableChatTypeOptions.value.map((option) => option.value))

// created logic
if (props.formData.applicableChatTypes && props.formData.applicableChatTypes.length === 9) {
  props.formData.applicableChatTypes = allChatTypes.value
}

function setApplicableChatType(updatedApplicableChatType) {
  return props.resetForm({
    ...props.formData,
    applicableChatTypes: updatedApplicableChatType,
  })
}

function handleChange(isChecked, field) {
  const currentTypes = props.formData.applicableChatTypes || []
  const allTypes = allChatTypes.value

  if (field === 'all') {
    setApplicableChatType(isChecked ? allTypes : [])
  } else {
    const updatedTypes = isChecked
      ? Uniq([...currentTypes, field])
      : currentTypes.filter((type) => type !== field && type !== 'all')

    if (updatedTypes.length === allTypes.length - 1) {
      setApplicableChatType(allTypes)
    } else {
      setApplicableChatType(updatedTypes)
    }
  }
}
</script>

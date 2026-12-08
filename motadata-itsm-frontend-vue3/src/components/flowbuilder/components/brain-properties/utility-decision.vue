<template>
  <UtilityPropertyForm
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
          <FlotoFormItem :label="tc('condition')">
            <QualificationList
              ref="qualificationListRef"
              v-model="modelValue.qualifications"
              :operators="modelValue.qualifications.operators"
              :module-name="Constants.REQUEST"
              :max-allowed-groups="1"
              :qualification-options="qualificationOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UtilityPropertyForm>
</template>

<script setup>
import { ref, onMounted, useAttrs } from 'vue'
import QualificationList from '@/components/qualification/qualification-list.vue'
import { getSupportedDecisionQualApi } from '@/modules/it-infrastructure/api/ai-bot-api'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({ name: 'UtilityDecisionBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()

const props = defineProps({
  ...baseBrainProps,
  chatFlowData: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const qualificationListRef = ref(null)
const qualificationOptions = ref([])

function getSupportedDecisionQual() {
  getSupportedDecisionQualApi(props.chatFlowData.id).then((data) => {
    qualificationOptions.value = data.qualifications
  })
}

onMounted(() => {
  getSupportedDecisionQual()
})
</script>

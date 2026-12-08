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
            id="chatFlowId-input"
            :model-value="modelValue.chatFlowId"
            :label="tc('chat_flow')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="modelValue.chatFlowId"
              :options="flowOptions"
              searchable
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </UtilityPropertyForm>
</template>

<script setup>
import { ref, onMounted, useAttrs } from 'vue'
import { useRoute } from 'vue-router'
import UtilityPropertyForm from './forms/utility-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'
import { getChatFlowApi } from '@/modules/it-infrastructure/api/ai-bot-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UtilityChatFlowBrainProperties' })

const attrs = useAttrs()
const { tc } = useI18n()
const route = useRoute()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const flowOptions = ref([])

function getFlowList() {
  const currentFlowId = route.params.id
  const filter = {
    excludedIds: [+currentFlowId],
    nonLoginFlow: false,
  }
  getChatFlowApi(filter).then((data) => {
    flowOptions.value = data.items.map((item) => ({
      key: item.id,
      text: item.name,
    }))
  })
}

onMounted(() => {
  getFlowList()
})
</script>

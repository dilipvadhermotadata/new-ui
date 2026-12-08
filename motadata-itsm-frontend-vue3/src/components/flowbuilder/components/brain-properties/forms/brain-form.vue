<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow :gutter="0" class="flex-1">
        <!-- single item -->
        <MCol :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="name-input"
                v-model="modelValue.name"
                auto-focus
                :label="t('name')"
                :placeholder="t('name')"
                rules="required|short_text"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="6">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="variable-input"
                v-model="modelValue.variableName"
                disabled
                :label="tc('variable_name')"
                :placeholder="tc('variable_name')"
                rules="required|short_text"
              />
            </MCol>
          </MRow>
        </MCol>
        <slot :available-keywords="availableKeywords"></slot>
        <!-- sigle item end -->
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import GroupBy from 'lodash/groupBy'
import { TransformKeyword } from '@/state/keyword/api'
import { getUtilityActionSupportedValueDataApi } from '@/modules/it-infrastructure/api/ai-bot-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'BrainForm' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  chatFlowData: { type: Object, required: true },
})

defineEmits(['update:modelValue'])

const availableKeywords = ref({})

function handleUpdateName(value) {
  // Not currently used in template but kept for future reference
}

function getSupportedValue() {
  const id = +props.chatFlowData.id
  if (!id) return
  getUtilityActionSupportedValueDataApi(id).then((data) => {
    const keyword = data.map((d) => ({
      groupName: d.groupName,
      displayName: d.name,
      keyword: d.wrappedKey,
    }))
    availableKeywords.value = GroupBy(keyword.map(TransformKeyword), 'group')
  })
}

onMounted(() => {
  getSupportedValue()
})
</script>

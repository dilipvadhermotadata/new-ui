<template>
  <MPopover
    v-model:open="isOpen"
    :destroy-tooltip-on-hide="false"
    trigger="click"
    placement="bottomRight"
    :overlay-style="{ width: '350px', zIndex: 9990 }"
    overlay-class-name="form-overlay"
  >
    <template #trigger>
      <a href="javascript:;">
        <MButton id="train-model-btn" class="mx-1" :disabled="!suggestedFields.length">
          {{ tc('train_model') }}
        </MButton>
      </a>
    </template>
    <template #content>
      <h6>{{ tc('train_model') }}</h6>
      <div v-if="showSelectAllCheckbox" class="mb-1">
        <MCheckbox
          :checked="selectedFields.length === suggestedFields.length"
          @change="handleSelectAll"
        >
          {{ t('select_all') }}
        </MCheckbox>
      </div>
      <MCheckboxGroup :model-value="selectedFields" class="!w-full">
        <TransitionGroup name="placeholder">
          <MRow v-for="field in suggestedFields" :id="field" :key="field" class="!min-w-full">
            <MCol>
              <MCheckbox :value="field" class="my-1" @change="handleChange($event, field)">
                {{ allFieldsMap[field] }}
              </MCheckbox>
            </MCol>
          </MRow>
        </TransitionGroup>
      </MCheckboxGroup>
      <MDivider class="my-1" />
      <MRow class="justify-end" :gutter="0">
        <MButton
          id="apply-btn"
          size="small"
          variant="primary"
          :loading="processing"
          :disabled="!selectedFields.length"
          @click="handleUpdate"
        >
          {{ tc('apply') }}
        </MButton>
        <MButton id="apply-btn" size="small" class="mx-2" variant="default" @click="handleCancel">
          {{ tc('cancel') }}
        </MButton>
      </MRow>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { smartSuggestionsTrainModelApi } from '../smart-suggestions-api'

defineOptions({ name: 'TrainModelBtn' })

const props = defineProps({
  moduleName: { type: String, required: true },
  fields: {
    type: Array,
    default() {
      return []
    },
  },
  supportData: {
    type: Object,
    default() {
      return {}
    },
  },
})

const { t, tc } = useI18n()

const isOpen = ref(false)
const selectedFields = ref([])
const processing = ref(false)

const suggestedFields = computed(() => {
  return props.fields
})

const showSelectAllCheckbox = computed(() => {
  return suggestedFields.value.length > 1
})

const allFieldsMap = computed(() => {
  const obj = {}
  Object.keys(props.supportData).forEach((key) => {
    props.supportData[key].forEach((option) => {
      obj[option.paramName] = option.name
    })
  })
  return obj
})

watch(
  suggestedFields,
  (newValue) => {
    selectedFields.value = newValue
  },
  { immediate: true }
)

function handleChange(isChecked, field) {
  if (isChecked) {
    selectedFields.value = [...(selectedFields.value || []), field]
  } else {
    selectedFields.value = selectedFields.value.filter((c) => c !== field)
  }
}

function handleUpdate() {
  processing.value = true
  return smartSuggestionsTrainModelApi(props.moduleName, {
    fields: selectedFields.value,
  })
    .then(() => {
      handleCancel()
    })
    .finally(() => {
      processing.value = false
    })
}

function handleCancel() {
  selectedFields.value = suggestedFields.value
  isOpen.value = false
}

function handleSelectAll(event) {
  if (event === true) {
    selectedFields.value = suggestedFields.value
  } else {
    selectedFields.value = []
  }
}
</script>

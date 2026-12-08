<template>
  <FlotoDrawerForm :open="show" @submit="handleSubmit" @cancel="$emit('update:show', false)">
    <template #header>
      {{ t('cancel_contract') }}
    </template>

    <MRow class="mb-3">
      <MCol>
        <MCheckbox v-model:checked="formData.shouldCancelChildContracts">
          {{ t('cancel_child_contract') }}
        </MCheckbox>
      </MCol>
    </MRow>

    <FlotoFormItem
      v-if="formData.shouldCancelChildContracts"
      v-model="formData.childCancelDescription"
      :label="t('reason')"
      name="childCancelDescription"
      :rules="childCancelDescriptionRules"
      type="textarea"
      :rows="5"
    />

    <template #actions="{ submit, hide }">
      <MButton :loading="processing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton variant="default" class="!ml-2" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch } from 'vue'

// Props
const props = defineProps({
  show: { type: Boolean, required: true },
  contract: { type: Object, required: true },
  updateApi: { type: Function, required: true },
})

// Emits
const emit = defineEmits(['update:show', 'done'])

// Composables
const { t } = useI18n()

// Reactive data
const processing = ref(false)
const formData = ref({
  shouldCancelChildContracts: false,
  childCancelDescription: '',
})

const childCancelDescriptionRules = computed(() => {
  return formData.value.shouldCancelChildContracts ? 'required' : ''
})

// Methods
const handleSubmit = async () => {
  if (processing.value) {
    return
  }

  try {
    processing.value = true

    const requestData = {
      contractStatus: 'cancelled',
      ...(formData.value.shouldCancelChildContracts
        ? {
            childCancelDescription: formData.value.childCancelDescription,
          }
        : {}),
    }

    await props.updateApi(requestData)

    // Reset form and close drawer
    resetForm()
    emit('update:show', false)
    emit('done')
  } catch (error) {
    console.error('Failed to cancel contract:', error)
  } finally {
    processing.value = false
  }
}

const resetForm = () => {
  formData.value = {
    shouldCancelChildContracts: false,
    childCancelDescription: '',
  }
}

// Watch for drawer close to reset form
watch(
  () => props.show,
  (newValue) => {
    if (!newValue) {
      resetForm()
    }
  }
)
</script>

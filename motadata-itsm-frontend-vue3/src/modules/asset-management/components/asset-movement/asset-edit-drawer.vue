<template>
  <div>
    <MTooltip>
      <template #trigger>
        <FlotoAnchorLink
          :aria-label="`${t('edit_name_display', { name: defaultValue.name, displayName: defaultValue.displayName })}`"
          @click="triggerAction"
        >
          <MIcon name="pencil" class="mr-2" />
        </FlotoAnchorLink>
      </template>
      {{ t('edit') }}
    </MTooltip>
    <FlotoDrawerForm :open="showForm" @submit="handleFormSubmit" @cancel="showForm = false">
      <template #header>
        {{
          t('edit_name_display', {
            name: defaultValue.name,
            displayName: defaultValue.displayName,
          })
        }}
      </template>
      <AssetEditForm v-model="formData" :movement-type="movementType" :reset-form="resetForm" />
      <template #actions="{ hide, submit }">
        <MButton id="update-btn" :loading="processing" @click="submit">{{ t('update') }}</MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AssetEditForm from './asset-edit-form.vue'

defineOptions({
  name: 'AssetEditDrawer',
})

const props = defineProps({
  movementType: { type: String, default: undefined },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  update: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger'])

// Composables
const { t } = useI18n()

// Reactive state
const showForm = ref(false)
const processing = ref(false)
const formData = ref({ ...props.defaultValue })

// Watchers
watch(
  () => props.defaultValue,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      formData.value = { ...newValue }
    }
  }
)

// Methods
const resetForm = (data) => {
  formData.value = { ...data }
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(() => {
    showForm.value = true
    formData.value = { ...props.defaultValue }
  }, 400)
}

const handleFormSubmit = () => {
  processing.value = true
  props
    .update(formData.value)
    .then(() => {
      showForm.value = false
    })
    .finally(() => (processing.value = false))
}
</script>

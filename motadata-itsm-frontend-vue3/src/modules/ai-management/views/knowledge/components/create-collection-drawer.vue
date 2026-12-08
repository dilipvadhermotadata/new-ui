<template>
  <MDrawer v-model:visible="drawerVisible" width="500px" @close="handleClose">
    <template v-slot:title>
      <span class="text-neutral font-semibold">
        {{ form.id ? t('edit_collection') : t('create_collection') }}
      </span>
    </template>
    <template #trigger><span></span></template>
    <div class="flex flex-col h-full">
      <div class="flex-1 overflow-y-auto p-4">
        <FlotoForm ref="formRef">
          <!-- Name -->
          <FlotoFormItem
            id="collection-name-input"
            v-model="form.name"
            :label="t('name')"
            rules="required|short_text"
            type="text"
            :placeholder="t('name')"
          />

          <!-- Description -->
          <FlotoFormItem
            id="collection-description-input"
            v-model="form.description"
            :label="t('description')"
            rules="subject"
            type="textarea"
            :rows="3"
            :placeholder="t('description')"
          />
          <template #submit><span></span></template>
        </FlotoForm>
      </div>

      <div class="p-4 border-t border-neutral-lighter flex justify-end gap-3">
        <MButton variant="default" @click="handleClose">
          {{ t('cancel') }}
        </MButton>
        <MButton variant="primary" @click="handleSave" :loading="loading">
          {{ form.id ? t('save') : t('create') }}
        </MButton>
      </div>
    </div>
  </MDrawer>
</template>

<script setup>
import { ref, computed, reactive, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  createAiKnowledgeSetApi,
  updateAiKnowledgeSetApi,
} from '@/modules/ai-management/ai-management-api'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  folderId: {
    type: [String, Number],
    required: true,
  },
  item: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['update:visible', 'create', 'update'])

const { t } = useI18n()

// State
const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

const formRef = ref(null)
const form = reactive({
  id: null,
  name: '',
  description: '',
  enabled: true,
})

const loading = ref(false)

// Methods
const handleClose = () => {
  drawerVisible.value = false
  resetForm()
}

const handleSave = async () => {
  if (formRef.value) {
    try {
      await formRef.value.validate()
    } catch (e) {
      return
    }
  }

  loading.value = true
  try {
    const payload = {
      ...form,
      folderId: props.folderId,
    }
    if (form.id) {
      const updatedCollection = await updateAiKnowledgeSetApi(form.id, payload)
      emit('update', updatedCollection)
    } else {
      const newCollection = await createAiKnowledgeSetApi(payload)
      emit('create', newCollection)
    }
    handleClose()
  } catch (error) {
    console.error('Failed to save collection:', error)
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.id = null
  form.name = ''
  form.description = ''
  form.enabled = true
  if (formRef.value && formRef.value.reset) {
    formRef.value.reset()
  }
}

// Update form when item changes or drawer opens
watch(
  () => props.visible,
  (val) => {
    if (val) {
      if (props.item) {
        Object.assign(form, {
          id: props.item.id,
          name: props.item.name || props.item.title || '',
          description: props.item.description || '',
          enabled: props.item.enabled !== undefined ? props.item.enabled : true,
        })
      } else {
        resetForm()
      }
    }
  }
)
</script>

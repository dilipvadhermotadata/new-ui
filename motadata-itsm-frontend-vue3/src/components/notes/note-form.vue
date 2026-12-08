<template>
  <div class="space-y-6">
    <!-- Name Field -->
    <div>
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        auto-focus
        :label="tc('name')"
        :placeholder="t('name')"
        rules="required|min:1|max:100"
        class="w-full"
      />
    </div>

    <!-- Description Field -->
    <div>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :label="t('description')"
        rules="required|description"
        type="textarea"
        :rows="5"
        :placeholder="t('description')"
        class="w-full"
      />
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'NoteForm',
})

// Props
defineProps({
  formData: { type: Object, required: true },
})

// Composables
const { t, tc } = useI18n()
</script>

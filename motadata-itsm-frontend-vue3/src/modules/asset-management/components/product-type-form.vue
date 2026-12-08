<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="type-picker"
            v-model="formData.type"
            rules="required"
            :label="tc('type')"
          >
            <FlotoDropdownPicker
              v-model="formData.type"
              :disabled="disabled"
              :allow-clear="false"
              as-input
              :options="productTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="category-picker"
            rules="required"
            :label="tc('category')"
            v-model="formData.category"
          >
            <FlotoDropdownPicker
              v-model="formData.category"
              :disabled="disabled"
              :allow-clear="false"
              as-input
              :options="productCategoryOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description_instruction')"
        :label="t('description')"
        :rows="2"
        type="textarea"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ProductTypeForm',
})

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc } = useI18n()

const productTypeOptions = [
  { text: tc('asset'), key: 'asset' },
  { text: tc('component'), key: 'component' },
  { text: tc('consumable'), key: 'consumable' },
  { text: tc('others'), key: 'others' },
]

const productCategoryOptions = [
  { text: t('it'), key: 'it' },
  { text: t('non_it'), key: 'non_it' },
]

const disabled = computed(() => {
  if (props.formData.id && !props.formData.canEdit) {
    return true
  }
  return false
})
</script>

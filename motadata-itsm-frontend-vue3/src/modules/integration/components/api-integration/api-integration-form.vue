<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="12" class="pr-2">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description_instruction')"
            :label="t('description')"
            :rows="3"
            type="textarea"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="user-dropdown"
            :model-value="formData.userId"
            rules="required|nonzero"
            :label="tc('user')"
          >
            <FlotoRequesterPicker
              v-model="formData.userId"
              as-input
              :disabled="disabled"
              mandatory-selection
              :filters="{ allowToLogin: true }"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="formData.userId && formData.id">
        <MCol :size="12">
          <FlotoFormItemReadOnly :label="tc('api_key')">
            <MInput id="generate-api-input" :model-value="formData.apiKey" disabled>
              <template v-slot:addonAfter>
                <MTooltip>
                  <template v-slot:trigger>
                    <div
                      class="cursor-pointer"
                      @click="copyGeneratedApi"
                      @mouseleave="copyGeneratedApiKey = false"
                    >
                      <MIcon name="copy" class="action-menu-icon current-color" />
                    </div>
                  </template>
                  {{ copyGeneratedApiKey ? tc('copied') : tc('click_to_copy') }}
                </MTooltip>
              </template>
            </MInput>
          </FlotoFormItemReadOnly>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@utils/copy-to-clipboard'

defineOptions({ name: 'ApiIntegrationForm' })

const { t, tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const copyGeneratedApiKey = ref(false)

const disabled = computed(() => {
  if (props.formData.id) {
    return true
  }
  return false
})

function copyGeneratedApi() {
  copyToClipboard(props.formData.apiKey)
  copyGeneratedApiKey.value = true
}
</script>

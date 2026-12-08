<template>
  <MCol class="agent-credential-profile-form-container">
    <MRow :gutter="0">
      <MCol :lg="12" :sm="12" auto-size>
        <FlotoFormItem
          id="name-input"
          v-model="formData.name"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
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
    <MRow v-if="formData.id">
      <MCol :size="12" class="flex flex-col h-full">
        <MRow>
          <MCol :size="12">
            <h5 class="mt-2">{{ t('auth_key') }}</h5>
          </MCol>
        </MRow>
        <MDivider class="mt-0" />
        <MRow class="flex-1 min-h-0">
          <MCol :size="12" class="h-full">
            <FlotoFormItem read-only :label="t('basic_authorization')">
              <MInput id="sp-entity-id-input" :value="formData.basicAuth" disabled>
                <template v-slot:addonAfter>
                  <MTooltip>
                    <template v-slot:trigger>
                      <span
                        role="button"
                        tabindex="0"
                        class="cursor-pointer"
                        @keydown.enter="copiedBaseAuthorization"
                        @mouseleave="copyBaseAuthorization = false"
                        @click="copiedBaseAuthorization"
                      >
                        <MIcon name="copy" class="action-menu-icon current-color" />
                      </span>
                    </template>
                    {{ copyBaseAuthorization ? tc('copied') : tc('click_to_copy') }}
                  </MTooltip>
                </template>
              </MInput>
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </MCol>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

defineOptions({ name: 'AgentCredentialProfileForm' })

const { t, tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
})

const copyBaseAuthorization = ref(false)

const copiedBaseAuthorization = () => {
  copyToClipboard(props.formData.basicAuth)
  copyBaseAuthorization.value = true
}
</script>

<style lang="less">
.agent-credential-profile-form-container {
  .@{ant-prefix}-input-group-addon {
    padding: 0;

    > span {
      padding: 8px 10px;
    }
  }
}
</style>

<template>
  <MRow>
    <MCol :size="12">
      <FlotoFormItem read-only :label="__t('base_authorization')">
        <MInput :model-value="info.basicAuth">
          <template v-slot:addonAfter>
            <MTooltip>
              <template v-slot:trigger>
                <div
                  class="cursor-pointer"
                  @mouseleave="copyBaseAuthorization = false"
                  @click="copiedBaseAuthorization"
                >
                  <MIcon name="copy" class="action-menu-icon" />
                </div>
              </template>
              {{
                copyBaseAuthorization
                  ? tc('copied_base_authorization')
                  : tc('copy_base_authorization')
              }}
            </MTooltip>
          </template>
        </MInput>
      </FlotoFormItem>
      <MRow>
        <MCol :sm="6" :size="12">
          <FlotoFormItemReadOnly :label="__tc('client_id')">
            {{ info.clientId }}
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :sm="6" :size="12">
          <FlotoFormItemReadOnly :label="__tc('client_secret')">
            {{ info.clientSecret }}
          </FlotoFormItemReadOnly>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'TransientInfo' })

import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@utils/copy-to-clipboard'

const { tc, __t, __tc } = useI18n()

const props = defineProps({
  info: { type: Object, required: true },
})

const copyBaseAuthorization = ref(false)

function copiedBaseAuthorization() {
  copyToClipboard(props.info.basicAuth)
  copyBaseAuthorization.value = true
}
</script>

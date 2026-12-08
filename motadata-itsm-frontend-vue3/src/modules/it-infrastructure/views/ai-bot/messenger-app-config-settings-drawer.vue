<template>
  <a @click="trigger">
    <slot>
      <MTooltip>
        <template v-slot:trigger>
          <MButton shape="circle" variant="neutral-lighter" :shadow="false" class="mx-1">
            <MIcon name="cog" size="md" />
          </MButton>
        </template>
        {{ tc('messenger_settings') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleSubmit" @cancel="cancelAction">
      <template v-slot:header>
        {{ tc('messenger_settings') }}
      </template>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="access-token-input"
            v-model="formData.accessToken"
            :placeholder="tc('verify_token')"
            :label="tc('verify_token')"
            :rules="{ max: 255 }"
          />
        </MCol>
      </MRow>

      <template v-slot:actions="{ submit, hide }">
        <MButton id="save-btn" :loading="processing" :disabled="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getMessengerAppConfigSettingsApi,
  updateMessengerAppConfigSettingsApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

defineOptions({ name: 'MessengerAppConfigSettingsDrawer' })

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})
const processing = ref(false)

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  getMessengerAppConfigSettingsApi().then((data) => {
    formData.value = data
  })
}

// Local `processing` ref: FlotoDrawerForm's actions slot exposes no such prop, so the old
// `:loading="processing"` bound to undefined. Closing inside .then keeps the drawer open
// until the save actually lands.
function handleSubmit() {
  processing.value = true
  return updateMessengerAppConfigSettingsApi(formData.value)
    .then((data) => {
      formData.value = data
      isDrawerOpen.value = false
    })
    .finally(() => {
      processing.value = false
    })
}

function cancelAction() {
  isDrawerOpen.value = false
}
</script>

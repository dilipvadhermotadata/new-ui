<template>
  <a @click="trigger">
    <slot>
      <MTooltip>
        <template #trigger>
          <MButton shape="circle" variant="neutral-lighter" :shadow="false" class="mx-1">
            <MIcon name="cog" size="md" />
          </MButton>
        </template>
        {{ tc('email_setting', 2) }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleSubmit" @cancel="cancelAction">
      <template #header>
        {{ tc('email_setting', 2) }}
      </template>

      <FlotoFormItem type="textarea" :rows="3" :label="t('email_header')">
        <FlotoRichEditor
          id="header-description-input"
          v-model="formData.header"
          :placeholder="t('email_header')"
          :affix-toolbar="false"
          :disallowed-extensions="['video']"
        />
      </FlotoFormItem>
      <FlotoFormItem type="textarea" :rows="3" :label="t('email_footer')">
        <FlotoRichEditor
          id="footer-description-input"
          v-model="formData.footer"
          :placeholder="t('email_footer')"
          :affix-toolbar="false"
          :disallowed-extensions="['video']"
        />
      </FlotoFormItem>
      <template #actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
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
import { getEmailSettingsApi, updategetEmailSettingsApiApi } from '../email-notification-api'

defineOptions({ name: 'EmailSettingsDrawer' })

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = ref({})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  getEmailSettingsApi().then((data) => {
    formData.value = data
  })
}

function handleSubmit() {
  const emailSettingsData = {
    ...formData.value,
    header: formData.value.header ? formData.value.header : '',
    footer: formData.value.footer ? formData.value.footer : '',
  }
  updategetEmailSettingsApiApi(emailSettingsData).then((data) => {
    formData.value = data
  })
  isDrawerOpen.value = false
}

function cancelAction() {
  isDrawerOpen.value = false
}
</script>

<template>
  <div>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="name-input"
          v-model="formData.name"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="user-import-config-enable" :label="__t('enabled')">
          <MSwitch :checked="formData.enabled" size="small" @change="formData.enabled = $event" />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="identifier-picker"
          rules="required"
          v-model="formData.pluginIdentifier"
          :label="tc('plugin')"
        >
          <PluginPicker v-model="formData.pluginIdentifier" as-input />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="12">
        <FlotoFormItem id="notification-email-picker" :label="tc('email', 2)">
          <FlotoTagsPicker
            v-model="formData.notificationEmail"
            type="email"
            :placeholder="__t('notification_email_placeholder')"
            :label="__t('notification_email')"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="12">
        <MCheckbox
          id="block-missing-users"
          :checked="formData.blockUnFoundUser"
          @change="(val) => (formData.blockUnFoundUser = val)"
        >
          {{ __t('block_missing_users') }}
        </MCheckbox>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import PluginPicker from '@/modules/plugin-server/components/plugin-picker.vue'

defineOptions({ name: 'CustomSsoUserSyncForm' })

defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc, __t } = useI18n()
</script>

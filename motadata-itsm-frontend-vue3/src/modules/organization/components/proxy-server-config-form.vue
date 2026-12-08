<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <FlotoFormItem
        id="name-input"
        v-model="formData.name"
        :placeholder="t('name')"
        rules="required|short_text"
        :label="t('name')"
      />
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="proxy-type-picker"
            :model-value="formData.proxyType"
            :label="t('proxy_type')"
            rules="required"
            :placeholder="t('proxy_type')"
          >
            <FlotoDropdownPicker
              v-model="formData.proxyType"
              as-input
              :allow-clear="false"
              :disabled="Boolean(formData.id)"
              :options="proxyTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="host-input"
            v-model="formData.proxyHost"
            rules="required"
            :label="tc('host')"
            :placeholder="tc('host')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="port-input"
            v-model="formData.proxyPort"
            type="number"
            :precision="0"
            rules="required|nonzero|min:1|max:4"
            :label="tc('port')"
            :placeholder="tc('port')"
          />
        </MCol>
        <MCol v-if="formData.proxyType === 'dmz'" :size="6">
          <FlotoFormItem id="enable-file-storage-on-dmz" :label="tc('enable_file_storage_on_dmz')">
            <MSwitch
              :checked="formData.enableFileStorageOnDmz"
              size="small"
              @change="formData.enableFileStorageOnDmz = $event"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="formData.proxyType === 'configure_manually'" :size="6">
          <FlotoFormItem
            id="username-input"
            v-model="formData.userName"
            :label="t('user_name')"
            :placeholder="t('user_name')"
          />
        </MCol>
      </MRow>
      <MRow v-if="formData.proxyType === 'configure_manually'">
        <MCol :size="6">
          <PasswordInput
            id="password-input"
            v-model="formData.password"
            :label="tc('password')"
            :placeholder="tc('password')"
            :rules="{ required: Boolean(formData.userName) }"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@components/password-input.vue'

defineOptions({ name: 'ProxyServerConfiguration' })

defineProps({
  formData: { type: Object, required: true },
})

const { t, tc, __t } = useI18n()

const proxyTypeOptions = [
  { text: __t('configure_manually'), key: 'configure_manually' },
  { text: __t('dmz'), key: 'dmz' },
]
</script>

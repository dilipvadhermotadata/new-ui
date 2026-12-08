<template>
  <a @click="trigger">
    <slot>
      <MButton id="settings-btn" variant="default">
        {{ tc('setting', 2) }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header> {{ tc('setting', 2) }} </template>
      <FlotoFormItem
        id="enabled-disable-mobile-discovery-switch"
        :label="tc('enable_disable_mobile_discovery')"
      >
        <MSwitch v-model="formData.enabled" size="small" />
      </FlotoFormItem>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.discoveryCycle"
            :rules="{
              numeric: true,
              nonzero: true,
              min_value: formData.refreshCycle,
            }"
            :label="`${tc('discovery_cycle')}`"
          >
            <MInputGroup compact class="input-group-container">
              <div class="flex-1">
                <MInputNumber
                  id="discovery-cycle-input"
                  v-model="formData.discoveryCycle"
                  type="number"
                  :precision="0"
                />
              </div>
              <div
                class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                style="display: inline-flex"
              >
                {{ tc('minutes', 2) }}
              </div>
            </MInputGroup>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.refreshCycle"
            :rules="{
              numeric: true,
              nonzero: true,
            }"
            :label="`${tc('refresh_cycle')}`"
          >
            <MInputGroup compact class="input-group-container">
              <div class="flex-1">
                <MInputNumber
                  id="refresh-cycle-input"
                  v-model="formData.refreshCycle"
                  type="number"
                  :precision="0"
                />
              </div>
              <div
                class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                style="display: inline-flex"
              >
                {{ tc('minutes', 2) }}
              </div>
            </MInputGroup>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="formData.enabled">
        <MCol :size="6">
          <span>{{ tc('scan_qr_for_mobile_discovery') }}</span>
          <div class="p-2 px-0">
            <!-- TFS-42935 L9: not lazy, the inline QR must render immediately -->
            <img :src="qrCodeString" style="border: 1px solid white" />
          </div>
        </MCol>
      </MRow>
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton id="update-btn" :loading="processing" @click="submit">
          {{ tc('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getMobileAgentSettingsApi,
  updateMobileAgentSettings,
  getMobileAgentSettingsQrCodeApi,
} from '../../api/discovery-agents-api'
import { generateQrCodeForAsset } from '@/utils/qrcode'

defineOptions({ name: 'SettingsDrawer' })

const { tc } = useI18n()

const drawer = ref(null)
const isDrawerOpen = ref(false)
const formData = reactive({})
const qrCodeString = ref(undefined)

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  getMobileAgentSettingsApi().then((data) => {
    Object.assign(formData, data)
  })
  getMobileAgentSettingsQrCodeApi().then((data) => {
    generateQrCodeForAsset(data, {
      serverUrl: 'serverUrl',
      mobileActivationCode: 'mobileActivationCode',
    }).then((result) => {
      qrCodeString.value = result
    })
  })
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleSubmit = () => {
  updateMobileAgentSettings(formData).then((data) => {
    Object.assign(formData, data)
    isDrawerOpen.value = false
  })
}
</script>

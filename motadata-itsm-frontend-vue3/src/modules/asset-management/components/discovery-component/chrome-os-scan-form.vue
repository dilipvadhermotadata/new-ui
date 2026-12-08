<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow :gutter="0">
      <MCol>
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
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :placeholder="t('description')"
              rules="description"
              :label="t('description')"
              type="textarea"
              :rows="5"
            />
          </MCol>
        </MRow>
        <MRow :size="12">
          <MCol :size="6">
            <FlotoFormItem id="location-picker" :label="tc('location')">
              <FlotoLocationPicker
                v-model="formData.location"
                :placeholder="tc('location')"
                class="w-full"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="department-picker" :label="t('department')">
              <FlotoDepartmentPicker v-model="formData.department" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <div :style="{ position: 'relative' }">
              <CredentialDrawer
                :style="
                  isRtl
                    ? { position: 'absolute', left: '0', zIndex: '9' }
                    : { position: 'absolute', right: '0', zIndex: '9' }
                "
                @refresh="handleCredentialCreated"
              />
              <FlotoFormItem
                id="credential-ids-picker"
                v-model="formData.credentialId"
                rules="required|nonzero"
                :label="tc('credentials')"
              >
                <CredentialsPicker
                  :key="credentialRenderCount"
                  v-model="formData.credentialId"
                  discovery-type="oauth"
                  as-input
                />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <div :style="{ position: 'relative' }">
              <FlotoFormItem
                id="poller-ids-picker"
                v-model="formData.pollerId"
                :label="tc('poller')"
                :rules="{
                  required: isSaasApplication,
                  nonzero: isSaasApplication,
                }"
              >
                <PollerConfigPicker v-model="formData.pollerId" as-input />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import CredentialsPicker from '@/components/data-picker/credentials-picker.vue'
import CredentialDrawer from '@/components/item-creation-forms/credential-drawer.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'

defineOptions({ name: 'ChromeOsScanForm' })

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()
const { isSaasApplication } = useLicenseComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const emit = defineEmits(['change'])

const credentialRenderCount = ref(1)

// TFS-40290: ChromeOS uses a single-select credential picker. Replace the
// previously selected credential with the newly created one.
const handleCredentialCreated = (newCredential) => {
  credentialRenderCount.value = credentialRenderCount.value + 1
  if (!newCredential || !newCredential.id) {
    return
  }
  props.formData.credentialId = newCredential.id
}
</script>

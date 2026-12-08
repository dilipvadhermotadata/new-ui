<template>
  <FlotoContentLoader :loading="loading">
    <FlotoFixedView :gutter="0">
      <MRow :gutter="0" class="px-2 my-2">
        <MCol :size="8">
          <MRow :gutter="0" class="!flex items-center">
            <MCol :size="6" class="min-w-0">
              <div class="flex flex-1 flex-col self-start min-w-0">
                <MInput v-model="searchTerm" auto-focus :placeholder="tc('search')">
                  <template v-slot:suffix>
                    <MIcon name="search" />
                  </template>
                </MInput>
              </div>
            </MCol>
            <MCol :size="6" class="!flex justify-end">
              <div>
                <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                  {{ t('update') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="getModuleRoute('admin')"
                  variant="default"
                  as-button
                >
                  {{ t('cancel') }}
                </FlotoLink>
              </div>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
      <FlotoScrollView>
        <MRow :gutter="0" class="px-2">
          <MCol :size="8">
            <MarkedContent :text="searchTerm">
              <FlotoForm
                ref="formRef"
                layout="vertical"
                class="support-portal-setting-form"
                @submit="handleSubmit"
              >
                <SupportPortalSettingsFormFields
                  :form-data="formData"
                  :reset-form="handleResetForm"
                />
                <MDivider />
                <template v-slot:submit>
                  <span />
                </template>
              </FlotoForm>
            </MarkedContent>
          </MCol>
        </MRow>
      </FlotoScrollView>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import MarkedContent from '@/modules/admin/components/marked-content.vue'
import SupportPortalSettingsFormFields from './support-portal-settings-form-fields.vue'
import {
  getSupportPortalConfigApi,
  updateSupportPortalConfigApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'

defineOptions({ name: 'SupportPortalSettings' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const formRef = ref(null)
const searchTerm = ref('')
const loading = ref(true)
const processing = ref(false)
const formData = ref({})

// created logic (top-level = Vue 2 created equivalent)
getSupportPortalConfigApi()
  .then((data) => {
    formData.value = data
    if (!formData.value.allowToReopenClosedReq || !formData.value.allowToReopenResolvedReq) {
      formData.value = {
        ...data,
        closedGraceTimeType: data.closedGraceTimeType === 'days' ? 'days' : 'unlimited',
        resolvedGraceTimeType: data.resolvedGraceTimeType === 'days' ? 'days' : 'unlimited',
      }
    }
  })
  .finally(() => {
    loading.value = false
  })

function handleResetForm(data) {
  formData.value = {
    ...formData.value,
    ...data,
  }
}

function submitForm() {
  formRef.value?.submit()
}

function handleSubmit() {
  processing.value = true
  updateSupportPortalConfigApi(formData.value)
    .then((data) => {
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>

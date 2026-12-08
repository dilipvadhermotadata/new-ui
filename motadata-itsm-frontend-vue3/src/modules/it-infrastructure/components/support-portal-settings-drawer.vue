<template>
  <FlotoAnchorLink :aria-label="tc('support_portal_setting')" @click="triggerAction">
    <slot name="trigger">
      <a class="mr-2">
        <MIcon name="cogs" class="mr-4" />
      </a>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      width="70%"
      @cancel="handleDrawer"
      @hide="handleDrawer"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ tc('support_portal_setting') }}
      </template>
      <div class="w-full mx-3 support-portal-setting-form">
        <MRow :gutter="0" class="flex flex-1 items-center sticky-search">
          <MCol :size="6" class="mt-1 mb-3">
            <div class="flex flex-1 flex-col self-start min-w-0">
              <MInput v-model="searchTerm" auto-focus :placeholder="tc('search')">
                <template v-slot:suffix>
                  <MIcon name="search" />
                </template>
              </MInput>
            </div>
          </MCol>
        </MRow>
        <MarkedContent :text="searchTerm">
          <SupportPortalSettingsFormFields :form-data="formData" :reset-form="handleResetForm" />
        </MarkedContent>
      </div>

      <template v-slot:actions="{ submit, hide }">
        <MButton id="submit-btn" variant="primary" :loading="processing" @click="submit">
          {{ tc('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getSupportPortalSettingsByIdApi,
  updateSupportPortalSettingsByIdApi,
} from '@/modules/it-infrastructure/api/support-portal-crud-api'
import MarkedContent from '@/modules/admin/components/marked-content.vue'
import SupportPortalSettingsFormFields from './support-portal-settings-form-fields.vue'

defineOptions({ name: 'SupportPortalSettingsDrawer' })

const props = defineProps({
  supportPortalSettingsId: { type: Number, required: true },
})

const emit = defineEmits(['trigger'])

const { tc } = useI18n()

const loading = ref(true)
const isDrawerOpen = ref(false)
const processing = ref(false)
const formData = ref({})
const searchTerm = ref('')

function handleResetForm(data) {
  formData.value = {
    ...formData.value,
    ...data,
  }
}

function handleDrawer() {
  isDrawerOpen.value = false
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    getSupportPortalSettingsByIdApi(props.supportPortalSettingsId).then((data) => {
      formData.value = data
      isDrawerOpen.value = true
    })
  }, 100)
}

function handleSubmit() {
  processing.value = true
  updateSupportPortalSettingsByIdApi(formData.value, props.supportPortalSettingsId)
    .then((data) => {
      handleDrawer()
    })
    .finally(() => {
      processing.value = false
    })
}
</script>

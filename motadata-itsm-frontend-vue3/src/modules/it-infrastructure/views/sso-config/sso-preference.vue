<template>
  <FlotoContentLoader :loading="loading">
    <MRow class="px-4 mb-4" :gutter="0">
      <MCol :size="4">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem
            id="enforce-sso-login-only"
            :label="__t('enforce_authenticate_with_single_signon_only')"
          >
            <MSwitch
              :checked="formData.enforceSsoLoginOnly"
              :size="switchSize"
              @change="formData.enforceSsoLoginOnly = $event"
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="showScopeOptions"
            id="sso-application-scope"
            :label="__t('enforce_sso_authentication_to')"
          >
            <MRadioGroup
              v-model="formData.ssoApplicationScope"
              :options="scopeOptions"
              @change="handleResetUsers"
            />
          </FlotoFormItem>
          <FlotoFormItem v-if="showExcludePicker" id="excluded-users" :label="__t(excludeLabelKey)">
            <component
              :is="excludePickerComponent"
              v-model="formData.excludedUsers"
              multiple
              as-input
              :filter-data="excludePickerFilter"
            />
          </FlotoFormItem>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getSsoPreferenceApi, updateSsoPreferenceApi } from '../../api/sso-config-api'

defineOptions({ name: 'SsoPreference' })

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

const scopeOptions = computed(() => [
  { text: __t('all_users'), value: 'all_users' },
  { text: __t('only_requesters'), value: 'only_requesters' },
  { text: __t('only_technicians'), value: 'only_technicians' },
])

const showScopeOptions = computed(() => Boolean(formData.enforceSsoLoginOnly))

const showExcludePicker = computed(
  () => Boolean(formData.enforceSsoLoginOnly) && Boolean(formData.ssoApplicationScope)
)

const excludeLabelKey = computed(() => {
  if (formData.ssoApplicationScope === 'only_requesters') {
    return 'exclude_requester'
  }
  if (formData.ssoApplicationScope === 'only_technicians') {
    return 'exclude_technician'
  }
  return 'exclude_user'
})

// Mirrors 2FA: /requester/search also returns technicians, so it covers "All Users".
const excludePickerComponent = computed(() =>
  formData.ssoApplicationScope === 'only_technicians'
    ? 'FlotoTechnicianPicker'
    : 'FlotoRequesterPicker'
)

// The requester search also returns technicians, so narrow it for "Only Requesters".
const excludePickerFilter = computed(() =>
  formData.ssoApplicationScope === 'only_requesters'
    ? { key: 'userType', value: 'requester' }
    : undefined
)

// An un-migrated backend omits both fields; defaulting here keeps the radios rendered and
// reproduces legacy behavior (all_users + no exclusions) instead of an empty scope.
function applyPreference(data) {
  Object.assign(formData, data, {
    ssoApplicationScope: data.ssoApplicationScope || formData.ssoApplicationScope || 'all_users',
    excludedUsers: data.excludedUsers || formData.excludedUsers || [],
  })
}

// created logic
getSsoPreferenceApi().then((data) => {
  applyPreference(data)
  loading.value = false
})

// Exclusions picked under the previous scope are not eligible under the new one and the
// server rejects them, so drop the selection rather than submit a doomed payload.
function handleResetUsers() {
  formData.excludedUsers = []
}

function handleSubmit() {
  processing.value = true
  updateSsoPreferenceApi(formData)
    .then((data) => {
      applyPreference(data)
    })
    .finally(() => (processing.value = false))
}

defineExpose({
  loading,
  showScopeOptions,
  showExcludePicker,
  processing,
  formData,
  scopeOptions,
  excludeLabelKey,
  excludePickerComponent,
  excludePickerFilter,
  handleResetUsers,
  handleSubmit,
})
</script>

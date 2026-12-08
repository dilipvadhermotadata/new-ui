<template>
  <FlotoDrawerForm
    :open="showDrawer"
    :processing="processing"
    @cancel="handleCancel"
    @submit="handleSubmit"
  >
    <template #header>
      {{ t('credential') }}
    </template>
    <div class="flex flex-col p-4 mb-4 bg-gradient bordered border-neutral-light rounded">
      <div class="flex items-center gap-2 mb-2">
        <MIcon name="book-open" size="lg" />
        <span class="text-base font-semibold">
          {{ t('configure_administrator_credential') }}
        </span>
      </div>
      <ol
        class="text-regular ml-6 mb-2 list-decimal"
        style="color: var(--neutral-regular); line-height: 2"
      >
        <li>
          {{ t('credential_instruction_macos_only_prefix') }}
          <strong>{{ t('credential_instruction_macos_only_emphasis') }}</strong>
          {{ t('credential_instruction_macos_only_suffix') }}
        </li>
        <li>
          {{ t('credential_instruction_administrator_account_prefix') }}
          <strong>{{ t('credential_instruction_administrator_account_emphasis') }}</strong>
          {{ t('credential_instruction_administrator_account_suffix') }}
        </li>
        <li>
          {{ t('credential_instruction_enter_username_prefix') }}
          <strong>{{ t('username') }}</strong
          >.
        </li>
        <li>
          {{ t('credential_instruction_enter_password_prefix') }}
          <strong>{{ t('password') }}</strong
          >.
        </li>
        <li>
          {{ t('credential_instruction_click_save_prefix') }}
          <strong>{{ t('save') }}</strong
          >.
        </li>
        <li>
          {{ t('credential_instruction_used_by_os_patch_deployment_prefix') }}
          <strong>{{ t('credential_instruction_os_patch_deployment_emphasis') }}</strong>
          {{ t('credential_instruction_used_by_os_patch_deployment_suffix') }}
        </li>
      </ol>
      <div class="flex items-center text-orange-600">
        <MIcon name="exclamation-triangle" class="mr-2" />
        {{ t('credential_instruction_admin_rights_warning') }}
      </div>
    </div>
    <MAlert
      v-if="nonMacCount > 0"
      type="warning"
      banner
      :closable="false"
      class="mb-4 light-warning-alert"
    >
      <div class="text-orange-600">
        {{ t('credential_non_mac_endpoints_skipped_warning', { count: nonMacCount }) }}
      </div>
    </MAlert>
    <FlotoFormItem
      id="admin-username-input"
      v-model="formData.adminUserName"
      :label="t('username')"
      :placeholder="t('username')"
      rules="required"
    />
    <FlotoFormItem
      id="admin-password-input"
      v-model="formData.adminPassword"
      type="password"
      :label="t('password')"
      :placeholder="t('password')"
      :rules="passwordRules"
      @focus="handlePasswordFocus"
    />
    <template #actions="{ submit }">
      <MButton id="save-credential-btn" :loading="processing" @click="submit">
        {{ t('save') }}
      </MButton>
      <MButton id="cancel-credential-btn" class="!ml-2" variant="default" @click="handleCancel">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ConfigureCredential' })

// A fixed-length placeholder — never the real password's length — shown only
// as an indicator that a password already exists on the endpoint. It is
// cleared, not submitted, the moment the user focuses or types (CRED_001 §9).
const PASSWORD_MASK = '••••••••'

const props = defineProps({
  // Prefilled Username for the single-endpoint detail-page flow (CRED_001 §9).
  // Left undefined/blank for the bulk-selection flow, which always opens blank (§8).
  adminUserName: { type: String, default: '' },
  updateApi: { type: Function, default: undefined },
  // Bulk-selection flow only — count of selected endpoints that are not macOS.
  // The backend accepts adminUserName/adminPassword for any platform but only
  // OS Patch Deployment on macOS ever reads it, so non-mac endpoints silently
  // keep an inert credential. Warn instead of relying on a backend failure.
  nonMacCount: { type: Number, default: 0 },
})
const emit = defineEmits(['done'])

const { t } = useI18n()

const showDrawer = ref(false)
const processing = ref(false)
const hasExistingPassword = ref(false)
const passwordTouched = ref(false)
const formData = ref({ adminUserName: '', adminPassword: '' })

// Save is blocked while blank UNLESS a password already exists on the endpoint
// and the mask is still untouched — in that case the mask represents "keep
// the existing password unchanged" (§7, §9). Once focused/typed, blank is no
// longer a no-op and must be required again like the first-time state.
const passwordRules = computed(() =>
  hasExistingPassword.value && !passwordTouched.value ? '' : 'required'
)

function handlePasswordFocus() {
  if (!passwordTouched.value && hasExistingPassword.value) {
    passwordTouched.value = true
    formData.value.adminPassword = ''
  }
}

function handleCancel() {
  showDrawer.value = false
}

function handleSubmit() {
  if (!props.updateApi) return Promise.resolve()
  // Untouched mask means "leave the existing password as-is" — omit it from the payload.
  const change = { adminUserName: formData.value.adminUserName }
  if (passwordTouched.value || !hasExistingPassword.value) {
    change.adminPassword = formData.value.adminPassword
  }
  processing.value = true
  return props
    .updateApi(change)
    .then(() => {
      showDrawer.value = false
      emit('done')
    })
    .catch((error) => {
      // Error toast is surfaced by the api wrapper (computer-api.js updateAdminCredentialApi)
      // using the backend userMessage; keep the drawer open so the user can retry.
      throw error
    })
    .finally(() => {
      processing.value = false
    })
}

// Programmatic API — parent opens this drawer after closing the action-menu dropdown,
// same pattern as ticket bulk-actions' Close/Update/Merge drawers.
defineExpose({
  open: () => {
    passwordTouched.value = false
    hasExistingPassword.value = Boolean(props.adminUserName)
    formData.value = {
      adminUserName: props.adminUserName || '',
      adminPassword: hasExistingPassword.value ? PASSWORD_MASK : '',
    }
    showDrawer.value = true
  },
})
</script>

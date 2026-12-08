<template>
  <FlotoContentLoader :loading="loading" skeleton="profile-form" class="min-h-0">
    <FlotoForm ref="formRef" class="flex flex-col flex-1" @submit="handleSubmit">
      <MRow :gutter="0" class="mb-4 px-4">
        <MCol :lg="12" :sm="12" auto-size>
          <div class="flex flex-row">
            <div class="shrink-0">
              <ImageSelector
                ref="profileSelector"
                :model-value="formData.avatar"
                @remove="handleRemoveAvatar"
              />
            </div>
            <div v-if="!formData.id && usePassword" style="display: none">
              <input type="password" tabindex="-1" />
            </div>
            <div class="flex-1 pl-4">
              <div class="-mx-2">
                <FormConsumer
                  v-if="customFields.length"
                  :key="renderCount"
                  :model-value="formData"
                  :form-fields="customFields"
                  :avoid-default-value="Boolean(formData.id)"
                  :access_scopes_disabled="holdsGlobalScopes"
                  :allow_delegate_work_disabled="!formData.allowDelegateApproval"
                  :allow_delegate_team_work_disabled="!formData.allowDelegateApprovalTeam"
                  :restrict_data_access_to_own_company_disabled="!formData.companyId"
                  :verified_disabled="formData.id"
                  :user-type="type"
                  :manager-user-id="formData.id ? formData.id : 0"
                  :with-submit="false"
                  @name-blur="generateProfilePic"
                  @mfa_enrolled_reset="resetTwoFactor"
                  @change="handleChange"
                />
              </div>
            </div>
          </div>
        </MCol>
      </MRow>
      <FlotoConfirmModal
        :open="showModal"
        prevent-auto-close-on-confirm
        :processing="confirmProcessing"
        @cancel="showModal = false"
        @confirm="handleConfirmAction"
      >
        <template #icon>
          <MIcon name="key" class="w-full text-primary" size="2x" />
        </template>
        <template #message>
          {{
            t('confirm_reset_item', {
              item: `${tc('two_factor_authentication')}`,
            })
          }}
        </template>
      </FlotoConfirmModal>
      <MDivider class="mt-0" />
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Uniq from 'lodash/uniq'
import ImageSelector from '@components/image-selector.vue'
import FormConsumer from '@components/form-consumer.vue'
import { buildAvatar } from '@data/user'
import { autoDetectCompanyApi } from '@modules/organization/company-api'
import { userMfaReserApi } from '../users-api'
import { getRolesApi } from '@/modules/roles/roles-api'
import { emailRegEx } from '@src/validations'
import { passwordConfirmPasswordSystemFiled } from '@modules/service-catalog/utils/requester-field-data'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useUserSecurityConfigComputed } from '@/state/user-security-config/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'

defineOptions({
  name: 'UserForm',
})

const props = defineProps({
  defaultValue: { type: Object, required: true },
  type: { type: String, required: true },
  processing: { type: Boolean, default: false },
  excluded: { type: Array, default: () => [] },
})

const emit = defineEmits(['submit'])

const router = useRouter()
const { getModuleRoute } = useModules()
const { t, tc, __t } = useI18n()

// Store composables
const { tenantPrefrences } = usePreferenceComputed()
const { enabledMfa } = useUserSecurityConfigComputed()
const { user } = useAuthComputed()
const { userFields, userLoading } = useFormComputed()
const { enableMsp } = useMspConfigComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()

// Constants
const vipOptons = [
  { text: __t('yes'), value: true },
  { text: __t('no'), value: false },
]

// Template refs
const formRef = ref(null)
const profileSelector = ref(null)

// Reactive state
const internalProcessing = ref(false)
const formData = ref({ ...props.defaultValue })
const superAdminRoleId = ref(undefined)
const dashboardViewerRoleId = ref(undefined)
const reportViewerRoleId = ref(undefined)
const renderCount = ref(1)
const showModal = ref(false)
const confirmProcessing = ref(false)

// Computed
const usePassword = computed(() => tenantPrefrences.value?.showPassword)
const isMspEnable = computed(() => enableMsp.value)
const loading = computed(() => userLoading.value)
const globalProcessing = computed(() => props.processing || internalProcessing.value)

const dashboardReportViewerRole = computed(() => {
  const roles = formData.value.roles || []
  if (roles.length === 1) {
    if (
      roles.indexOf(dashboardViewerRoleId.value) >= 0 ||
      roles.indexOf(reportViewerRoleId.value) >= 0
    ) {
      return true
    }
    return false
  } else if (roles.length === 2) {
    if (
      roles.indexOf(dashboardViewerRoleId.value) >= 0 &&
      roles.indexOf(reportViewerRoleId.value) >= 0
    ) {
      return true
    }
    return false
  }
  return false
})

// Super admins, and the CXO pairing of Dashboard Viewer + Report Viewer, see everything through
// their role, so their scope field is disabled and never sent — the role set the old field locked.
const holdsGlobalScopes = computed(
  () =>
    dashboardReportViewerRole.value ||
    (formData.value.roles || []).indexOf(superAdminRoleId.value) >= 0
)

const customFields = computed(() => {
  let excluded = ['profile_pic']
  if (props.type === 'requester') {
    excluded = [
      ...excluded,
      'signature',
      'restrict_data_access_to_own_company',
      'support_level',
      'access_scopes',
      'do_not_disturb',
      'allow_delegate_work',
      'allow_delegate_team_work',
      ...(!hasProjectRequesterLicense.value ? ['roles'] : []),
    ]
  } else if (props.type === 'technician') {
    excluded = [...excluded, 'vip', !isMspEnable.value ? 'restrict_data_access_to_own_company' : '']
  }
  if (dashboardReportViewerRole.value || props.type === 'requester') {
    excluded = [...excluded, 'user_license_type']
  }
  let fields = userFields({
    exclude: [...excluded, ...props.excluded, !isMspEnable.value ? 'company' : ''].filter(Boolean),
  })

  if (usePassword.value && props.excluded.indexOf('password') === -1) {
    fields = [...fields.slice(0, 3), ...passwordConfirmPasswordSystemFiled(), ...fields.slice(3)]
  }

  if (props.type === 'requester') {
    fields = fields.map((field) => {
      if (field.inputType === 'roles') {
        field.paramName = 'requesterRoles'
      }
      return field
    })
  }

  return fields
})

onMounted(async () => {
  try {
    const { items } = await getRolesApi(null, 1000, 0, { fullobject: false })
    superAdminRoleId.value = (items || []).find((r) => r.roleType === 'super_admin')?.id
    dashboardViewerRoleId.value = (items || []).find((r) => r.name === 'Dashboard Viewer')?.id
    reportViewerRoleId.value = (items || []).find((r) => r.name === 'Report Viewer')?.id
  } catch (e) {
    console.error('Failed to load roles in user-form:', e)
  }
})

// Watchers
watch(
  () => props.defaultValue,
  (newValue) => {
    formData.value = newValue
  },
  { immediate: true }
)

watch(
  () => formData.value.roles,
  (newValue, preValue) => {
    if (newValue && newValue !== preValue) {
      if (dashboardReportViewerRole.value) {
        formData.value = { ...formData.value, licenseType: null }
      } else {
        formData.value = {
          ...formData.value,
          licenseType: props.defaultValue.licenseType,
        }
      }
    }
  },
  { immediate: true }
)

// Their disabled field keeps only the scopes their groups give (the picker shows those itself):
// any direct scope, whether saved, picked earlier or the default, is cleared.
watch([holdsGlobalScopes, () => formData.value.accessScopes], ([holds, scopes]) => {
  if (holds && scopes?.length) formData.value = { ...formData.value, accessScopes: [] }
})

watch(
  () => formData.value.companyId,
  (newValue, preValue) => {
    if (preValue && !newValue) {
      formData.value = { ...formData.value, restrictedCompanyAccess: false }
    }
  }
)

watch(
  () => formData.value.allowDelegateApproval,
  (newValue) => {
    if (newValue === false) {
      formData.value = { ...formData.value, allowWorkDelegationForSelf: false }
    }
  }
)

watch(
  () => formData.value.allowDelegateApprovalTeam,
  (newValue) => {
    if (newValue === false) {
      formData.value = { ...formData.value, allowWorkDelegationForTeam: false }
    }
  }
)

// Methods
function handleChange(change) {
  formData.value = { ...formData.value, ...change }
}

function handleOnBlur(event) {
  if (event.target.value && emailRegEx.test(event.target.value)) {
    autoDetectCompanyApi(event.target.value).then((data) => {
      formData.value = {
        ...formData.value,
        ...(data.companyId
          ? {
              companyId:
                formData.value.userType === 'requester'
                  ? data.companyId
                  : Uniq([data.companyId, ...(formData.value.companyId || [])]),
            }
          : {}),
      }
      renderCount.value++
    })
  }
}

function generateProfilePic() {
  if (!(formData.value.profilePic || {}).refFileName) {
    handleRemoveAvatar()
  }
}

function handleRemoveAvatar() {
  formData.value = {
    ...formData.value,
    profilePic: {},
    avatar: buildAvatar(
      { name: formData.value.name, email: formData.value.email },
      props.type === 'requester'
    ),
  }
}

function handleSubmit() {
  internalProcessing.value = true
  profileSelector.value.getFile().then((profilePic) => {
    const data = {
      ...formData.value,
      ...(profilePic ? { profilePic } : {}),
      avatar: buildAvatar({ profilePic }),
      cxoUser: dashboardReportViewerRole.value,
    }
    if (holdsGlobalScopes.value) delete data.accessScopes
    emit('submit', data)
    nextTick(() => {
      internalProcessing.value = false
    })
  })
}

function resetTwoFactor() {
  showModal.value = true
}

function handleConfirmAction() {
  confirmProcessing.value = true
  userMfaReserApi(formData.value.id)
    .then(() => {
      showModal.value = false
      router.push(getModuleRoute('users', '', { params: { userType: props.type } }))
    })
    .finally(() => {
      showModal.value = false
      confirmProcessing.value = false
    })
}

function submit() {
  formRef.value.submit()
}

// Expose methods for parent components
defineExpose({
  generateProfilePic,
  submit,
})
</script>

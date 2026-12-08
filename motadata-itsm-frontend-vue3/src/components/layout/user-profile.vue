<template>
  <FlotoDrawerForm :open="isDrawerOpen" @cancel="isDrawerOpen = false" @submit="handleFormSubmit">
    <template v-slot:trigger>
      <slot name="trigger" :open="handleOpenProfile">
        <MButton id="edit-profile" variant="neutral" @click="handleOpenProfile">
          {{ t('edit_profile') }}
        </MButton>
      </slot>
    </template>
    <template v-slot:header>
      {{ user?.name || user?.email }}
    </template>
    <div class="flex flex-col flex-1">
      <FlotoFixedView :gutter="0">
        <div class="h-100 flex flex-col">
          <div class="flex flex-col">
            <div class="flex items-center">
              <div>
                <FlotoUserAvatar :size="70" :avatar="user?.avatar" />
              </div>
              <div class="mx-4">
                <h3 class="mb-0 font-semibold">
                  {{ user?.name }}
                </h3>
                <small v-if="user?.email">
                  <a :href="`mailto:${user.email}`">
                    {{ user.email }}
                  </a>
                </small>
                <small v-else>
                  {{ user?.userLogOnName }}
                </small>
                <MTag
                  v-if="user?.vip"
                  size="large"
                  variant="orange"
                  :closable="false"
                  class="!ml-2"
                >
                  {{ t('vip') }}
                </MTag>
              </div>
            </div>
            <MTab v-model:activeKey="currentTab" class="!mt-2">
              <MTabPane key="profile" :tab="t('profile')" />
              <MTabPane key="preference" :tab="t('preference', 2)" />
              <MTabPane
                v-if="!user?.ldapUser && user?.loginSource !== 'sso_login'"
                key="security"
                :tab="t('change_password')"
              />
              <MTabPane
                v-if="!isPortalLogin && hasRequestModule"
                key="do_not_disturb"
                :tab="`${t('do_not_disturb')}`"
              />
              <MTabPane key="delegate_approval" :tab="`${t('delegate_approval')}`" />
            </MTab>
          </div>
          <div class="h-100 overflow-hidden">
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-wrap">
                <ProfileForm
                  v-if="currentTab === 'profile'"
                  v-model="userFormData"
                  :show-security="Boolean(user?.ldapUser && selfServiceEnabled)"
                />

                <PreferenceForm
                  v-if="currentTab === 'preference'"
                  v-model="preferenceFormData"
                  @passwordChange="handlePasswordChange"
                />
                <ChangePasswordForm v-if="currentTab === 'security'" v-model="securityFormData" />
                <DoNotDisturbForm
                  v-if="currentTab === 'do_not_disturb' && !isPortalLogin && hasRequestModule"
                  v-model="userFormData"
                />
                <DelegateApprovalForm
                  v-if="currentTab === 'delegate_approval'"
                  v-model="delegateApprovalFormData"
                  :disabled="
                    !user?.allowDelegateApproval &&
                    (!user?.superAdminRole || myAllowedModules.indexOf('admin.users') === -1)
                  "
                />
              </div>
            </FlotoScrollView>
          </div>
        </div>
      </FlotoFixedView>
    </div>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="false"
      @cancel="handleConfirmCancel"
    >
      <template v-slot:icon>
        <MIcon name="key" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{ t('unprotected_attachment_password') }}
      </template>
      <template v-slot:actions="{ cancel }">
        <MButton id="ok-btn" @click.stop="cancel">
          {{ t('ok') }}
        </MButton>
      </template>
    </FlotoConfirmModal>
    <template v-slot:actions="{ hide, submit }">
      <MButton id="update-btn" :loading="processing" @click="submit">
        {{ buttonText }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">{{ t('cancel') }}</MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@state/auth/authStore'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useModulesStore } from '@state/modulesStore'
import ProfileForm from './profile/profile-form.vue'
import PreferenceForm from './profile/preference-form.vue'
import ChangePasswordForm from './profile/change-passwrod-form.vue'
import DelegateApprovalForm from './profile/delegate-approval-form.vue'
import DoNotDisturbForm from './profile/do-not-disturb-form.vue'
import { updateUserProfileApi } from '@modules/users/users-api'
import { changePasswordApi } from '@state/auth/api'
import { updateDelegateApprovalApi } from './profile/api'
import { applyFontFamily } from '@utils/font-family-map'
import Constants from '@constants'

defineOptions({
  name: 'UserProfile',
})

const emit = defineEmits(['trigger'])
const { t } = useI18n()

// Stores
const authStore = useAuthStore()
const { availableModules } = useLicenseComputed()
const { tenantPrefrences, pageSize, defaultLayout, theme, attachmentPassword } =
  usePreferenceComputed()
const { updatePreference } = usePreferenceMethods()
let modulesStore
try {
  modulesStore = useModulesStore()
} catch (e) {
  modulesStore = { myAllowedModules: [] }
}

// Reactive state
const isDrawerOpen = ref(false)
const userFormData = ref({})
const preferenceFormData = ref({})
const securityFormData = ref({})
const delegateApprovalFormData = ref({})
const currentTab = ref('profile')
const processing = ref(false)
const showModal = ref(false)
const isPasswordChanged = ref(false)

// Computed
const user = computed(() => authStore.user)
const selfServiceEnabled = computed(
  () => tenantPrefrences.value?.selfServiceSetting?.value === true
)
const isPortalLogin = computed(() => authStore.isPortalLogin)
const buttonText = computed(() => t('update'))
const hasRequestModule = computed(() => {
  return availableModules.value.indexOf(Constants.REQUEST) >= 0
})
const myAllowedModules = computed(() => modulesStore.myAllowedModules || [])

// Methods
function fillFormData() {
  userFormData.value = CloneDeep(user.value || {})
  // Seed the real value only — a null font means "no personal override", and
  // seeding a default here would persist it on any unrelated profile save.
  userFormData.value.userFontFamily = user.value?.userFontFamily
  securityFormData.value = {}
  delegateApprovalFormData.value = {}
  preferenceFormData.value = {
    pageSize: pageSize.value?.(),
    layout: defaultLayout.value?.(Constants.REQUEST),
    theme: theme.value,
    attachmentPassword: attachmentPassword.value,
  }
}

function handleOpenProfile() {
  fillFormData()
  emit('trigger')
  setTimeout(() => {
    if (currentTab.value === 'do_not_disturb') {
      if (authStore.refreshUser) {
        authStore.refreshUser().then((data) => {
          if (userFormData.value.doNotDisturb !== data.doNotDisturb) {
            userFormData.value.doNotDisturb = data.doNotDisturb
          }
        })
      }
    }
    isDrawerOpen.value = true
  }, 250)
}

function handleFormSubmit() {
  if (currentTab.value === 'profile' || currentTab.value === 'do_not_disturb') {
    processing.value = true
    updateUserProfileApi(
      userFormData.value.userType,
      userFormData.value,
      t('updated_successfully', { resource: t('profile') })
    )
      .then((data) => {
        if (user.value?.userLanguage !== data.userLanguage) {
          isDrawerOpen.value = false
          if (authStore.refreshUser) {
            authStore.refreshUser({ pageReload: true })
          }
        }
        // apply immediately, without a reload (a language change already reloads)
        if (data.userFontFamily && data.userFontFamily !== user.value?.userFontFamily) {
          applyFontFamily(data.userFontFamily)
        }
      })
      .finally(() => {
        processing.value = false
        authStore.refreshUser && authStore.refreshUser()
      })
  }
  if (currentTab.value === 'preference') {
    if (isPasswordChanged.value && preferenceFormData.value.attachmentPassword === '') {
      showModal.value = true
      isPasswordChanged.value = false
    } else {
      handleConfirmCancel()
    }
  }
  if (currentTab.value === 'security') {
    processing.value = true
    changePasswordApi(securityFormData.value).finally(() => (processing.value = false))
  }
  if (currentTab.value === 'delegate_approval') {
    processing.value = true
    updateDelegateApprovalApi(user.value.id, delegateApprovalFormData.value)
      .then((data) => {
        delegateApprovalFormData.value = data
      })
      .finally(() => (processing.value = false))
  }
}

function handleConfirmCancel() {
  showModal.value = false
  processing.value = true
  updatePreference({
    pageSize: preferenceFormData.value.pageSize,
    theme: preferenceFormData.value.theme,
    modulePreferences: {
      [Constants.REQUEST]: {
        defaultLayout: preferenceFormData.value.layout,
      },
    },
    attachmentPassword: preferenceFormData.value.attachmentPassword,
  })
    .then(() => {
      isDrawerOpen.value = false
      processing.value = false
    })
    .finally(() => (processing.value = false))
}

function handlePasswordChange(password) {
  isPasswordChanged.value = true
}
</script>

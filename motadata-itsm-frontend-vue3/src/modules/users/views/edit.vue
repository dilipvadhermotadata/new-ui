<template>
  <FlotoContentLoader :loading="loading" skeleton="profile-form" class="h-full">
    <FlotoFixedView>
      <div class="flex flex-col h-full">
        <!-- Fixed Header Section -->
        <div class="flex-shrink-0">
          <MRow :gutter="0" class="px-4">
            <MCol :span="16">
              <FlotoPageHeader
                use-divider
                :use-padding="false"
                :back-link="
                  getModuleRoute('users', '', {
                    params: {
                      userType: route.params.userType,
                    },
                  })
                "
                :title="`${t('edit_type', { type: tc(route.params.userType) })}`"
              >
                <template v-slot:after-title>
                  <div class="inline-flex justify-end">
                    <MButton
                      id="add-update-btn"
                      type="submit"
                      :disabled="myAllowedModules.indexOf('admin.user.update') === -1"
                      :loading="processing"
                      class="mx-1"
                      @click="submitForm"
                    >
                      {{ t('update') }}
                    </MButton>
                    <FlotoLink
                      id="cancel-btn"
                      :to="
                        getModuleRoute('users', '', {
                          params: {
                            userType: route.params.userType,
                          },
                        })
                      "
                      as-button
                      variant="default"
                      class="mx-1"
                    >
                      {{ t('cancel') }}
                    </FlotoLink>
                  </div>
                </template>
              </FlotoPageHeader>
            </MCol>
          </MRow>
        </div>

        <!-- Scrollable Content Section -->
        <div class="flex-1 min-h-0">
          <FlotoScrollView class="h-full">
            <div class="flex flex-col h-full">
              <MRow :gutter="0" class="px-4 flex-1">
                <MCol :span="16">
                  <UserForm
                    v-if="defaultUser.id"
                    ref="formRef"
                    :default-value="defaultUser"
                    :processing="processing"
                    :type="route.params.userType"
                    :excluded="excluded"
                    @submit="handleSubmit"
                  />
                </MCol>
              </MRow>
            </div>
          </FlotoScrollView>
        </div>
      </div>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useAuthComputed, useAuthMethods } from '@/state/auth/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useUserSecurityConfigComputed } from '@/state/user-security-config/helpers'
import UserForm from '../components/user-form.vue'
import { updateUserApi, getUserByIdApi } from '../users-api'
import { getChangedProperties } from '@utils/object-difference'

defineOptions({ name: 'EditUser' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { user } = useAuthComputed()
const { refreshUser } = useAuthMethods()
const { myAllowedModules } = usePreferenceComputed()
const { fetchPreferences } = usePreferenceMethods()
const { userLicenseType } = useLicenseComputed()
const { enabledMfa } = useUserSecurityConfigComputed()

const formRef = ref(null)
const defaultUser = ref({})
const loading = ref(true)
const processing = ref(false)

const excluded = computed(() => {
  const e = ['verified', 'password', 'confrimPassword']
  if (!(user.value.isSuperAdmin && enabledMfa.value)) {
    e.push('mfa_enrolled')
  }
  return e
})

// created() equivalent — permission check + data fetch
if (myAllowedModules.value.indexOf('admin.user.view') === -1) {
  router.replace({ name: '404' })
} else {
  getUserByIdApi(route.params.userType, route.params.id).then(
    (data) => {
      defaultUser.value = {
        ...data,
        licenseType:
          userLicenseType.value === 'named'
            ? 'named_user'
            : userLicenseType.value === 'concurrent'
              ? 'concurrent_user'
              : data.licenseType || 'concurrent_user',
      }
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
}

function submitForm() {
  formRef.value.submit()
}

function checkIfUserNeedRefresh() {
  if (
    user.value.userType === route.params.userType &&
    user.value.id === parseInt(route.params.id)
  ) {
    refreshUser({ pageReload: true })
    fetchPreferences()
  }
}

function handleSubmit(userData) {
  processing.value = true

  const updatedUserData = getChangedProperties(defaultUser.value, userData)
  return updateUserApi(route.params.userType, {
    ...updatedUserData,
    id: userData.id,
    userType: userData.userType,
    ...(userData.signature ? { signature: userData.signature } : {}),
  })
    .then(() => {
      checkIfUserNeedRefresh()
      router.push(
        getModuleRoute('users', '', {
          params: { userType: route.params.userType },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>

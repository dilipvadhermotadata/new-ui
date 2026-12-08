<template>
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
              :title="`${t('add_type', { type: tc(route.params.userType) })}`"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="add-update-btn"
                    type="submit"
                    :loading="processing"
                    @click="submitForm"
                  >
                    {{ t('add') }}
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
                  ref="formRef"
                  :default-value="defaultUser"
                  :processing="processing"
                  :type="route.params.userType"
                  :excluded="['mfa_enrolled']"
                  @submit="handleSubmit"
                />
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import UserForm from '../components/user-form.vue'
import { createUserApi } from '../users-api'

defineOptions({ name: 'CreateUser' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { organization, defaultTimeZone } = useOrganizationComputed()
const { myAllowedModules } = usePreferenceComputed()
const { userLicenseType } = useLicenseComputed()

const formRef = ref(null)
const processing = ref(false)

// Permission check (replaces created())
if (myAllowedModules.value.indexOf('admin.user.create') === -1) {
  router.replace({ name: '404' })
}

const defaultUser = computed(() => {
  return {
    allowToLogin: true,
    timezone: defaultTimeZone.value,
    userType: route.params.userType,
    allowDelegateApproval: true,
    dateTimeFormat: organization.value.dateTimeFormat,
    dateFormat: organization.value.dateFormat,
    timeFormat: organization.value.timeFormat,
    vip: false,
    verified: false,
    doNotDisturb: false,
    allowDelegateApprovalTeam: false,
    allowWorkDelegationForSelf: false,
    allowWorkDelegationForTeam: false,
    licenseType: userLicenseType.value === 'named' ? 'named_user' : 'concurrent_user',
  }
})

function submitForm() {
  formRef.value.submit()
}

function handleSubmit(user) {
  processing.value = true
  return createUserApi(route.params.userType, user)
    .then(() => {
      router.push(
        getModuleRoute('users', '', {
          params: { userType: route.params.userType },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>

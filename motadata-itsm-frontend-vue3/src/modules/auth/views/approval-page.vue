<template>
  <FlotoScrollView class="d-flex justify-content-center align-items-center h-full">
    <MRow align="center" :gutter="0" justify="center" class="h-full w-full">
      <MCol :span="18" auto-size class="my-4 h-full">
        <div class="justify-items-center">
          <div class="max-w-36">
            <FlotoLink :to="homeRoute">
              <img loading="lazy" :src="companyLogo" height="50" class="my-2" />
            </FlotoLink>
          </div>
        </div>

        <!-- Error Message Card -->
        <MCard v-if="errorMessage && (linkExpired || !approvalSend)">
          <h4 class="!text-secondary-red !text-center">
            {{ errorMessage }}
          </h4>
        </MCard>

        <!-- Success Message Card -->
        <MCard v-else-if="message">
          <template #header>
            <h2 class="!text-primary !font-medium !m-0">{{ tc('approval') }}</h2>
          </template>
          <h4 class="!text-secondary-green">{{ message }}</h4>
        </MCard>

        <!-- Approval Form Card -->
        <MCard
          v-if="route.query.approverId && !linkExpired && !message"
          class="rounded-lg card-shadow"
          :bordered="false"
        >
          <MRow :gutter="0" class="min-w-0">
            <MCol class="px-4 min-w-0">
              <div>
                <span class="text-primary font-semibold" style="font-size: 1.25rem">
                  {{ approvalData.name }}
                </span>
              </div>
              <div class="flex">
                <small class="text-neutral">
                  {{ `${t('by')} : ` }}
                </small>
                <small class="text-primary">
                  {{ `${approvalData.requesterName}` }}
                </small>
              </div>
              <MDivider />
              <div>
                <span>{{ `${tc('subject')} : ` }}</span>
                <span>
                  {{ `${approvalData.subject}` }}
                </span>
              </div>
              <div v-if="approvalData.description">
                <span>{{ `${tc('description')} : ` }}</span>
                <FlotoReadMore v-if="approvalData.description">
                  <FlotoRichEditor
                    :model-value="approvalData.description"
                    disabled
                    class="flex-1 border-none mb-1"
                  />
                </FlotoReadMore>
              </div>

              <!-- Approval Form -->
              <FlotoForm ref="formRef" layout="vertical" class="my-2" @submit="onSubmit">
                <FlotoFormItem
                  v-model="formData.notes"
                  :label="tc('note')"
                  :rules="{
                    required: isNoteRequired,
                  }"
                >
                  <FlotoRichEditor
                    v-model="formData.notes"
                    :max-height="150"
                    :affix-toolbar="false"
                    :placeholder="tc('description')"
                  />
                </FlotoFormItem>
                <FlotoAttachment
                  id="note-attachments-input"
                  v-model="formData.noteAttachments"
                  as-link
                />
                <template #submit>
                  <div class="text-right">
                    <MButton
                      id="update-save-btn"
                      type="submit"
                      :loading="processing"
                      :variant="buttonVariant"
                      class="mx-1"
                      :style="
                        approvalData.status === 'referred_back' ? warningButtonStyle : undefined
                      "
                    >
                      <span v-if="approvalData.status === 'approved'">
                        {{ t('approve') }}
                      </span>
                      <span v-else-if="approvalData.status === 'referred_back'">
                        {{ t('refer_back') }}
                      </span>
                      <span v-else>
                        {{ t('reject') }}
                      </span>
                    </MButton>
                  </div>
                </template>
              </FlotoForm>
            </MCol>
          </MRow>
        </MCard>
      </MCol>
    </MRow>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useBrandingComputed } from '@/state/branding/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@utils/color'
import api from '@api'

defineOptions({
  name: 'ApprovalPage',
})

// Composables
const route = useRoute()
const { motadataCompanyLogo } = useBrandingComputed()
const { fetchTenantPreferences } = usePreferenceMethods()
const { theme } = usePreferenceComputed()
const { t, tc } = useI18n()

// Reactive data
const linkExpired = ref(false)
const approvalSend = ref(false)
const inProgress = ref(false)
const processing = ref(false)
const errorMessage = ref(null)
const message = ref(null)
const approvalData = ref({})
const formData = ref({})
const formRef = ref(null)

const companyLogo = computed(() => {
  return motadataCompanyLogo.value || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

const isNoteRequired = computed(() => {
  return approvalData.value.status === 'referred_back' || route.query.noteRequired === 'true'
})

const buttonVariant = computed(() => {
  if (approvalData.value.status === 'approved') {
    return 'success'
  }
  if (approvalData.value.status === 'referred_back') {
    return 'default'
  }
  return 'error'
})

const warningButtonStyle = computed(() => getTagStyleFromColor(colors.warning, theme.value))

// Methods
const updateApproval = (formDataToSubmit) => {
  const uarToken = route.query.uarToken
  if (uarToken) {
    return api
      .patch('/public/approver/emaillink', formDataToSubmit, {
        params: {
          uarToken: uarToken,
        },
        notify: false,
      })
      .then((data) => {
        message.value = t('status_changed_successfully', {
          status: t(`${data.status}`),
          resource: `${t('approval_request')}`,
        })
        approvalSend.value = true
      })
      .catch((e) => {
        linkExpired.value = true
        errorMessage.value = e.response?.data?.userMessage || e.message
      })
      .finally(() => {
        inProgress.value = false
      })
  }
}

const getApproval = () => {
  const uarToken = route.query.uarToken
  if (uarToken) {
    return api
      .get('/public/myapproval', {
        params: {
          uarToken: uarToken,
        },
        notify: false,
      })
      .then((data) => {
        approvalData.value = data
      })
      .catch((e) => {
        linkExpired.value = true
        errorMessage.value = e.response?.data?.userMessage || e.message
      })
  }
}

const onSubmit = () => {
  processing.value = true
  updateApproval(formData.value).then(() => {
    processing.value = false
  })
}

// Lifecycle
onMounted(() => {
  fetchTenantPreferences()
  inProgress.value = true
  linkExpired.value = false
  const approverId = route.query.approverId
  if (approverId) {
    getApproval()
  } else {
    updateApproval()
  }
})
</script>

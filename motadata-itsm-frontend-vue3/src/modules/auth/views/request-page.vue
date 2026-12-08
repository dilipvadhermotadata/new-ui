<template>
  <FlotoScrollView>
    <MRow align="center" :gutter="0" justify="center" class="h-100">
      <MCol :size="8" class="my-4">
        <div class="text-center my-2">
          <FlotoLink :to="homeRoute">
            <img loading="lazy" :src="companyLogo" height="50" class="ml-4" />
          </FlotoLink>
        </div>
        <MCard v-if="reopenDataErrorMessage && reopenDataErrorMessage !== null">
          <h4 class="text-secondary-red text-center">
            {{ reopenDataErrorMessage }}
          </h4>
        </MCard>
        <MCard v-else-if="requestUpdateMessage">
          <template #header>
            <h2 class="text-primary m-0">{{ tc('request') }}</h2>
          </template>
          <h4 class="text-secondary-green">{{ requestUpdateMessage }}</h4>
        </MCard>
        <MCard
          v-else-if="
            commentRequired === 'true' &&
            !linkExpired &&
            !requestUpdateMessage &&
            !reopenDataErrorMessage
          "
          class="rounded-lg card-shadow"
          :bordered="false"
        >
          <MRow :gutter="0">
            <MCol class="px-4">
              <FlotoPageHeader :title="`${requestData.name} : ${requestData.subject}`" use-divider>
                <div class="flex">
                  <small class="text-neutral">
                    {{ `${t('by')} : ` }}
                  </small>
                  <small class="text-primary">
                    {{ `${requestData.requesterName}` }}
                  </small>
                </div>
              </FlotoPageHeader>
              <div v-if="requestData.description">
                <span>{{ `${tc('description')} : ` }}</span>
                <span>
                  {{ `${requestData.description}` }}
                </span>
              </div>
              <FlotoForm ref="formRef" layout="vertical" class="my-2" @submit="onSubmit">
                <FlotoFormItem
                  :model-value="formData.notes"
                  :label="$tc('note')"
                  :rules="{
                    required: true,
                  }"
                >
                  <FlotoRichEditor
                    v-model="formData.notes"
                    :max-height="150"
                    :affix-toolbar="false"
                    :placeholder="$tc('description')"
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
                      variant="primary"
                      class="mx-1"
                    >
                      {{ t('reopen') }}
                    </MButton>
                  </div>
                </template>
              </FlotoForm>
            </MCol>
          </MRow>
        </MCard>
        <MCard v-else-if="errorMessage && (linkExpired || !requestUpdated)">
          <h4 class="text-secondary-red text-center">
            {{ errorMessage }}
          </h4>
        </MCard>
      </MCol>
    </MRow>
  </FlotoScrollView>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import api from '@api'
import Constants from '@constants'
import { useBrandingStore } from '@state/branding'
import { getStatusesApi } from '@state/status/api'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

// Composables
const route = useRoute()
const { t: $t, tc: $tc } = useI18n()

// Stores
const brandingStore = useBrandingStore()

// Refs
const formRef = ref(null)

// Reactive data
const commentRequired = ref(route.query.commentRequired || 'false')
const linkExpired = ref(false)
const inProgress = ref(false)
const processing = ref(false)
const errorMessage = ref(null)
const requestUpdateMessage = ref(null)
const requestData = ref({})
const formData = ref({
  notes: '',
  noteAttachments: [],
})
const statusOptions = ref([])
const reopenDataErrorMessage = ref(null)
const requestUpdated = ref(false)
const requestAction = computed(() => (route.query.commentRequired ? 'reopen' : 'close'))

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

// Methods
const updateRequest = (formDataToSubmit) => {
  const uarToken = route.query.uarToken
  if (uarToken) {
    return api
      .patch('/public/request/emaillink', formDataToSubmit, {
        params: {
          uarToken: uarToken,
        },
        notify: false,
      })
      .then((data) => {
        requestUpdated.value = true
        const status = getCurrentRequestStatus(data.statusId)
        const currentRequestStatus = getCurrentRequestStatus(requestData.value.statusId)
        if (
          requestAction.value === 'reopen' &&
          ['Resolved', 'Closed'].indexOf(currentRequestStatus) === -1
        ) {
          requestUpdateMessage.value = $tc('request_status_already_open')
        } else {
          if (
            requestData.value.statusId === data.statusId &&
            currentRequestStatus === 'Open' &&
            status === 'Open'
          ) {
            requestUpdateMessage.value = $tc('request_status_already_open')
          } else if (
            requestData.value.statusId === data.statusId &&
            currentRequestStatus === 'Closed' &&
            status === 'Closed'
          ) {
            requestUpdateMessage.value = $tc('request_status_already_close')
          } else {
            requestUpdateMessage.value = $t('request_status_updated_successfully', {
              status: status === 'Open' ? $t('reopened') : $t(status),
            })
          }
        }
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

const getRequest = () => {
  const uarToken = route.query.uarToken
  if (uarToken) {
    return api
      .get('/public/request/mailaction/data', {
        params: {
          uarToken: uarToken,
        },
        notify: false,
      })
      .then((data) => {
        requestData.value = data
      })
      .catch((e) => {
        reopenDataErrorMessage.value = e.response?.data?.userMessage || e.message
      })
  }
}

const onSubmit = () => {
  processing.value = true
  updateRequest(formData.value).then(() => {
    processing.value = false
  })
}

const getCurrentRequestStatus = (statusId) => {
  const currentStatus = (statusOptions.value || []).find((s) => s.id === statusId)
  return (currentStatus || {}).systemName
}

const getStatuses = () => {
  getStatusesApi(Constants.REQUEST).then((data) => {
    statusOptions.value = data
  })
}

// Lifecycle
onMounted(() => {
  getStatuses()
  inProgress.value = true
  linkExpired.value = false

  if (commentRequired.value === 'true') {
    getRequest()
  } else if (commentRequired.value === 'false') {
    getRequest().then(() => updateRequest({}))
  }
})
</script>

<style scoped>
.card-shadow {
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}
</style>

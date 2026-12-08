<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ description: true }"
  >
    <DetailV2
      v-if="userSurvey.id"
      :resource="userSurvey"
      :module-name="moduleName"
      :disabled="isDisabled"
      :tabs-disabled="disabled"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      :watcher="emailNotificationDefaultData"
      v-bind="$attrs"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="handleFieldUpdate"
      @edit="handleEditSurvey"
      @refresh="refreshUserSurvey"
    >
      <template #before-title>
        <FlotoBackButton
          :to="backLink || getModuleRoute('user-survey', '')"
          class="text-neutral-light mr-2 mt-1"
        />
      </template>
      <template #actions>
        <slot name="actions">
          <slot name="action-before" />
          <MButton v-if="isExpired" @click="handleCloseSurvey">
            {{ t('close_module', { module: tc(moduleName) }) }}
          </MButton>
          <!-- One flex item: the menu's closed drawers each render a <form>, which would
               otherwise take a header gap apiece and leave blank space on the right. -->
          <div class="flex items-center">
            <ActionMenu
              :user-survey="userSurvey"
              :module-name="moduleName"
              :disabled="disabled"
              :update-api="update"
              @archive="handleArchiveUserSurvey"
              @update="update"
              @refresh="refreshUserSurvey"
            />
          </div>
          <slot name="action-after" />
        </slot>
      </template>
      <!-- A host's default slot replaces the tab region, as on the legacy page. -->
      <template v-if="$slots.default" #tabs="tabsSlot">
        <slot :user-survey="userSurvey" v-bind="tabsSlot" />
      </template>
    </DetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <ConfirmCloseModal
      v-if="showConfirmCloseModal"
      :module-name="moduleName"
      @confirm="handleConfirmClose"
      @hide="showConfirmCloseModal = false"
    >
      <template #message>
        {{
          t('confirm_close', {
            resource: tc(moduleName),
            resources: tc(moduleName, 2),
          })
        }}
      </template>
    </ConfirmCloseModal>
    <FlotoDrawerForm
      v-if="!isDisabled"
      :open="isEditingSurvey"
      @cancel="isEditingSurvey = false"
      @submit="handleUpdateSurvey"
    >
      <template #header>{{ t('edit_module', { module: userSurvey.name }) }}</template>
      <UserSurveyForm
        :form-data="editFormData"
        :allowed-fields="[
          'displayName',
          'description',
          'surveyStartDate',
          'validityDays',
          'audienceCount',
        ]"
      />
      <template #actions="{ submit, hide }">
        <MButton :loading="updatingSurvey" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoContentLoader>
</template>

<script setup>
import { defineAsyncComponent, ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import Pick from 'lodash/pick'
import { errorToast } from '@motadata/ui'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import { getApi, updateApi, deleteApi } from '../user-survey-api'
const ConversationContainerV2 = defineAsyncComponent(
  () => import('@/components/conversation/v2/conversation-container-v2.vue')
)
import * as STATUS from '@/modules/user-survey/helpers/utils'
import ActionMenu from './action-menu.vue'
import DetailV2 from './detail/detail-v2.vue'
const UserSurveyFormTab = defineAsyncComponent(() => import('./user-survey-form-tab.vue'))
import ConfirmCloseModal from './confirm-close-modal.vue'
import UserSurveyForm from './user-survey-form.vue'
const UserSurveyResponseTab = defineAsyncComponent(() => import('./user-survey-response-tab.vue'))

defineOptions({ name: 'UserSurveyDetail', inheritAttrs: false })

const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
})

const emit = defineEmits(['delete'])

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()
const { technicianOptions } = useTechnicianComputed()
const { tenantPrefrences } = usePreferenceComputed()

const showConfirmCloseModal = ref(false)
const userSurvey = ref({})
const activeTabKey = ref('survey_form_tab')
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
const isEditingSurvey = ref(false)
const updatingSurvey = ref(false)
const editFormData = ref({})

const isDisabled = computed(() => {
  return (
    props.disabled ||
    userSurvey.value.surveyStatus === STATUS.CANCELLED ||
    userSurvey.value.surveyStatus === STATUS.CLOSED
  )
})

const isExpired = computed(() => {
  return userSurvey.value.surveyStatus && userSurvey.value.surveyStatus === STATUS.EXPIRED
})

const isDesign = computed(() => {
  return userSurvey.value.surveyStatus && userSurvey.value.surveyStatus === STATUS.DESIGN
})

const isReadyToLaunch = computed(() => {
  return userSurvey.value.surveyStatus && userSurvey.value.surveyStatus === STATUS.READYTOLAUNCH
})

const tabComponent = computed(() => {
  return (allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}).componentProps || {}
})

const assigneeEmail = computed(() => {
  if (userSurvey.value.owner) {
    return (technicianOptions.value.find((item) => item.id === userSurvey.value.owner) || {}).email
  }
  return undefined
})

const emailNotificationDefaultData = computed(() => {
  return {
    emails: [assigneeEmail.value].filter(Boolean),
  }
})

function setTabs() {
  let tabs = [
    {
      id: 'survey_form_tab',
      name: `${tc('survey')} ${tc('form')}`,
      component: UserSurveyFormTab,
      componentProps: {
        disabled: !isDesign.value,
      },
    },
    ...(!isDesign.value && !isReadyToLaunch.value
      ? [
          {
            id: 'survey_response_tab',
            name: `${tc('survey')} ${tc('response')}`,
            component: UserSurveyResponseTab,
            componentProps: {
              allowComments: userSurvey.value.allowComments,
            },
          },
        ]
      : []),
    {
      id: 'work',
      name: tc('collaboration', 2),
      component: ConversationContainerV2,
      componentProps: {
        alwaysEditable: true,
        // Read as the types a user may create: collaborate and note, plus a conclusion once expired.
        excludedTypesForCreate: ['collaborate', 'note', ...(isExpired.value ? ['conclusion'] : [])],
        // A survey has no requester to split the thread by.
        audienceFilter: false,
        emptyTitle: t('no_conversations_yet'),
        emptySubtitle: t('no_conversations_yet_subtitle'),
      },
    },
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
  ]
  allowedTabs.value = Object.freeze(tabs)
}

function getUserSurvey() {
  loading.value = true
  userSurvey.value = {}
  return getApi(props.resourceId)
    .then((data) => {
      loading.value = false
      userSurvey.value = data
      return data
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(getModuleRoute('user-survey', ''))
    })
}

function refreshUserSurvey(reRenderTabs = undefined) {
  return getApi(props.resourceId).then((data) => {
    userSurvey.value = data
    if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
      tabsRerenderCount.value = tabsRerenderCount.value + 1
    }
    if (
      reRenderTabs &&
      reRenderTabs.indexOf('activity') >= 0 &&
      allowedTabs.value.find((tab) => tab.id === 'activity') &&
      activeTabKey.value !== 'activity'
    ) {
      activeTabKey.value = 'activity'
    }
    return data
  })
}

function update(change, forceUpdate = false) {
  if (Object.keys(change).length) {
    if (forceUpdate !== true && 'surveyStatus' in change && change.surveyStatus === STATUS.CLOSED) {
      showConfirmCloseModal.value = true
      return Promise.resolve()
    }
    return updateApi({
      id: userSurvey.value.id,
      ...change,
    }).then((data) => {
      userSurvey.value = { ...userSurvey.value, ...data }
      if (props.onChange) {
        props.onChange(data)
      }
      return data
    })
  }
  return refreshUserSurvey()
}

// Sidebar fields share one write path, carrying the id as the legacy rows did.
function handleFieldUpdate(change) {
  return update({ id: userSurvey.value.id, ...change })
}

function handleArchiveUserSurvey() {
  deleteApi(userSurvey.value.id).then(() => emit('delete'))
}

function handleCloseSurvey() {
  update({
    id: userSurvey.value.id,
    surveyStatus: STATUS.CLOSED,
  })
}

// The modal is mounted while the flag is set, so it has to clear here too.
function handleConfirmClose(change) {
  showConfirmCloseModal.value = false
  return update(change, true)
}

function handleEditSurvey() {
  editFormData.value = Pick(
    userSurvey.value,
    'id',
    'surveyStatus',
    'displayName',
    'description',
    'surveyStartDate',
    'validityDays',
    'audienceCount',
    'totalAudience',
    'requesterGroup',
    'externalEmails',
    'excludeTechnicians'
  )
  isEditingSurvey.value = true
}

function handleUpdateSurvey() {
  const minSize = tenantPrefrences.value.minAudienceSize.value
  if (editFormData.value.totalAudience < minSize) {
    errorToast(t('validate_audience_count', { count: editFormData.value.totalAudience, minSize }))
    return
  }
  updatingSurvey.value = true
  update(editFormData.value)
    .then(() => {
      isEditingSurvey.value = false
    })
    .finally(() => (updatingSurvey.value = false))
}

watch(
  () => props.resourceId,
  () => {
    getUserSurvey()
  },
  { immediate: true }
)

watch(
  () => userSurvey.value.surveyStatus,
  () => {
    setTabs()
  },
  { immediate: true }
)
</script>

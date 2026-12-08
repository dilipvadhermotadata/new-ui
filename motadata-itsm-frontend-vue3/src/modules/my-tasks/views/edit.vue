<template>
  <!-- <FormRulesProvider :module-name="constants.TASK"> -->
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div v-if="defaultTask" class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="8">
            <FlotoPageHeader use-divider :back-link="backLinkUrl" :title="t('edit_task')">
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton :loading="processing" type="submit" class="mx-1" @click="submitForm">
                    {{ tc('update') }}
                  </MButton>
                  <FlotoLink :to="backLinkUrl" as-button variant="default" class="mx-1">
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <MRow :gutter="0" class="px-4">
            <MCol :size="8">
              <TaskForm
                v-if="defaultTask"
                ref="formRef"
                with-submit
                avoid-default-value
                :model-value="defaultTask"
                :use-end-time="useEndTime"
                :use-task-duration="useTaskDuration"
                :use-task-completion="useTaskCompletion"
                :use-estimated-time="useEstimatedTime"
                :use-start-time="useStartTime"
                :use-status="useStatus"
                :apply-form-rules="applyFormRules"
                @submit="handleFormSubmitted"
              />
            </MCol>
          </MRow>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
  <!-- </FormRulesProvider> -->
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthComputed } from '@state/auth/helpers'
import { useModules } from '@/composables/useModules'
// import FormRulesProvider from "@components/providers/form-rules-provider/form-rules-provider.vue";
import TaskForm from '@components/task/task-form.vue'
import { getTaskApi, updateTaskApi } from '@/components/task/api'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TaskEdit' })

const { isPortalLogin } = useAuthComputed()

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const { t, tc } = useI18n()

const constants = {
  TASK: Constants.TASK,
  SERVICE_CATALOG: Constants.SERVICE_CATALOG,
  PROJECT: Constants.PROJECT,
  REQUEST_TEMPLATE: Constants.REQUEST_TEMPLATE,
  PROBLEM_TEMPLATE: Constants.PROBLEM_TEMPLATE,
  CHANGE_TEMPLATE: Constants.CHANGE_TEMPLATE,
  RELEASE_TEMPLATE: Constants.RELEASE_TEMPLATE,
}

const processing = ref(false)
const defaultTask = ref(null)
const formRef = ref(null)
const loading = ref(true)

const historyState = window.history.state || {}

const backLinkUrl = computed(() => {
  const backLink = route.query.backLink || historyState.backLink
  if (backLink) {
    return JSON.parse(backLink)
  }
  return isPortalLogin.value
    ? getModuleRoute('support-portal', 'my-tasks')
    : getModuleRoute('my-tasks')
})

const moduleNameFromQuery = computed(
  () => route.query.moduleName || route.query.refModel || historyState.refModel
)

const templateModules = [
  constants.SERVICE_CATALOG,
  constants.REQUEST_TEMPLATE,
  constants.PROBLEM_TEMPLATE,
  constants.CHANGE_TEMPLATE,
  constants.RELEASE_TEMPLATE,
]

const endTimeModules = [
  constants.SERVICE_CATALOG,
  constants.PROJECT,
  constants.REQUEST_TEMPLATE,
  constants.PROBLEM_TEMPLATE,
  constants.CHANGE_TEMPLATE,
  constants.RELEASE_TEMPLATE,
]
const useEndTime = computed(() =>
  endTimeModules.indexOf(moduleNameFromQuery.value) >= 0 ? false : true
)
const useTaskDuration = computed(() => moduleNameFromQuery.value === constants.PROJECT)
const useTaskCompletion = computed(() => moduleNameFromQuery.value === constants.PROJECT)
const useEstimatedTime = computed(() => templateModules.indexOf(moduleNameFromQuery.value) >= 0)
const useStartTime = computed(() =>
  templateModules.indexOf(moduleNameFromQuery.value) >= 0 ? false : true
)
const useStatus = computed(() =>
  templateModules.indexOf(moduleNameFromQuery.value) >= 0 ? false : true
)
const applyFormRules = computed(() => (route.query.ignoreFormRules === 'true' ? false : true))

const submitForm = () => {
  if (formRef.value) formRef.value.submit()
}

const handleFormSubmitted = (task) => {
  processing.value = true
  return updateTaskApi(undefined, undefined, task)
    .then(() => {
      router.push(backLinkUrl.value)
    })
    .finally(() => (processing.value = false))
}

onMounted(() => {
  getTaskApi(undefined, undefined, route.params.id)
    .then((data) => {
      defaultTask.value = data
      loading.value = false
    })
    .catch(() => router.replace({ name: '404' }))
})
</script>

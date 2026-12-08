<template>
  <FlotoContentLoader :loading="loading">
    <FlotoFixedView>
      <FlotoPageHeader
        :title="`${t('edit_planning')} - ${resource.name}: ${resource.displayName}`"
        use-divider
      >
        <template #back-button>
          <FlotoBackButton :to="backRoute" class="text-neutral-light mr-2" />
        </template>
        <div class="flex justify-between">
          <div class="text-neutral flex items-center">
            <FlotoUserDrawer :user-id="resource.createdBy" show-avatar :disabled="isPortalLogin" />
            <FlotoDotSeparator class="mx-1" />
            <MIcon name="clock" size="lg" class="text-primary mx-1" />
            {{ datetime(resource.createdAt) }}
            ({{ timeago(resource.createdAt) }})
          </div>
        </div>
        <slot name="additional-header-content" />
        <template #after-title>
          <MCol auto-size class="flex justify-end">
            <FlotoLink
              v-if="!isPortalLogin"
              class="mx-2"
              variant="default"
              as-button
              :to="importRoute"
            >
              {{ t('import_planning') }}
            </FlotoLink>
            <ExportDrawer
              v-if="showExportDrawer"
              :module-name="constants.TASK"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="handleExportSubmit"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mr-2"
                      @click="open"
                    >
                      <MIcon name="file-export" size="md" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportDrawer>
          </MCol>
          <slot name="actions" />
        </template>
      </FlotoPageHeader>
      <MRow class="items-center px-2" :gutter="0">
        <MCol :size="6">
          <div class="flex flex-1">
            <FlotoForm ref="formRef" class="flex flex-1" @submit="handleSubmit">
              <MCol v-if="availableFields.indexOf('startDate') >= 0" :size="6" class="pr-2">
                <FlotoFormItem
                  id="start-date-picker"
                  v-model="formData.startDate"
                  :label="`${t('project_start_date')}`"
                  rules="required|nonzero"
                >
                  <FlotoDatePicker
                    v-model="formData.startDate"
                    :disabled="customFormFields.indexOf('startDate') === -1"
                    :allow-clear="false"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol v-if="availableFields.indexOf('endDate') >= 0" :size="6" class="px-2">
                <FlotoFormItem
                  id="end-date-picker"
                  v-model="formData.endDate"
                  rules="required|nonzero"
                  :label="`${t('project_end_date')}`"
                >
                  <FlotoDatePicker
                    v-model="formData.endDate"
                    :disabled="customFormFields.indexOf('endDate') === -1"
                    :allow-clear="false"
                    :min-date="formData.startDate"
                  />
                </FlotoFormItem>
              </MCol>
              <template #submit>
                <span />
              </template>
            </FlotoForm>

            <MButton
              v-if="['startDate', 'endDate'].some((f) => customFormFields.indexOf(f) >= 0)"
              id="update-btn"
              class="!mt-8"
              :loading="processing"
              @click="submitForm"
            >
              {{ t('update') }}
            </MButton>
          </div>
        </MCol>
      </MRow>
      <MDivider v-if="['startDate', 'endDate'].some((f) => availableFields.indexOf(f) >= 0)" />
      <FlotoScrollView>
        <MCol :size="12" class="px-4">
          <ProjectTaskContainer
            v-if="resource.id"
            :key="resource.updatedAt"
            :resource-id="resource.id"
            :resource="resource"
            :qualification="qualification"
            @task-exist="showExportDrawer = $event"
          >
            <template #toolbar-start>
              <PlanningTaskSearch @change="qualification = $event" />
            </template>
          </ProjectTaskContainer>
        </MCol>
      </FlotoScrollView>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ProjectTaskContainer from '../components/project-task/project-task-container.vue'
import PlanningTaskSearch from '../components/planning/planning-task-search.vue'
import {
  PLANNING_EXPORT_COLUMNS,
  exportPlanningTasks,
} from '../components/planning/planning-export'
import { useKeptPlanningSearch } from '../components/planning/task-filter-qualification'
import { getApi, updateApi } from '../project-api'
import Constants from '@/constants'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'

defineOptions({ name: 'EditProjectPlanning' })

const route = useRoute()
const { t } = useI18n()
const { isPortalLogin, user } = useAuthComputed()
const { attachmentPassword } = usePreferenceComputed()
const { projectFields, getPortalFields } = useFormComputed()
const { getPortalEditableFields, fetchForm } = useFormMethods()
const modulesStore = useModulesStore()
const constants = Constants

const defaultSelectedColumns = PLANNING_EXPORT_COLUMNS

const loading = ref(true)
const resource = ref({})
const processing = ref(false)
const formData = ref({})
const showExportDrawer = ref(false)
const formRef = ref(null)
// Starts from the search kept for this project, so the task list fetches once, already filtered.
// Kept through Update too: the re-keyed container remounts the bar with this same search.
const qualification = ref(useKeptPlanningSearch().qualification)

const customFormFields = computed(() => {
  // all editable fields with edit access
  let fields = projectFields({ exclude: [] })

  if (isPortalLogin.value) {
    fields = getFieldByRequesterAccess(
      getPortalEditableFields(constants.PROJECT, { exclude: [] }),
      user.value
    )
  }
  return fields.map((f) => f.paramName || f.id)
})

const availableFields = computed(() => {
  // all visible fields with view access
  if (isPortalLogin.value) {
    return getFieldByRequesterAccess(getPortalFields(constants.PROJECT), user.value).map(
      (f) => f.paramName || f.id
    )
  }
  return projectFields({ exclude: [] }).map((f) => f.paramName || f.id)
})

const backRoute = computed(() => {
  return modulesStore.getModuleRoute(
    isPortalLogin.value ? 'support-portal' : 'project',
    isPortalLogin.value ? 'view-project' : 'view',
    { params: { id: resource.value.id } }
  )
})

const importRoute = computed(() => {
  return modulesStore.getModuleRoute('import-csv-batch', '', {
    params: { moduleName: constants.TASK },
    query: {
      importFileType: 'csv',
      id: resource.value.id,
    },
  })
})

const submitForm = () => {
  if (processing.value) {
    return
  }
  formRef.value.submit()
}

const handleSubmit = () => {
  processing.value = true
  return updateApi({
    id: resource.value.id,
    ...formData.value,
  })
    .then((data) => {
      resource.value = { ...resource.value, ...data }
    })
    .finally(() => {
      processing.value = false
    })
}

const getProject = () => {
  const id = route.params.id
  if (id) {
    Promise.all([getApi(id), fetchForm(constants.PROJECT)])
      .then(([data]) => {
        resource.value = data
        formData.value = {
          startDate: data.startDate,
          endDate: data.endDate,
        }
      })
      .catch(() => {})
      .finally(() => {
        loading.value = false
      })
  }
}

const handleExportSubmit = (data) =>
  exportPlanningTasks(data, {
    projectId: resource.value.id,
    isPortal: isPortalLogin.value,
    attachmentPassword: attachmentPassword.value,
  })

onMounted(() => {
  getProject()
})
</script>

<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      :fetch-fn="getTemplates"
      :update-fn="updateTemplate"
      :delete-fn="deleteTemplate"
      :columns="tableColumns"
    >
      <template #add-controls>
        <MRow :gutter="0" class="!mr-4">
          <MCol :size="12" class="m-align-button mb-2">
            <FlotoLink
              as-button
              :to="
                getModuleRoute('templates', 'create', {
                  query: { type: currentModule },
                })
              "
            >
              {{ t('create_template') }}
            </FlotoLink>
          </MCol>
        </MRow>
        <FlotoModuleTabs
          :available-modules="availableModules"
          :model-value="currentModule"
          @change="handleModuleChange"
          use-padding
        />
      </template>
      <template #name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('templates', 'edit', {
                params: { id: item.id },
                query: { type: currentModule },
              })
            "
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #department="{ item }">
        <td>
          <FlotoDepartmentPicker
            text-only
            :model-value="item.departmentId"
            placeholder="---"
            disabled
          />
        </td>
      </template>
      <template #enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <div class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute('templates', 'create', {
                  query: { type: currentModule, cloningId: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                getModuleRoute('templates', 'edit', {
                  params: { id: item.id },
                  query: { type: currentModule },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('template') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTemplatesApi, deleteTemplateApi, toggleEnableApi } from '../templates-api'

defineOptions({ name: 'TemplatesList' })

const { t, tc } = useI18n()
const router = useRouter()
const route = useRoute()
const { getModuleRoute } = useModules()
const { myAllowedModules } = usePreferenceComputed()

const currentModule = ref(
  route.query.type ||
    ([Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
      route.query.type
    ) >= 0
      ? route.query.type
      : undefined)
)

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  { name: `${tc('description')}`, key: 'templateDescription' },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

// created() equivalent — permission checks and module availability
if (!currentModule.value) {
  router.replace({ name: '404' })
}
if (
  currentModule.value === Constants.REQUEST &&
  myAllowedModules.value.indexOf('admin.request_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  currentModule.value === Constants.PROBLEM &&
  myAllowedModules.value.indexOf('admin.problem_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  currentModule.value === Constants.CHANGE &&
  myAllowedModules.value.indexOf('admin.change_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  currentModule.value === Constants.RELEASE &&
  myAllowedModules.value.indexOf('admin.release_management') === -1
) {
  router.replace({ name: '404' })
}

const availableModules = ref([])
if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
  availableModules.value.push(Constants.REQUEST)
}
if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
  availableModules.value.push(Constants.PROBLEM)
}
if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
  availableModules.value.push(Constants.CHANGE)
}
if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
  availableModules.value.push(Constants.RELEASE)
}

// Skip FlotoModuleTabs initial @change (immediate watcher fires before FlotoCrudContainer auto-fetch)
let initialized = false
onMounted(() => {
  initialized = true
})

function getTemplates(limit, offset) {
  return getTemplatesApi(
    {
      moduleName: currentModule.value,
    },
    limit,
    offset
  )
}

function handleModuleChange(m, refreshListFn) {
  if (m === currentModule.value) return
  currentModule.value = m
  if (!initialized) return
  router.replace(
    getModuleRoute('templates', '', {
      query: { type: m },
    })
  )
}

function updateTemplate(item) {
  return toggleEnableApi(currentModule.value, item.id, {
    disabled: item.disabled,
  })
}

function deleteTemplate({ id }) {
  return deleteTemplateApi(currentModule.value, id)
}
</script>

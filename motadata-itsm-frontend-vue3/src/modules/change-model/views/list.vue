<template>
  <component
    :is="parentModule ? 'div' : 'AdminPage'"
    :remove-scroll="true"
    :class="{ 'flex-1 min-w-0 flex flex-col': parentModule }"
  >
    <FlotoCrudContainer
      ref="listRef"
      as-table
      descending-sorting
      :scrollable="true"
      :use-padding="false"
      :fetch-fn="getAll"
      :delete-fn="deleteItem"
      :update-fn="updateItem"
      :columns="tableColumns"
      :per-page="1000"
    >
      <template #add-controls="{ refreshList }">
        <MRow :gutter="0" class="my-2 px-4">
          <MCol :size="6">
            <MInput
              v-if="currentModule !== Constants.SERVICE_CATALOG"
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol v-if="canCreate" :size="6" class="m-align-button">
            <FlotoLink
              id="create-sla-btn"
              as-button
              :to="
                addRoute ||
                getModuleRoute('change-model', 'create', {
                  params: { moduleName: currentModule },
                })
              "
            >
              {{ t('create_model') }}
            </FlotoLink>
          </MCol>
        </MRow>
        <FlotoModuleTabs
          v-if="!parentModule"
          :model-value="currentModule"
          use-padding
          :excluded-modules="[]"
          :available-modules="availableModules"
          @change="handleModuleChange"
        />
      </template>
      <template #name="{ item, index }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('change-model', 'edit', {
                params: {
                  id: item.id,
                  moduleName: item.moduleName,
                },
              })
            "
          >
            {{ index + 1 }}. {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #operational-hours-type="{ item }">
        <td>{{ t(`slaModule.${item.operational_hours_type}`) }}</td>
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
                getModuleRoute('change-model', 'edit', {
                  params: {
                    id: item.id,
                    moduleName: item.moduleName,
                  },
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
              :message="
                t('confirm_delete_item', {
                  item: tc('transition_model'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </component>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { getChangeModelsApi, deleteChangeModelApi, toggleEnableApi } from '../change-model-api'

defineOptions({ name: 'ChangeModelList' })

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { myAllowedModules } = usePreferenceComputed()

const isDragging = ref(false)
const searchTerm = ref('')
const total = ref(null)
const availableModules = ref([])
const listRef = ref(null)
const currentModule = ref(props.parentModule || route.params.moduleName || Constants.REQUEST)

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  {
    name: `${t('description')}`,
    key: 'description',
  },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

const canCreate = computed(() => {
  return props.parentResourceId ? total.value <= 0 : true
})

// created() equivalent — permission checks
if (!currentModule.value) {
  router.replace({ name: '404' })
} else {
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
  const modules = []
  if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
    modules.push(Constants.REQUEST)
  }
  if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
    modules.push(Constants.PROBLEM)
  }
  if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
    modules.push(Constants.CHANGE)
  }
  if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
    modules.push(Constants.RELEASE)
  }
  availableModules.value = modules
}

function getAll(limit, offset) {
  return getChangeModelsApi(
    {
      moduleName: currentModule.value,
      filter: searchTerm.value,
      parentId: props.parentResourceId,
    },
    limit,
    offset
  ).then((data) => {
    total.value = data.total
    return data
  })
}

function deleteItem({ id, moduleName }) {
  return deleteChangeModelApi(moduleName, id).then((data) => {
    total.value = total.value - 1
    return data
  })
}

function updateItem(item) {
  return toggleEnableApi(item.moduleName, item.id, {
    disabled: item.disabled,
  })
}

// Switching a tab drives the route param (not just local state) so the shell header —
// which resolves "Request/Problem/Change/Release Model" from the active route — updates
// with the tab. currentModule is set eagerly for instant tab highlight; the route watcher
// below does the single refetch (avoids a remount + a duplicate fetch).
function handleModuleChange(m) {
  if (!m || m === currentModule.value) return
  currentModule.value = m
  router.replace(getModuleRoute('change-model', undefined, { params: { moduleName: m } }))
}

// The route stays mounted across module switches (tab-driven or sidebar Request Model →
// Problem Model change only the :moduleName param), so setup doesn't re-run. Sync the active
// tab and refetch the list in place — once — for the new module. Not immediate, so the
// initial mount's own fetch isn't duplicated.
watch(
  () => route.params.moduleName,
  (m) => {
    if (props.parentModule || !m) return
    if (m !== currentModule.value) currentModule.value = m
    listRef.value?.refresh?.()
  }
)
</script>

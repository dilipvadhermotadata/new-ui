<template>
  <component
    :is="parentModule ? 'div' : 'AdminPage'"
    :remove-scroll="true"
    :class="{ 'flex-1 min-w-0': parentModule }"
  >
    <FlotoCrudContainer
      sortable
      as-table
      descending-sorting
      :scrollable="parentModule ? false : true"
      :bulk-update-fn="bulkUpdateSla"
      :fetch-fn="getSlas"
      :delete-fn="deleteSla"
      :update-fn="updateSla"
      :create-fn="updateSLASettings"
      :columns="tableColumns"
      :per-page="1000"
      :default-item="currentSLASettings"
      @drag-start="isDragging = true"
      @drag-end="isDragging = false"
      :use-padding="false"
    >
      <template v-slot:add-controls="{ refreshList, create }">
        <MRow :gutter="0" class="my-2 px-2 !flex !items-stretch">
          <MCol :size="6" class="!flex !items-stretch">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
            <AutomationFilterPicker
              class="!h-full"
              :model-value="filterType"
              @change="($event) => handleFilteTypeChange($event, refreshList)"
            />
          </MCol>
          <MCol v-if="canCreate" :size="6" class="m-align-button !h-auto">
            <MButton
              v-if="currentModule !== Constants.SERVICE_CATALOG"
              variant="default"
              :shadow="false"
              class="mr-2 !h-full"
              @click="create"
            >
              <div class="flex items-center">
                <MIcon name="cog" size="lg" class="mx-1" />
                {{ tc('sla_setting') }}
              </div>
            </MButton>
            <FlotoLink
              id="create-sla-btn"
              class="!h-full"
              as-button
              :to="
                addRoute ||
                getModuleRoute('sla', 'create', {
                  state: { moduleName: currentModule },
                })
              "
            >
              {{ t('create_sla') }}
            </FlotoLink>
          </MCol>
        </MRow>
        <FlotoModuleTabs
          v-if="!parentModule"
          class="!mx-2"
          :model-value="currentModule"
          :excluded-modules="[]"
          :available-modules="availableModules"
          @change="
            (value) => {
              currentModule = value
              refreshList()
            }
          "
        />
      </template>
      <template v-slot:name="{ item, index }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('sla', 'edit', {
                params: {
                  id: item.id,
                  moduleName: item.moduleName,
                },
                // parentId rides in the query, not params: the edit path has no :parentId
                // segment, so vue-router 4 would discard it and the container's
                // service-catalog permission branch would never match.
                query: { parentId: item.parentId },
              })
            "
          >
            {{ index + 1 }}. {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:slaType="{ item }">
        <td class="text-ellipsis">
          {{ item.slaType ? t(`slaModule.${item.slaType}`) : '---' }}
        </td>
      </template>
      <template v-slot:operational-hours-type="{ item }">
        <td>{{ t(`slaModule.${item.operational_hours_type}`) }}</td>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template v-slot:response-time="{ item }">
        <td>
          <span v-if="item.slaType !== 'uc'">
            {{ item.responseTime }}
            {{ tc(item.responseTimeUnit, item.responseTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:resolution-time="{ item }">
        <td>
          {{ item.resolutionTime }}
          {{ tc(item.resolutionTimeUnit, item.resolutionTime) }}
        </td>
      </template>
      <template v-slot:olaEnabled="{ item, update }">
        <td align="center">
          <MSwitch
            v-if="item.slaType !== 'uc'"
            :checked="item.olaEnabled"
            size="small"
            class="mr-2"
            disabled
            @change="update({ ...item, olaEnabled: !$event })"
          />
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <MTooltip v-if="!filterType">
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button drag-handle cursor-move cursor-move drag-handle"
                >
                  <MIcon name="arrows" size="lg" />
                </MButton>
              </template>
              {{ t('move') }}
            </MTooltip>
            <SLARelationDrwawer :module-name="Constants.SLA_POLICY" :resource-id="item.id">
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton variant="transparent" class="small-icon-button">
                      <MIcon name="link" size="lg" />
                    </MButton>
                  </template>
                  {{ tc('relation', 2) }}
                </MTooltip>
              </template>
              <template v-slot:title> {{ tc('relation', 2) }}: {{ item.name }} </template>
            </SLARelationDrwawer>
            <AdminAuditDrwawer :module-name="Constants.SLA_POLICY" :resource-id="item.id">
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton variant="transparent" class="small-icon-button">
                      <MIcon name="history" size="lg" />
                    </MButton>
                  </template>
                  {{ tc('history') }}
                </MTooltip>
              </template>
              <template v-slot:title> {{ tc('history') }}: {{ item.name }} </template>
            </AdminAuditDrwawer>
            <FlotoLink
              :to="
                getModuleRoute(
                  parentResourceId ? 'service-catalog' : 'sla',
                  parentResourceId ? 'create-sla' : 'create',
                  {
                    state: { cloningId: item.id, moduleName: item.moduleName },
                  }
                )
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                getModuleRoute('sla', 'edit', {
                  params: {
                    id: item.id,
                    moduleName: item.moduleName,
                  },
                  query: { parentId: item.parentId },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button" size="lg">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: t('sla') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
      <template v-slot:form-header>
        {{ tc('sla_setting') }}
      </template>
      <template v-slot:form-items="{ item: slaSettings }">
        <SLASettingsForm :settings="slaSettings" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, processing }">
        <MButton id="update-btn" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoCrudContainer>
  </component>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'
import AdminAuditDrwawer from '@modules/organization/components/admin-audit/admin-audit-drawer.vue'
import {
  getSlasApi,
  deleteSlaApi,
  toggleEnableApi,
  bulkUpdateSlaApi,
  getSLASettingApi,
  updateSLASettingApi,
} from '../sla-api'
import { availableModules } from '../helpers/utils'
import SLARelationDrwawer from '../components/sla-relation-drawer.vue'
import SLASettingsForm from '../components/sla-settings-form.vue'

defineOptions({ name: 'SLAList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const route = useRoute()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const filterType = ref(null)
const isDragging = ref(false)
const currentModule = ref(
  props.parentModule || (window?.history?.state || {}).moduleName || Constants.REQUEST
)
const searchTerm = ref('')
const currentSLASettings = ref({})

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('type')}`, key: 'slaType' },
  {
    name: `${t('slaModule.operational_hours_type')}`,
    key: 'operational-hours-type',
  },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  ...(currentModule.value === Constants.REQUEST
    ? [
        {
          name: `${t('slaModule.response_time')}`,
          key: 'response-time',
          width: '150px',
        },
      ]
    : []),
  {
    name: `${t('slaModule.resolution_time')}`,
    key: 'resolution-time',
    width: '150px',
  },
  ...(currentModule.value === Constants.REQUEST
    ? [
        {
          name: t('ola_enabled'),
          key: 'olaEnabled',
          width: '100px',
        },
      ]
    : []),
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '160px',
  },
])

const canCreate = computed(() => {
  return availableModulesInLicense.value.indexOf('customSLA') >= 0 || props.parentResourceId
})

// Equivalent of created()
getSLASettings()

function handleFilteTypeChange(value, refreshListFn) {
  filterType.value = value
  refreshListFn()
}

function getSlas(limit, offset) {
  return getSlasApi(
    {
      moduleName: currentModule.value,
      name: searchTerm.value,
      parentId: props.parentResourceId,
      filterType: filterType.value,
    },
    limit,
    offset
  )
}

function deleteSla({ id, moduleName }) {
  return deleteSlaApi(moduleName, id)
}

function updateSla(item) {
  return toggleEnableApi(item.moduleName, item.id, {
    disabled: item.disabled,
  })
}

function bulkUpdateSla(items) {
  return bulkUpdateSlaApi(currentModule.value, items)
}

function getSLASettings() {
  getSLASettingApi().then((data) => (currentSLASettings.value = data))
}

function updateSLASettings(data) {
  return updateSLASettingApi(data).then((data) => {
    currentSLASettings.value = data
  })
}
</script>

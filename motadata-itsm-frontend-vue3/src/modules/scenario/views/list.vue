<template>
  <component
    :is="parentModule ? 'div' : AdminPageComponent"
    :remove-scroll="true"
    :class="{ 'flex-1 min-w-0': parentModule }"
  >
    <FlotoCrudContainer
      as-table
      :scrollable="parentModule ? false : true"
      :fetch-fn="getScenarios"
      :delete-fn="deleteScenario"
      :update-fn="updateScenario"
      :use-padding="false"
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ refreshList }">
        <MRow :gutter="0" class="mx-2 mb-2 !flex !items-stretch">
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
          </MCol>
          <MCol :size="6" class="m-align-button !h-auto">
            <FlotoLink
              id="create-scenario-btn"
              class="!h-full"
              as-button
              :to="
                addRoute ||
                getModuleRoute('scenario', 'create', {
                  query: { moduleName: currentModule },
                })
              "
            >
              {{ t('create_module', { module: t('scenario') }) }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('scenario', 'edit', {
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
            {{ item.name }}
          </FlotoLink>
        </td>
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
      <template v-slot:actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute(
                  parentResourceId ? 'service-catalog' : 'scenario',
                  parentResourceId ? 'create-scenario' : 'create',
                  {
                    query: { cloningId: item.id, moduleName: item.moduleName },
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
                getModuleRoute('scenario', 'edit', {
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
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: t('scenario') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </component>
</template>

<script setup>
import { ref, computed, resolveComponent } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { getScenariosApi, toggleEnableApi, deleteScenarioApi } from '../scenario-api'

defineOptions({ name: 'ScenarioList' })

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()

const AdminPageComponent = resolveComponent('AdminPage')

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const currentModule = computed(
  () => props.parentModule || route.query.moduleName || route.params.moduleName || constants.REQUEST
)

const searchTerm = ref('')

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('description')}`, key: 'description' },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

function getScenarios(limit, offset) {
  return getScenariosApi(
    {
      moduleName: currentModule.value,
      filter: searchTerm.value,
      parentId: props.parentResourceId,
    },
    limit,
    offset
  )
}

function deleteScenario({ id, moduleName }) {
  return deleteScenarioApi(moduleName, id)
}

function updateScenario(item) {
  return toggleEnableApi(item.moduleName, item.id, {
    disabled: item.disabled,
  })
}
</script>

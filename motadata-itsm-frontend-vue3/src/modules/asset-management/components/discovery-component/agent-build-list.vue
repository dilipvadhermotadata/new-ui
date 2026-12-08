<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :fetch-fn="getAgentBuild"
    :columns="tableColumns"
    :per-page="1000"
    @form-hide="handleFormHide"
  >
    <template v-slot:form-header>
      {{ t('edit_agent_build') }}
    </template>
    <template v-slot:form-items="{ item: agentBuild, resetForm }">
      <AgentBuildForm
        :form-data="agentBuild"
        :untouched-data="agentBuild"
        :reset-form="resetForm"
        v-bind="$attrs"
        :current-agent="`${agentBuild.platform}-${agentBuild.arch}`"
      />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('done') }}
      </MButton>
    </template>
    <template v-slot:platform="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{
            item.platform
              ? (agentOsPlatformOptionsList.find((o) => o.key === item.platform) || {}).text
              : '---'
          }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:arch="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{
            item.arch
              ? (architectureOptionsList.find((o) => o.key === item.arch) || {}).text
              : '---'
          }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:discovery="{ item }">
      <td class="text-ellipsis">
        <template v-if="checkIsBuildExist('discovery', item)">
          <MIcon name="check" class="text-secondary-green mx-1" size="lg" />
          {{ getVersion('discovery', item) }}
        </template>
        <template v-else>
          <MIcon name="times" class="text-secondary-red" size="lg" />
        </template>
      </td>
    </template>
    <template v-slot:actions="{ item, edit }">
      <td class="text-ellipsis">
        <MTooltip>
          <template v-slot:trigger>
            <MButton variant="transparent" :shadow="false" class="small-icon-button" @click="edit">
              <MIcon name="pencil" size="lg" />
            </MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import emitter from '@/utils/emitter'
import { agentOsPlatformOptions } from '../../helpers/option-map'
import { architectureOptions } from '@/modules/computer/helpers/options-map'
import { getAgentBuildApi } from '../../api/agent-build-api'
import AgentBuildForm from './agent-build-form.vue'

defineOptions({ name: 'AgentBuildList' })

const { t, tc } = useI18n()

const agentOsPlatformOptionsList = agentOsPlatformOptions()
const architectureOptionsList = architectureOptions()

const list = ref(null)
const agentBuildUpdated = ref(false)

const tableColumns = [
  { name: `${tc('platform')}`, key: 'platform' },
  {
    name: `${tc('architecture')}`,
    key: 'arch',
  },
  {
    name: t('agent_build'),
    key: 'discovery',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

onMounted(() => {
  emitter.on('app:agent.build.updated', () => {
    agentBuildUpdated.value = true
  })
})

const getAgentBuild = (limit, offset) => {
  return getAgentBuildApi({}, limit, offset)
}

const refresh = () => {
  list.value?.refresh()
}

const checkIsBuildExist = (agentType, item) => {
  return ((((item || {})[agentType] || {})[0] || {}).build || []).length
}

const getVersion = (agentType, item) => {
  return (((item || {})[agentType] || {})[0] || {}).version
}

const handleFormHide = () => {
  if (agentBuildUpdated.value) {
    refresh()
  }
  agentBuildUpdated.value = false
}

defineExpose({ refresh })
</script>

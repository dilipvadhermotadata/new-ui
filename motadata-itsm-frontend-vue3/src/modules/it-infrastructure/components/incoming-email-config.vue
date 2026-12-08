<template>
  <FlotoCrudContainer
    :key="renderCount"
    ref="listRef"
    :fetch-fn="getIncomingEmailConfigs"
    :delete-fn="deleteIncomingEmailConfig"
  >
    <template v-slot:add-controls="{ create, items }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <IncomingEmailRulesConfigDrawer
            v-if="canShowEmailRulesConfig && items.length > 0"
            class="mx-1"
          />
          <FlotoLink
            v-if="items.length === 0 || canMultipleCreate"
            id="create-incoming-email-config-btn"
            as-button
            :to="getModuleRoute('it-infrastructure', 'incoming-email-config-create')"
          >
            {{ t('add_module', { module: tc('incoming_email_server') }) }}
          </FlotoLink>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form><span> </span></template>
    <template
      v-slot:item="{
        item: incomingEmailConfig,
        edit,
        update,
        activateItem,
        remove,
        replaceItem,
        isLastItem,
      }"
    >
      <IncomingEmailItem
        :key="incomingEmailConfig.id"
        class="mb-2"
        :email-config="incomingEmailConfig"
        mark-bg-color
        allow-edit
        allow-delete
        @edit="edit"
        @remove="handleRemove(incomingEmailConfig, remove)"
        @update="update"
        @replace="replaceItem"
      />
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import IncomingEmailItem from './incoming-email-item.vue'
import IncomingEmailRulesConfigDrawer from './incoming-email-rules-config-drawer.vue'
import { getIncomingEmailConfigsApi, deleteIncomingEmailConfigApi } from '../it-infrastructure-api'

defineOptions({ name: 'IncomingEmailConfig' })

const props = defineProps({
  oauthUrl: { type: String, required: true },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()

const renderCount = ref(1)
const listRef = ref(null)

const canMultipleCreate = computed(() => {
  return (availableModules.value || []).indexOf('customMultipleEmailConfig') >= 0
})

const canShowEmailRulesConfig = computed(() => {
  return true // Will change in future if need to add module support as outgoing mail
})

function getIncomingEmailConfigs(limit, offset) {
  return getIncomingEmailConfigsApi(limit, offset)
}

function deleteIncomingEmailConfig({ id }) {
  return deleteIncomingEmailConfigApi(id)
}

function handleRemove(item, remove) {
  return remove(item).then(() => refresh())
}

function refresh() {
  renderCount.value++
}
</script>

<template>
  <FlotoCrudContainer
    :key="renderCount"
    ref="list"
    :fetch-fn="getOutgoingEmailConfigs"
    :delete-fn="deleteOutgoingEmailConfig"
  >
    <template v-slot:add-controls="{ items }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <OutgoingEmailRulesConfigDrawer
            v-if="canShowEmailRulesConfig && items.length > 0"
            class="mx-1"
          />
          <FlotoLink
            v-if="showOutgoingEmailButton(items)"
            id="create-outgoing-email-config-btn"
            as-button
            :to="getModuleRoute('it-infrastructure', 'outgoing-email-config-create')"
          >
            {{ t('add_module', { module: t('outgoing_email_server') }) }}
          </FlotoLink>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form><span> </span></template>
    <template
      v-slot:item="{
        item: outgoingEmailConfig,
        edit,
        update,
        activateItem,
        remove,
        replaceItem,
        isLastItem,
      }"
    >
      <OutgoingEmailItem
        :key="outgoingEmailConfig.id"
        class="mb-2"
        :email-config="outgoingEmailConfig"
        mark-bg-color
        allow-edit
        allow-delete
        @edit="edit"
        @remove="handleRemove(outgoingEmailConfig, remove)"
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
import OutgoingEmailItem from './outgoing-email-item.vue'
import OutgoingEmailRulesConfigDrawer from './outgoing-email-rules-config-drawer.vue'
import { getOutgoingEmailConfigsApi, deleteOutgoingEmailConfigApi } from '../it-infrastructure-api'
import { outgoingEmailRulesConfigModuleOptions } from '../helpers/option-map'

defineOptions({ name: 'OutgoingEmailConfig' })

const props = defineProps({
  oauthUrl: { type: String, required: true },
})

const { t } = useI18n()
const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()

const renderCount = ref(1)

const canMultipleCreate = computed(() => {
  return (availableModules.value || []).indexOf('customMultipleEmailConfig') >= 0
})

const canShowEmailRulesConfig = computed(() => {
  return outgoingEmailRulesConfigModuleOptions.some((m) =>
    (availableModules.value || []).includes(m)
  )
})

function getOutgoingEmailConfigs(limit, offset) {
  return getOutgoingEmailConfigsApi(limit, offset)
}

function deleteOutgoingEmailConfig({ id }) {
  return deleteOutgoingEmailConfigApi(id)
}

function handleRemove(item, remove) {
  return remove(item).then(() => refresh())
}

function refresh() {
  renderCount.value++
}

function showOutgoingEmailButton(items) {
  if (items.length === 0) {
    return canMultipleCreate.value
  } else if (items.length > 0) {
    return canShowEmailRulesConfig.value
  }
}
</script>

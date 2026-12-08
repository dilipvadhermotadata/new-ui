<template>
  <FlotoScrollView>
    <FlotoContentLoader :loading="loading">
      <MRow class="mb-4" :gutter="0">
        <MCol v-for="(group, groupName) in supportData" :key="groupName" :size="12" class="mb-4">
          <h6 class="text-neutral">{{ groupName }}</h6>
          <MDivider class="mt-2 mb-0" />
          <MRow :gutter="0">
            <MCol v-for="groupItem in group" :key="groupItem.paramName" class="my-2" :size="12">
              <MRadio
                :value="data.item === groupItem.paramName"
                :checked="data.item === groupItem.paramName"
                @click="toggle(groupItem.paramName)"
              >
                {{ groupItem.name }}
              </MRadio>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="Object.keys(supportData).length" :size="12" class="!flex !justify-end">
          <MButton id="update-btn" :loading="processing" @click="updateRules">
            {{ t('update') }}
          </MButton>
          <FlotoLink id="cancel-btn" as-button variant="default" :to="getModuleRoute('admin')">
            {{ t('cancel') }}
          </FlotoLink>
        </MCol>
      </MRow>
    </FlotoContentLoader>
  </FlotoScrollView>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useCustomRulesMethods } from '@/state/custom-rules/helpers'
import {
  getWorklogRuleApi,
  getWorklogRuleSupportedDataApi,
  updateWorklogRulesApi,
} from '../custom-rules-api'

defineOptions({ name: 'WorklogRules' })

const props = defineProps({
  moduleName: { type: String, required: true },
  parentId: { type: [String, Number], default: undefined },
})

const { t } = useI18n()
const { getModuleRoute } = useModules()
const { fetchCustomRules } = useCustomRulesMethods()

const loading = ref(true)
const supportData = ref({})
const processing = ref(false)
const data = ref({
  item: '',
})

function updateRules() {
  processing.value = true
  updateWorklogRulesApi(props.moduleName, data.value)
    .then((result) => {
      data.value = result
      // Worklog access is cached in the store; invalidate so consumers refresh
      fetchCustomRules(props.moduleName, { force: true })
    })
    .finally(() => (processing.value = false))
}

function getSupportedData() {
  return getWorklogRuleSupportedDataApi(props.moduleName, 'worklog').then((result) => {
    supportData.value = result
  })
}

function getRules() {
  return getWorklogRuleApi(props.moduleName, props.parentId).then((result) => {
    data.value = result
  })
}

function toggle(paramName) {
  data.value = {
    ...data.value,
    item: paramName,
  }
}

// created() equivalent
getSupportedData()
  .then(() => getRules())
  .then(() => (loading.value = false))
</script>

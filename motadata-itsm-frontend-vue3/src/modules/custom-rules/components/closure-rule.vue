<template>
  <FlotoScrollView>
    <FlotoContentLoader :loading="loading">
      <MRow class="mb-4" :gutter="0">
        <MCol v-for="(group, groupName) in supportData" :key="groupName" :size="12" class="mb-4">
          <h6 class="text-neutral">{{ groupName }}</h6>
          <MDivider class="mt-2 mb-0" />
          <MRow :gutter="0">
            <MCol
              v-for="groupItem in group"
              :key="groupItem.paramName"
              class="my-2 flex items-center"
              :size="6"
            >
              <MCheckbox
                :checked="data.items.indexOf(groupItem.paramName) >= 0"
                @change="toggle(groupItem.paramName)"
              >
                {{ groupItem.name }}
              </MCheckbox>
              <div
                v-if="
                  (data.items || []).indexOf(groupItem.paramName) >= 0 &&
                  ['dialog', 'notes'].indexOf(type) >= 0 &&
                  groupItem.paramName === 'statusId'
                "
                class="ml-2"
                style="width: inherit"
              >
                <FlotoStatusPicker
                  v-model="data.ruleInfo[groupItem.paramName]"
                  :module-name="moduleName"
                  as-input
                  multiple
                />
              </div>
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
import { requiredNoteRulesApi, dialogRulesApi } from '@state/custom-rules'
import { useCustomRulesMethods } from '@/state/custom-rules/helpers'
import {
  closureRulesApi,
  closureRuleSupportedDataApi,
  updateClosureRulesApi,
  updateNoteRulesApi,
  updateDialogRulesApi,
} from '../custom-rules-api'

defineOptions({ name: 'ClosureRule' })

const props = defineProps({
  type: { type: String, default: 'closure' },
  status: { type: String, required: true },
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
  items: [],
  ruleInfo: [],
})

function updateRules() {
  processing.value = true
  const apiFnMap = {
    closure: updateClosureRulesApi,
    notes: updateNoteRulesApi,
    dialog: updateDialogRulesApi,
  }
  const apiFn = apiFnMap[props.type]

  apiFn(props.moduleName, {
    ...data.value,
    parentId: props.parentId,
    ruleInfo: data.value.ruleInfo,
  })
    .then((result) => {
      data.value = result
      // Note/dialog rules are cached in the store; invalidate so consumers refresh
      if (props.type === 'notes' || props.type === 'dialog') {
        fetchCustomRules(props.moduleName, { force: true })
      }
    })
    .finally(() => (processing.value = false))
}

function getSupportedData() {
  return closureRuleSupportedDataApi(props.moduleName, props.status, props.parentId).then(
    (result) => {
      supportData.value = result
    }
  )
}

function getRules() {
  const apiFnMap = {
    closure: closureRulesApi,
    notes: requiredNoteRulesApi,
    dialog: dialogRulesApi,
  }
  const apiFn = apiFnMap[props.type]
  return apiFn(props.moduleName, props.status, props.parentId).then((result) => {
    data.value = result
  })
}

function toggle(paramName) {
  if (data.value.items.indexOf(paramName) >= 0) {
    data.value = {
      ...data.value,
      items: data.value.items.filter((d) => d !== paramName),
    }
  } else {
    data.value = {
      ...data.value,
      items: [...data.value.items, paramName],
    }
  }
}

// created() equivalent
getSupportedData()
  .then(() => getRules())
  .then(() => (loading.value = false))
</script>

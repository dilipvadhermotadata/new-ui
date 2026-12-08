<template>
  <a @click="trigger">
    <slot>
      <MButton id="add-outgoing-email-server-btn" variant="default">
        {{ t('configure_outgoing_mail_rule', 2) }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      width="55%"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
      @show="onShow"
    >
      <template v-slot:header>
        {{ tc('configure_outgoing_mail_rule', 2) }}
      </template>
      <FlotoFixedView>
        <div class="flex h-full min-h-0">
          <div>
            <FlotoModuleTabs
              :model-value="selectedModule"
              position="left"
              :available-modules="moduleTabList"
              wrapper-class="h-full"
              @update:model-value="selectedModule = $event"
            />
          </div>
          <div class="flex-1 flex flex-col min-w-0 min-h-0">
            <div v-if="selectedModule === Constants.ASSET" class="mb-2 flex-shrink-0">
              <MTab v-model:activeKey="selectedAssetType">
                <MTabPane v-for="sub in assetSubmodules" :key="sub" :tab="tc(sub)" />
              </MTab>
            </div>
            <FlotoScrollView class="flex-1 min-h-0">
              <FlotoContentLoader :loading="loading">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem
                      id="pre-installation-action-input"
                      :validation-label="tc('outgoing_email_rules')"
                    >
                      <OutgoingEmailRulesInput
                        v-model="formData.outgoingMailRules"
                        :qualification-options="supportedData.qualifications"
                        :module-name="selectedModule"
                        :sub-module-name="
                          selectedModule === Constants.ASSET ? selectedAssetType : undefined
                        "
                      >
                        <template v-slot:button-title>
                          <span>
                            {{ t('add_module', { module: tc('outgoing_email_rules', 2) }) }}
                          </span>
                        </template>
                      </OutgoingEmailRulesInput>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </FlotoContentLoader>
            </FlotoScrollView>
          </div>
        </div>
      </FlotoFixedView>
      <template v-slot:actions="{ submit, hide }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'
import Intersection from 'lodash/intersection'

import {
  getOutgoingRuleEmailConfigApi,
  getOutgoingEmailRulesApi,
  updateOutgoingEmailRulesApi,
} from '../it-infrastructure-api'
import OutgoingEmailRulesInput from './outgoing-email-rules/outgoing-email-rules-input.vue'
import { outgoingEmailRulesConfigModuleOptions } from '../helpers/option-map'

defineOptions({ name: 'OutgoingEmailRulesConfigDrawer' })

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()

const availableAssetModules = [
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_CONSUMABLE,
  Constants.ASSET_NON_IT,
]

const isDrawerOpen = ref(false)
const supportedData = ref({})
const formData = ref({})
const processing = ref(false)
const loading = ref(false)
const selectedModule = ref(null)
const selectedAssetType = ref(Constants.ASSET_HARDWARE)
const drawer = ref(null)

const moduleTabList = computed(() => {
  return Intersection(outgoingEmailRulesConfigModuleOptions, availableModules.value || [])
})

const assetSubmodules = computed(() => {
  return availableAssetModules
})

watch(selectedModule, (newVal) => {
  if (newVal === Constants.ASSET) {
    selectedAssetType.value = Constants.ASSET_HARDWARE
  }
  if (isDrawerOpen.value) {
    fetchModuleData(newVal)
  }
})

watch(selectedAssetType, (newType) => {
  if (selectedModule.value === Constants.ASSET && isDrawerOpen.value) {
    fetchModuleData(selectedModule.value, newType)
  }
})

function trigger() {
  setTimeout(() => {
    if (!selectedModule.value || !moduleTabList.value.includes(selectedModule.value)) {
      selectedModule.value = moduleTabList.value[0] || null
    }
    isDrawerOpen.value = true
  }, 250)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  processing.value = true
  loading.value = true
  let moduleName = selectedModule.value
  if (selectedModule.value === Constants.ASSET) {
    moduleName = selectedAssetType.value
  }
  return updateOutgoingEmailRulesApi(moduleName, {
    ...formData.value,
  })
    .then((data) => {
      formData.value = data
      fetchModuleData(selectedModule.value, selectedAssetType.value)
      return data
    })
    .finally(() => {
      processing.value = false
      loading.value = false
    })
}

function onShow() {
  selectedModule.value = moduleTabList.value[0] || null
}

function fetchModuleData(module, assetType) {
  if (!module) return
  loading.value = true
  let moduleName = module
  if (module === Constants.ASSET) {
    moduleName = selectedAssetType.value
  }
  getOutgoingRuleEmailConfigApi(moduleName).then((data) => {
    supportedData.value = data
    loading.value = false
  })
  getOutgoingEmailRulesApi(moduleName).then((data) => {
    formData.value = data
  })
}
</script>

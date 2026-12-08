<template>
  <a @click="trigger">
    <slot>
      <MButton id="add-incoming-email-server-btn" variant="default">
        {{ tc('configure_incoming_email_rules') }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawerRef"
      width="55%"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
      @show="onShow"
    >
      <template v-slot:header>
        {{ tc('configure_incoming_email_rules') }}
      </template>
      <FlotoFixedView>
        <FlotoScrollView>
          <FlotoContentLoader :loading="loading">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="incoming-email-rules-input"
                  :validation-label="tc('incoming_email_rules')"
                >
                  <IncomingEmailRulesInput
                    v-model="formData.incomingEmailRules"
                    :qualification-options="supportedData.qualifications"
                    :action-options="supportedData.actions"
                    :module-name="selectedModule"
                  >
                    <template v-slot:button-title>
                      <span>
                        {{ tc('add_incoming_email_rule') }}
                      </span>
                    </template>
                  </IncomingEmailRulesInput>
                </FlotoFormItem>
              </MCol>
            </MRow>
          </FlotoContentLoader>
        </FlotoScrollView>
      </FlotoFixedView>
      <template v-slot:actions="{ submit, hide }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ tc('update') }}
        </MButton>
        <MButton variant="default" class="mr-2" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import IncomingEmailRulesInput from './incoming-email-rules/incoming-email-rules-input.vue'
import {
  getIncomingRuleEmailConfigApi,
  getIncomingEmailRulesApi,
  updateIncomingEmailRulesApi,
} from '../it-infrastructure-api'

defineOptions({ name: 'IncomingEmailRulesConfigDrawer' })

const { tc } = useI18n()
const { availableModules } = useLicenseComputed()

const drawerRef = ref(null)
const isDrawerOpen = ref(false)
const loading = ref(false)
const processing = ref(false)
const selectedModule = ref(Constants.REQUEST) // Fixed to REQUEST module only
const formData = ref({
  incomingEmailRules: [],
})
const supportedData = reactive({
  qualifications: [],
  actions: [],
})

function trigger() {
  isDrawerOpen.value = true
}

function onShow() {
  fetchData()
}

function fetchData() {
  loading.value = true
  // Always use REQUEST module for incoming email rules
  Promise.all([
    getIncomingRuleEmailConfigApi(selectedModule.value),
    getIncomingEmailRulesApi(selectedModule.value),
  ])
    .then(([supportedDataResult, existingRules]) => {
      Object.assign(supportedData, supportedDataResult)
      formData.value = existingRules
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

function handleSubmit() {
  processing.value = true
  updateIncomingEmailRulesApi(selectedModule.value, formData.value)
    .then(() => {
      cancelAction()
    })
    .catch(() => {})
    .finally(() => {
      processing.value = false
    })
}

function cancelAction() {
  isDrawerOpen.value = false
  formData.value = {
    incomingEmailRules: [],
  }
}
</script>

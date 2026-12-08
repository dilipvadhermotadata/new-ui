<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <div class="flex flex-1 flex-col mx-2">
        <FlotoModuleTabs
          :model-value="currentModule"
          :excluded-modules="[]"
          :available-modules="availableModules"
          @change="handleModuleChange"
        />
        <FlotoContentLoader :loading="loading">
          <MRow class="px-4 mb-4">
            <MCol :md="9" :lg="8" :xxl="6" auto-size>
              <FlotoForm layout="vertical" @submit="handleSubmit">
                <FlotoFormItem id="strategy-options" :label="__t('strategy')">
                  <MRadioGroup v-model="formData.strategy" :options="strategyOptions" />
                </FlotoFormItem>
                <MDivider class="!my-2" />
                <RoundRobinForm
                  v-if="formData.strategy === 'roundrobin'"
                  v-model="formData.roundRobin"
                />
                <SmartBalanceForm
                  v-if="formData.strategy === 'smartbalance'"
                  v-model="formData.smartBalance"
                />
                <FlotoFormItem
                  v-if="formData.strategy === 'smartbalance' || formData.strategy === 'roundrobin'"
                  id="consider-only-loggedin-technicians"
                  :label="__t('consider_only_loggedin_technicians')"
                >
                  <MSwitch
                    :checked="formData.onlyLoggedIn"
                    size="small"
                    @change="formData.onlyLoggedIn = $event"
                  />
                </FlotoFormItem>
                <template v-slot:submit>
                  <div class="flex justify-end">
                    <MButton id="update-btn" type="submit"> {{ t('update') }}</MButton>
                    <FlotoLink
                      id="cancel-btn"
                      :to="getModuleRoute('admin')"
                      as-button
                      variant="default"
                    >
                      {{ t('cancel') }}
                    </FlotoLink>
                  </div>
                </template>
              </FlotoForm>
            </MCol>
          </MRow>
        </FlotoContentLoader>
      </div>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import RoundRobinForm from '../components/round-robin-form.vue'
import SmartBalanceForm from '../components/smart-balance-form.vue'
import { getAutoAssignmentApi, updateAutoAssignmentApi } from '../auto-assignment-api'

defineOptions({ name: 'AutoAssignment' })

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()

const availableModules = [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE]

const loading = ref(true)
const currentModule = ref(constants.REQUEST)
const formData = ref({
  strategy: 'manual',
  roundRobin: {},
  smartBalance: {},
})

const strategyOptions = computed(() => [
  { text: __t('manual'), value: 'manual' },
  { text: __t('round_robin'), value: 'roundrobin' },
  { text: __t('smart_balance'), value: 'smartbalance' },
])

function getAutoAssignment(moduleName) {
  getAutoAssignmentApi(moduleName).then((data) => {
    formData.value = data
    loading.value = false
  })
}

function handleSubmit() {
  updateAutoAssignmentApi(currentModule.value, formData.value).then((data) => {
    formData.value = data
  })
}

function handleModuleChange(m) {
  if (!m) return
  if (m === currentModule.value) return
  currentModule.value = m
}

watch(
  currentModule,
  (val) => {
    getAutoAssignment(val)
  },
  { immediate: true }
)
</script>

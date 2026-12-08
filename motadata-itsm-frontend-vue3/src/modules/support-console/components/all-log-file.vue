<template>
  <div>
    <MRow class="px-4 mb-4">
      <MCol>
        <div>
          <MRow>
            <MCol class="mb-1">
              <MCheckbox id="all-checkbox" :checked="selectedAll" @change="handleSelectAll">
                {{ __t('all') }}
              </MCheckbox>
            </MCol>
          </MRow>
          <MCheckboxGroup v-model="selectedModules">
            <MRow>
              <MCol v-for="m in allModules" :key="m.key" class="mb-1" :size="3">
                <MCheckbox :id="m.key" :value="m.key">
                  {{ m.text }}
                </MCheckbox>
              </MCol>
            </MRow>
          </MCheckboxGroup>
        </div>
      </MCol>
    </MRow>
    <FlotoDownloadLink
      :file-name="`main_server_logs_${Moment().format('D-M-YYYY_H-m-s_a')}.zip`"
      :url="allLogDownloadUrl"
    >
      <template #trigger="{ downloading }">
        <MButton id="download-btn" variant="primary" :loading="downloading">
          <MIcon v-if="!downloading" name="download"></MIcon>
          {{ tc('download') }}
        </MButton>
      </template>
    </FlotoDownloadLink>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({ name: 'AllLogFile' })

// Props
const props = defineProps({
  dateFilter: {
    type: Object,
    default() {
      return {
        startDate: 0,
        endDate: 0,
      }
    },
  },
  moduleName: {
    type: String,
    default: 'main-server',
  },
})

// Composables
const { tc, __t } = useI18n()
const { accessToken } = useAuthComputed()

// Non-reactive allModules array
const allModules = [
  { key: 'admin', text: tc('admin') },
  { key: 'agent', text: tc('agent') },
  { key: 'command', text: tc('command') },
  { key: 'csvimport', text: tc('csvimport') },
  { key: 'email', text: tc('email') },
  { key: 'error', text: tc('error') },
  { key: 'events', text: tc('event') },
  { key: 'ldap', text: tc('ldap') },
  { key: 'repository', text: tc('repository') },
  { key: 'service', text: tc('service') },
  { key: 'system', text: tc('system') },
  { key: 'scheduler', text: tc('scheduler') },
  { key: 'elastic', text: tc('elastic') },
  { key: 'sms', text: tc('sms') },
  { key: 'discovery', text: tc('discovery') },
  { key: 'integration', text: tc('integration') },
  { key: 'shutdown', text: tc('shutdown') },
  { key: 'unerror', text: tc('unerror') },
  { key: 'apilogger', text: tc('api_logger') },
  { key: 'nsq', text: tc('nsq') },
  { key: 'poller', text: tc('poller') },
  { key: 'audit', text: tc('audit') },
  { key: 'nginx', text: tc('nginx') },
  { key: 'workflow', text: tc('workflow') },
]

// Reactive data
const selectedAll = ref(false)
const selectedModules = ref([])

// Computed
const allLogDownloadUrl = computed(() => {
  if (accessToken.value) {
    let params = ''
    if (
      selectedAll.value === false &&
      selectedModules.value.indexOf(-1) === -1 &&
      selectedModules.value.length > 0
    ) {
      selectedModules.value.forEach((item, index) => {
        let connector = '&'
        if (selectedModules.value.length === index + 1) {
          connector = ''
        }
        params += `prx=${item}${connector}`
      })
    }
    const additionalParams = `${params ? `&${params}` : ''}`
    return `/download/${props.moduleName}/logfiles?dummy=true${additionalParams}${
      props.dateFilter.startDate && props.dateFilter.endDate
        ? `&startDate=${props.dateFilter.startDate}&endDate=${props.dateFilter.endDate}`
        : ''
    }`
  }
  return undefined
})

// Watch
watch(selectedModules, (newValue) => {
  if (newValue.length !== allModules.length) {
    selectedAll.value = false
    return
  }
  if (newValue.length === allModules.length) {
    selectedAll.value = true
    return
  }
})

// Methods
const handleSelectAll = (checked) => {
  selectedAll.value = checked
  if (checked) {
    selectedModules.value = allModules.map((m) => m.key)
  } else {
    selectedModules.value = []
  }
}
</script>

<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow
        ><MCol :size="8"
          ><FlotoFormItem
            id="server-url"
            v-model="props.formData.url"
            :placeholder="__t('server_url')"
            :label="__t('server_url')"
            rules="required" /></MCol
      ></MRow>
      <MRow>
        <MCol :size="6"
          ><FlotoFormItem
            id="user-name-input"
            v-model="props.formData.userName"
            :placeholder="t('username')"
            :label="tc('username')"
            rules="required|short_text"
        /></MCol>
        <MCol :size="6"
          ><PasswordInput
            id="password-input"
            v-model="props.formData.password"
            :label="t('password')"
            rules="required|short_text"
            vid="password"
            :wrapper-col="{ xs: 5 }"
            :placeholder="t('password')"
        /></MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem :label="t('enable_schedule')">
            <MSwitch
              id="enable-switch"
              :checked="props.formData.enableSchedule"
              size="small"
              @change="(val) => (props.formData.enableSchedule = val)"
            />
          </FlotoFormItem>
          <div v-if="props.formData.enableSchedule" class="mb-2">
            <span class="text-neutral"
              ><i>{{ t('schedule_type') }}: {{ tc('daily') }}</i></span
            >
          </div>
          <FlotoFormItem
            v-if="props.formData.enableSchedule"
            id="hour-input"
            v-model="props.formData.recurringStartHour"
            rules="required"
            :label="tc('time', { type: '' })"
            style="width: 100%"
          >
            <HourInput v-model="props.formData.recurringStartHour" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
            <ProxyServerPicker
              v-model="props.formData.proxyConfigId"
              as-input
              searchable
              :placeholder="t('proxy_server')"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem :label="tc('endpoint_id')">
            <FlotoDropdownPicker
              v-model="props.formData.endpointId"
              as-input
              :options="endpointIdOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import PasswordInput from '@components/password-input.vue'
import HourInput from '@components/schedule/hour-input.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import { getAgentsApi } from '../../api/agent-nomination-api'

defineOptions({ name: 'ServerSettingsForm' })

const props = defineProps({ formData: { type: Object, required: true } })
const { t, tc, __t } = useI18n()
const formComputed = useFormComputed()

const endpointIdOptions = ref([])
getAgentsApi().then((data) => {
  endpointIdOptions.value = data
})
</script>

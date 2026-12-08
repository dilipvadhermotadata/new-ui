<template>
  <a @click="triggerSchedule">
    <slot>
      <MTooltip>
        <template v-slot:trigger>
          <MButton
            variant="transparent"
            class="small-icon-button"
            size="small"
            @click="currentSelectedItemId = item.id"
          >
            <MIcon name="calendar" size="lg" />
          </MButton>
        </template>
        {{ tc('schedular') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      class="flex"
      @cancel="cancelAction"
      @submit="handleUpdateSchedule"
    >
      <template v-slot:header> {{ t('schedule_for_name', { name: item.name }) }}</template>
      <MTab v-model:activeKey="currentTab">
        <MTabPane key="discoverySchedule" :tab="__t('discover_scan_schedule')" />
        <MTabPane key="pollingSchedule" :tab="__t('polling_scan_schedule')" />
        <MTabPane v-if="allowedPingSchedule" key="pingSchedule" :tab="__t('ping_schedule')" />
      </MTab>
      <DiscoverySchedule
        v-if="currentTab === 'discoverySchedule'"
        ref="discoveryScheduleRef"
        :default-data="defaultDiscoverySchedule"
        :update-fn="handleScheduleToggle"
        @current-editing="currentEditing = $event"
        @submit="handleDiscoveryScheduleSubmit"
      />
      <PollingSchedule
        v-if="currentTab === 'pollingSchedule'"
        ref="pollingScheduleRef"
        :default-data="defaultPollingSchedule"
        :update-fn="updateFn"
        @current-editing="currentEditing = $event"
        @submit="handlePollingScheduleSubmit"
      />
      <PingSchedule
        v-if="currentTab === 'pingSchedule'"
        ref="pingScheduleRef"
        :default-data="defaultPingSchedule"
        :update-fn="updateFn"
        @current-editing="currentEditing = $event"
        @submit="handlePingScheduleSubmit"
      />
      <template v-slot:actions="{ hide, submit }">
        <MButton v-if="currentEditing" id="save-btn" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DiscoverySchedule from './discovery-schedule.vue'
import PollingSchedule from './polling-schedule.vue'
import PingSchedule from './ping-schedule.vue'

defineOptions({ name: 'ScheduleDrawer' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  item: { type: Object, required: true },
  updateFn: { type: Function, default: undefined },
  allowedPingSchedule: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger', 'refresh'])

const currentTab = ref('discoverySchedule')
const isDrawerOpen = ref(false)
const processing = ref(false)
const currentEditing = ref(false)
const currentSelectedItemId = ref(null)

const discoveryScheduleRef = ref(null)
const pollingScheduleRef = ref(null)
const pingScheduleRef = ref(null)

const defaultDiscoverySchedule = computed(() => ({
  ...props.item,
  discoverySchedule: {
    timeIntervalUnit: 'hours',
    monthlyScheduleType: 'date',
    ...(props.item.discoverySchedule || {}),
  },
}))

const defaultPollingSchedule = computed(() => ({
  ...props.item,
  pollingSchedule: {
    timeIntervalUnit: 'hours',
    monthlyScheduleType: 'date',
    ...(props.item.pollingSchedule || {}),
  },
}))

const defaultPingSchedule = computed(() => ({
  ...props.item,
  pingSchedule: {
    timeIntervalUnit: 'hours',
    monthlyScheduleType: 'date',
    ...(props.item.pingSchedule || {}),
  },
}))

function triggerSchedule() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleUpdateSchedule() {
  const refMap = {
    discoverySchedule: discoveryScheduleRef,
    pollingSchedule: pollingScheduleRef,
    pingSchedule: pingScheduleRef,
  }
  refMap[currentTab.value].value.submit()
}

function handleScheduleToggle(data) {
  props.updateFn(data).then(() => {
    setTimeout(() => {
      cancelAction()
      emit('refresh')
    }, 400)
  })
}

function handleDiscoveryScheduleSubmit(data) {
  props.updateFn(data).then(() => {
    cancelAction()
    emit('refresh')
  })
}

function handlePollingScheduleSubmit(data) {
  props.updateFn(data).then(() => {
    cancelAction()
    emit('refresh')
  })
}

function handlePingScheduleSubmit(data) {
  props.updateFn(data).then(() => {
    cancelAction()
    emit('refresh')
  })
}
</script>

<template>
  <a @click="triggerSchedule">
    <slot>
      <MTooltip>
        <template #trigger>
          <MButton variant="transparent" class="small-icon-button">
            <MIcon name="calendar" />
          </MButton>
        </template>
        {{ tc('schedular') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @cancel="cancelAction" @submit="handleUpdateSchedule">
      <template #header>
        {{ t('schedule_for_item', { item: item.name }) }}
      </template>
      <WarrantySyncSchedule
        ref="warrantySyncScheduleRef"
        :default-data="defaultSchedule"
        :update-fn="handleScheduleToggle"
        @current-editing="currentEditing = $event"
        @submit="handleScheduleSubmit"
      />
      <template #actions="{ hide, submit }">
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
import WarrantySyncSchedule from './warranty-sync-schedule.vue'

defineOptions({
  name: 'WarrantySyncScheduleDrawer',
})

const props = defineProps({
  item: { type: Object, required: true },
  updateFn: { type: Function, default: undefined },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const warrantySyncScheduleRef = ref(null)
const isDrawerOpen = ref(false)
const processing = ref(false)
const currentEditing = ref(false)

const defaultSchedule = computed(() => {
  return {
    ...props.item,
    syncSchedule: {
      timeIntervalUnit: 'once',
      monthlyScheduleType: 'date',
      ...(props.item.syncSchedule || {}),
    },
  }
})

const triggerSchedule = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleUpdateSchedule = () => {
  warrantySyncScheduleRef.value?.submit()
}

const handleScheduleToggle = (data) => {
  props.updateFn(data).then(() => {
    setTimeout(() => {
      cancelAction()
      emit('refresh')
    }, 400)
  })
}

const handleScheduleSubmit = (data) => {
  props.updateFn(data).then(() => {
    cancelAction()
    emit('refresh')
  })
}
</script>

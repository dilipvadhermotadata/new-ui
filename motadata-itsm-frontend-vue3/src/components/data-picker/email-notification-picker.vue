<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :model-value="modelValue"
    :searchable="searchable"
    :unassigned-value="unassignedValue"
    @change="emit('change', $event)"
    @update:modelValue="emit('update:modelValue', $event)"
    @selected="handleSelected"
  >
    <template v-for="(_, name) in $slots" :key="name" v-slot:[name]="slotData">
      <slot :name="name" v-bind="slotData || {}" />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  getNotificationsApi,
  getNotificationApi,
} from '@/modules/email-notification/email-notification-api'

defineOptions({
  name: 'EmailNotificationPicker',
  inheritAttrs: false,
})

const props = defineProps({
  searchable: { type: Boolean, default: true },
  modelValue: [String, Number, Object, Array],
  moduleName: { type: String, required: true },
  serviceCatalogId: { type: [Number, String], default: undefined },
})

const emit = defineEmits(['change', 'update:modelValue', 'selected'])

const unassignedValue = ref(null)
const loadedEmailNotification = ref([])

const options = computed(() => loadedEmailNotification.value)

onMounted(async () => {
  try {
    const additionalParams = props.serviceCatalogId ? { refId: props.serviceCatalogId } : {}
    const { items } = await getNotificationsApi(
      { moduleName: props.moduleName },
      undefined,
      undefined,
      additionalParams
    )
    loadedEmailNotification.value = items
      .filter(({ enabled }) => enabled)
      .map((t) => ({
        ...t,
        text: t.name,
        key: t.id,
      }))
  } catch (err) {
    console.error('Error loading email notifications:', err)
  }
})

const handleSelected = async (event) => {
  const { moduleName = props.modelValue, id } = event
  const notificationData = await getNotificationApi(moduleName, id)
  emit('selected', notificationData)
}
</script>

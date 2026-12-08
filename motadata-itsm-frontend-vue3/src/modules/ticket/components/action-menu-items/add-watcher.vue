<template>
  <FlotoDrawerForm
    :open="show"
    @show="onDrawerShow"
    @submit="handleFormSubmit"
    @cancel="$emit('update:show', false)"
  >
    <template v-slot:header>
      {{ t('add_watcher') }}
    </template>
    <!-- <template v-slot:header>
        {{ t('watcher Properly formatted text is required for this content.watcher') }}
      </template> -->
    <WatcherForm v-model="formData" />
    <template v-slot:actions="{ hide, submit }">
      <MButton id="save-btn" :loading="processing" @click="submit">{{ t('save') }}</MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref } from 'vue'
import WatcherForm from '@/components/watcher/watcher-form.vue'
import { getWatcherApi, updateWatcherApi } from '../../ticket-api'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  show: { type: Boolean, required: true },
})

const processing = ref(false)
const formData = ref({})

const emit = defineEmits(['update:show', 'saved'])

const { t } = useI18n()

const getWatcher = async () => {
  const data = await getWatcherApi(props.moduleName, props.resourceId)
  formData.value = data
  return data
}

const onDrawerShow = async () => {
  await getWatcher()
}

const handleFormSubmit = async () => {
  processing.value = true
  try {
    const updatedWatcher = await updateWatcherApi(props.moduleName, {
      ...formData.value,
      id: props.resourceId,
    })
    emit('update:show', false)
    emit('saved', updatedWatcher)
  } finally {
    processing.value = false
  }
}
</script>

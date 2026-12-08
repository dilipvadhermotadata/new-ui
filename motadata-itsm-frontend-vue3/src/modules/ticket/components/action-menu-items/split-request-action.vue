<template>
  <FlotoDrawerForm
    :open="show"
    width="65%"
    @show="onDrawerShow"
    @cancel="cancelAction"
    @submit="handleFormSubmitted"
  >
    <template v-slot:header>
      {{ `${t('split_request')}: ${resource.name}` }}
    </template>
    <TicketForm
      v-if="creatingResource"
      ref="formRef"
      :value="creatingResource"
      :module-name="moduleName"
      :with-submit="false"
      :avoid-default-value="true"
      @reset-form="handleResetForm"
      @templateSelected="handleTemplateSelected"
      @change="handleChangeCreatingResource"
    />
    <template v-slot:actions="{ hide, submit }">
      <MButton id="create-btn" :loading="creatingRequest" @click="submit">
        {{ t('create') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { createSplitRequestApi } from '@/modules/ticket/ticket-api'
import TicketForm from '@/modules/ticket/components/ticket-form.vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'

const props = defineProps({
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  show: { type: Boolean, required: true },
})

const emit = defineEmits(['update:show'])

const { t } = useI18n()
const { getModuleRoute } = useModulesStore()

const router = useRouter()
const formRef = ref(null)
const processing = ref(false)
const creatingResource = ref(undefined)
const creatingRequest = ref(false)
const defaultData = ref(undefined)

const setDefaultData = (resource) => {
  const data = {
    ...resource,
    requester: resource.requester,
    templateId: 0,
    id: 0,
  }

  creatingResource.value = data
  defaultData.value = data
}

watch(
  () => props.show,
  (newValue) => {
    if (newValue && props.resource) {
      setDefaultData(props.resource)
    }
  }
)

watch(
  () => props.resource,
  (newValue) => {
    if (newValue && props.show) {
      setDefaultData(newValue)
    }
  },
  { deep: true }
)

const handleResetForm = () => {
  if (props.resource) {
    setDefaultData(props.resource)
  }
}

const handleTemplateSelected = (template) => {
  if (!Object.keys(template).length) {
    creatingResource.value = { ...defaultData.value }
  }
}

const handleChangeCreatingResource = (data) => {
  creatingResource.value = {
    ...creatingResource.value,
    ...data,
  }
}

const cancelAction = () => {
  emit('update:show', false)
  creatingResource.value = undefined
  defaultData.value = undefined
}

const onDrawerShow = () => {
  // Initialize data when drawer opens
  if (props.resource) {
    setDefaultData(props.resource)
  }
}

const handleFormSubmitted = () => {
  creatingRequest.value = true
  createSplitRequestApi(props.moduleName, creatingResource.value, props.resource.id)
    .then((data) => {
      emit('update:show', false)
      router.push(
        getModuleRoute('ticket', 'view', {
          params: { id: data.id, ticketType: props.moduleName },
        })
      )
    })
    .finally(() => {
      creatingRequest.value = false
    })
}
</script>

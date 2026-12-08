<template>
  <a @click="trigger">
    <slot>
      <MButton variant="primary">
        {{ t('renew_contract') }}
      </MButton>
    </slot>

    <FlotoDrawer ref="drawer" :open="isDrawerOpen" @hide="hideAction">
      <template #title>
        {{ t('renewal_of_contract', { contract: contract.name }) }}:
        {{ contract.displayName }}
      </template>

      <ContractForm ref="formRef" :value="formData" :with-submit="false" @submit="handleSubmit" />

      <template #actions="{ hide }">
        <div class="inline-flex justify-end">
          <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
            {{ t('save') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </div>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import Pick from 'lodash/pick'
import CloneDeep from 'lodash/cloneDeep'
import { renewContractApi } from '../contracts-api'
import ContractForm from './contract-form.vue'
import { useI18n } from '@/composables/useI18n'

// Props
const props = defineProps({
  contract: {
    type: Object,
    required: true,
  },
})

const { t, tc } = useI18n()

// Emits
const emit = defineEmits(['refresh'])

// Refs
const isDrawerOpen = ref(false)
const formData = ref({})
const processing = ref(false)
const formRef = ref(null)

// Methods
function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)

  const requestData = CloneDeep(props.contract)
  formData.value = Pick(requestData, [
    'id',
    'displayName',
    'contractTypeId',
    'parentId',
    'vendorId',
    'departmentId',
    'technicianId',
    'description',
    'fieldValueDetails',
  ])
}

function hideAction() {
  isDrawerOpen.value = false
}

function submitForm() {
  formRef.value?.submit()
}

function handleSubmit() {
  processing.value = true
  renewContractApi(formData.value, props.contract.id)
    .then(() => {
      isDrawerOpen.value = false
      processing.value = false
      emit('refresh')
    })
    .catch(() => {
      processing.value = false
    })
}
</script>

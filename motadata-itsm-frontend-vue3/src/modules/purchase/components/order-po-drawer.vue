<template>
  <FlotoDrawerForm ref="drawer" :open="show" @cancel="cancelAction" @submit="handleSubmit">
    <template v-slot:header> {{ t('order_po') }} </template>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          :label="`${t('order_date')}`"
          rules="required|nonzero"
          v-model="formData.orderDate"
        >
          <FlotoDatePicker
            v-model="formData.orderDate"
            :max-date="purchase.requiredByTime"
            :show-time="false"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <FlotoFormItem
      v-model="formData.comments"
      rules="description"
      :label="`${tc('comment', 2)}`"
      :rows="3"
      :placeholder="tc('comment', 2)"
      type="textarea"
    />
    <MRow class="my-3">
      <MCol>
        <MCheckbox v-model:checked="notify">
          {{ __tc('notify_vendor') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <template v-if="notify">
      <FlotoFormItem
        rules="required"
        :label="`${t('send_to')}`"
        v-model="formData.manualNotification.emailIds"
      >
        <FlotoTagsPicker v-model="formData.manualNotification.emailIds" type="email" />
      </FlotoFormItem>
      <FlotoFormItem
        v-model="formData.manualNotification.subject"
        :placeholder="t('subject')"
        :label="t('subject')"
        rules="required"
      />
      <FlotoFormItem v-model="formData.manualNotification.resourceAsAttachment">
        <MCheckbox v-model:checked="formData.manualNotification.resourceAsAttachment">
          {{ `${t('add_po_as_attachment')}` }}
        </MCheckbox>
      </FlotoFormItem>
      <FlotoFormItem
        :label="`${t('email_content')}`"
        rules="required_html"
        v-model="formData.manualNotification.emailContent"
      >
        <div class="inline-block w-full">
          <FlotoRichEditor
            ref="emailContent"
            v-model="formData.manualNotification.emailContent"
            :min-rows="5"
            :max-height="200"
            :affix-toolbar="false"
            :placeholder="`${t('email_content')}`"
            :disallowed-extensions="['video']"
          />
        </div>
      </FlotoFormItem>
      <FlotoFormItem
        :label="tc('attachment', 2)"
        v-model="formData.manualNotification.fileAttachments"
      >
        <FlotoAttachment v-model="formData.manualNotification.fileAttachments" />
      </FlotoFormItem>
    </template>
    <template v-slot:actions="{ submit, hide, processing }">
      <MButton :loading="processing" @click="submit">
        {{ t('save') }}
      </MButton>
      <MButton variant="default" class="ml-2" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>
<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { createOrderPOApi } from '../purchase-api'
import { useI18n } from '@/composables/useI18n'

const emit = defineEmits(['update:show', 'refresh'])
const props = defineProps({
  purchase: { type: Object, required: true },
  show: { type: Boolean, default: false },
})

const { t, tc, __tc } = useI18n()

const formData = ref({
  manualNotification: {},
})
const notify = ref(true)

const vendorEmail = computed(() => {
  if (props.purchase.vendorId && props.purchase.vendorInfo) {
    return props.purchase.vendorInfo.email
  }
  return undefined
})

function initializeDefaults() {
  formData.value = {
    ...formData.value,
    manualNotification: {
      subject: `${props.purchase?.name || ''}: ${props.purchase?.displayName || ''}`.replace(
        /^:\s*/,
        ''
      ),
      emailIds: [vendorEmail.value].filter(Boolean),
      resourceAsAttachment: true,
    },
  }
  notify.value = true
}

watch(
  () => props.show,
  (isOpen) => {
    if (isOpen) {
      initializeDefaults()
    }
  }
)

watch(notify, (newValue) => {
  if (newValue) {
    initializeDefaults()
  } else {
    formData.value = {
      ...formData.value,
      manualNotification: {},
    }
  }
})

// Keep defaults in sync if purchase changes while the drawer is open and notify is enabled
watch(
  () => props.purchase,
  () => {
    if (props.show && notify.value) {
      initializeDefaults()
    }
  },
  { deep: true }
)

onMounted(() => {
  if (props.show) {
    initializeDefaults()
  }
})

function handleReset() {
  formData.value = {
    manualNotification: {},
  }
  notify.value = true
}

function cancelAction() {
  emit('update:show', false)
  handleReset()
}

function handleSubmit() {
  const requestedData = { ...formData.value }
  if (!Object.keys(formData.value.manualNotification || {}).length) {
    delete requestedData.manualNotification
  }
  return createOrderPOApi(requestedData, props.purchase.id).then(() => {
    emit('update:show', false)
    handleReset()
    emit('refresh')
  })
}
</script>

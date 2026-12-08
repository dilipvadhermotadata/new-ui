<template>
  <MPopover
    v-if="mode === 'outgoing'"
    v-model:open="popoverOpen"
    placement="bottomRight"
    :overlay-style="{ width: '320px' }"
    trigger="click"
  >
    <template #trigger>
      <MButton variant="default" :loading="processing">
        {{ t('test_connection') }}
      </MButton>
    </template>
    <template #content>
      <div class="p-3">
        <FlotoForm @submit="handleTestOutgoing">
          <FlotoFormItem
            id="test-mail-address"
            :label="t('email')"
            rules="required|email"
            v-model="mailAddress"
            :validation-label="t('email')"
          >
            <MInput v-model:value="mailAddress" auto-focus :placeholder="t('email')" />
          </FlotoFormItem>
          <template #submit>
            <div class="flex justify-end gap-2 mt-2">
              <MButton type="submit" variant="primary" size="small" :loading="processing">
                {{ t('test_connection') }}
              </MButton>
              <MButton type="button" variant="default" size="small" @click="closePopover">
                {{ t('cancel') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
    </template>
  </MPopover>

  <MButton
    v-else
    variant="default"
    size="small"
    class="!text-xs"
    :loading="processing"
    @click="handleTestIncoming"
  >
    {{ t('test_connection') }}
  </MButton>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  testOutgoingEmailConfigApi,
  testIncomingEmailConfigApi,
} from '@modules/it-infrastructure/it-infrastructure-api'

defineOptions({ name: 'EmailTestConnectionButton' })

const props = defineProps({
  mode: {
    type: String,
    default: 'outgoing', // outgoing | incoming
  },
  configId: {
    type: [Number, String],
    required: true,
  },
})

const { t } = useI18n()
const processing = ref(false)
const popoverOpen = ref(false)
const mailAddress = ref('')

const closePopover = () => {
  popoverOpen.value = false
}

const handleTestOutgoing = async () => {
  try {
    processing.value = true
    await testOutgoingEmailConfigApi({
      id: props.configId,
      mailAddress: mailAddress.value.trim(),
    })
    closePopover()
  } finally {
    processing.value = false
  }
}

const handleTestIncoming = async () => {
  try {
    processing.value = true
    await testIncomingEmailConfigApi({
      id: props.configId,
    })
  } finally {
    processing.value = false
  }
}
</script>

<style scoped>
.ant-popover-inner {
  padding: 0;
}
</style>

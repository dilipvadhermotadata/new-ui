<template>
  <MPopover
    v-if="isOutgoingEmailTestConnection"
    v-model:open="popoverOpen"
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
  >
    <template v-slot:trigger>
      <MButton
        id="test-connection-btn"
        class="ant-btn-primary ant-btn.button-primary-alt"
        variant="primary-alt"
      >
        <span style="margin-top: 1px">
          {{ t('test_connection') }}
        </span>
      </MButton>
    </template>
    <template v-slot:content>
      <FlotoForm @submit="testOutgoingEmailConnection">
        <FlotoFormItem
          id="mailAddress-input"
          :label="t('email')"
          :model-value="formData.mailAddress"
          rules="required|email"
        >
          <MInput v-model="formData.mailAddress" auto-focus :placeholder="t('email')" />
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="text-right">
            <MButton id="test-btn" type="submit" class="mx-1" :loading="testConnectionProcessing">
              {{ tc('test') }}
            </MButton>
            <MButton variant="default" @click="hideMenu">
              {{ t('cancel') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
  <div v-else>
    <slot name="test-connection-btn">
      <MButton
        id="test-connection-btn"
        class="ant-btn-primary ant-btn.button-primary-alt"
        variant="primary-alt"
        :loading="testConnectionProcessing"
        @click="testIncomingEmailConnection"
      >
        <span style="margin-top: 1px">
          {{ t('test_connection') }}
        </span>
      </MButton>
    </slot>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { testOutgoingEmailConfigApi, testIncomingEmailConfigApi } from '../it-infrastructure-api'

defineOptions({ name: 'TestConnectionBtn' })

const props = defineProps({
  item: { type: Object, required: true },
  isOutgoingEmailTestConnection: { type: Boolean, default: false },
})

const emit = defineEmits(['hide', 'test-result'])

const { t, tc } = useI18n()

const popoverOpen = ref(false)
const testConnectionProcessing = ref(false)
const formData = reactive({})

function testOutgoingEmailConnection() {
  testConnectionProcessing.value = true
  return testOutgoingEmailConfigApi({
    id: props.item.id,
    mailAddress: formData.mailAddress,
  })
    .then((data) => emit('test-result', data))
    .catch((data) => emit('test-result', data))
    .finally(() => {
      testConnectionProcessing.value = false
      hideMenu()
    })
}

function testIncomingEmailConnection() {
  testConnectionProcessing.value = true
  return testIncomingEmailConfigApi({
    id: props.item.id,
  })
    .then((data) => emit('test-result', data))
    .catch((data) => emit('test-result', data))
    .finally(() => (testConnectionProcessing.value = false))
}

function hideMenu() {
  popoverOpen.value = false
  emit('hide')
}
</script>

<style lang="less" scoped>
.ant-btn.button-primary-alt {
  background: var(--neutral-lightest);
}

.ant-btn-primary {
  color: var(--primary-alt);
  background: var(--primary-button-bg);
  border-color: var(--primary-button-bg);

  &:hover {
    color: var(--neutral-lightest);
    background: var(--primary-button-bg);
  }
}
</style>

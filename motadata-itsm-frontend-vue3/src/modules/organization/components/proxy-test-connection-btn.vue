<template>
  <MPopover
    ref="popover"
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    v-model:open="isPopoverOpen"
  >
    <template v-slot:trigger>
      <MButton
        id="test-connection-btn"
        class="ant-btn-primary ant-btn.button-primary-alt"
        variant="primary-alt"
        v-bind="$attrs"
      >
        <span style="margin-top: 1px">
          {{ t('test_connection') }}
        </span>
      </MButton>
    </template>
    <template #content>
      <FlotoForm @submit="handleTestConnection">
        <FlotoFormItem
          id="test-url-input"
          v-model="formData.testUrl"
          :label="t('url')"
          auto-focus
          :placeholder="t('url')"
          rules="required|url"
        />
        <template v-slot:submit>
          <div class="text-right">
            <MButton id="test-btn" type="submit" class="mx-1" :loading="testConnectionProcessing">
              {{ tc('test') }}
            </MButton>
            <MButton variant="default" type="button" @click="hideMenu">
              {{ t('cancel') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { testProxyServerConfigApi } from '@modules/patch-management/patch-management-api'

defineOptions({
  name: 'ProxyTestConnectionBtn',
  inheritAttrs: false,
})

const props = defineProps({
  item: { type: Object, required: true },
  validate: { type: Function, default: () => Promise.resolve(true) },
})

const emit = defineEmits(['hide'])

const { t, tc } = useI18n()
const { successNotification, errorNotification } = useNotifications()

const popover = ref(null)
const isPopoverOpen = ref(false)
const testConnectionProcessing = ref(false)
const formData = reactive({
  testUrl: '',
})

function handleTestConnection() {
  props.validate().then((isValid) => {
    if (isValid) {
      testProxyServerConnection()
    }
  })
}

function testProxyServerConnection() {
  testConnectionProcessing.value = true
  const payload = {
    ...props.item,
    testUrl: formData.testUrl,
  }
  return testProxyServerConfigApi(payload)
    .then((response) => {
      if (response) {
        successNotification({
          message: t('connection_success'),
          description: tc('connection_succeeded'),
        })
      }
    })
    .catch((e) => {
      errorNotification({
        message: t('connection_failure'),
        description: ((e.response || {}).data || {}).userMessage || tc('connection_failed'),
      })
    })
    .finally(() => {
      testConnectionProcessing.value = false
      hideMenu()
    })
}

function hideMenu() {
  formData.testUrl = ''
  emit('hide')
  isPopoverOpen.value = false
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

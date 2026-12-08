<template>
  <FlotoDrawer :open="open" @hide="$emit('close')">
    <template #title>
      <div class="flex flex-col">
        {{ isEdit ? t('edit_provider') : t('add_provider') }}
      </div>
    </template>

    <template #trigger>
      <span />
    </template>

    <FlotoForm ref="formRef" class="h-full flex flex-col" @submit="handleSubmit">
      <div class="flex-1 overflow-y-auto">
        <FlotoFormItem
          v-model="formData.name"
          :label="t('name')"
          rules="required"
          :placeholder="t('enter_name')"
        />

        <FlotoFormItem
          v-model="formData.description"
          :label="t('description')"
          type="textarea"
          :placeholder="t('enter_description')"
          :rows="3"
        />

        <FlotoFormItem v-model="formData.provider" :label="t('provider')" rules="required">
          <MSelect
            v-model:value="formData.provider"
            :placeholder="t('select')"
            :disabled="isEdit"
            class="w-full"
          >
            <MSelectOption value="docusign" :label="t('docusign')">{{
              t('docusign')
            }}</MSelectOption>
          </MSelect>
        </FlotoFormItem>

        <FlotoFormItem
          v-model="formData.userId"
          :label="t('user_id')"
          rules="required"
          type="text"
          autocomplete="off"
          :placeholder="t('select_user_id')"
        />

        <FlotoFormItem
          v-model="formData.apiAccountId"
          :label="t('api_account_id')"
          rules="required"
          autocomplete="off"
          :placeholder="t('api_acc_id')"
        />

        <PasswordInput
          v-model="formData.integrationKey"
          :label="t('integration_key')"
          :validation-label="t('integration_key')"
          rules="required"
          autocomplete="new-password"
          :placeholder="t('integration_key')"
        />

        <FlotoFormItem
          v-model="formData.rsaPrivateKey"
          :label="t('rsa_private_key')"
          :validation-label="t('rsa_private_key')"
          rules="required"
        >
          <div class="relative" :class="{ 'rsa-masked': !rsaKeyVisible }">
            <MInput
              v-model="rsaKeyValue"
              class="!pr-9"
              type="textarea"
              :rows="4"
              :placeholder="t('paste_your_private_key')"
            />
            <span
              class="absolute top-2 right-2.5 z-[1] flex items-center justify-center w-6 h-6 cursor-pointer"
              @click="rsaKeyVisible = !rsaKeyVisible"
            >
              <MIcon
                :name="rsaKeyVisible ? 'eye-slash' : 'eye'"
                size="lg"
                class="text-neutral-light"
              />
            </span>
          </div>
        </FlotoFormItem>

        <PasswordInput
          v-model="formData.hmacSecret"
          :label="t('hmac_secret')"
          :validation-label="t('hmac_secret')"
          autocomplete="new-password"
          :placeholder="t('hmac_secret')"
        />
      </div>
      <template #submit>
        <span />
      </template>
    </FlotoForm>

    <template #actions="{ hide }">
      <div class="flex items-center justify-end w-full gap-2">
        <MButton type="primary" class="px-8" :loading="loading" @click="triggerSubmit">
          {{ t('save') }}
        </MButton>
        <MButton
          variant="default"
          @click="
            () => {
              $emit('close')
              hide()
            }
          "
        >
          {{ t('cancel') }}
        </MButton>
      </div>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import PasswordInput from '@/components/password-input.vue'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'

const props = defineProps({
  open: { type: Boolean, default: false },
  editItem: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'save'])

const { t } = useI18n()
const formRef = ref(null)
const rsaKeyVisible = ref(false)

const formData = ref({
  name: '',
  description: '',
  provider: 'docusign',
  userId: '',
  apiAccountId: '',
  integrationKey: '',
  rsaPrivateKey: '',
  hmacSecret: '',
})

const isEdit = computed(() => !!(props.editItem && props.editItem.id))

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      if (props.editItem) {
        formData.value = { ...props.editItem }
      } else {
        formData.value = {
          name: '',
          description: '',
          provider: 'docusign',
          userId: '',
          apiAccountId: '',
          integrationKey: '',
          rsaPrivateKey: '',
          hmacSecret: '',
        }
      }
    }
  }
)

const rsaKeyValue = computed({
  get() {
    return getDecryptedPassword(formData.value.rsaPrivateKey)
  },
  set(v) {
    formData.value.rsaPrivateKey = getEncryptedPassword(v)
  },
})

const triggerSubmit = () => {
  formRef.value.submit()
}

const handleSubmit = () => {
  emit('save', formData.value)
}
</script>

<style scoped>
.rsa-masked :deep(textarea) {
  -webkit-text-security: disc;
}
</style>

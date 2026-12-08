<template>
  <FlotoDrawer :open="open" @hide="$emit('close')">
    <template #title>
      {{ t('edit_module', { module: t('image_singular') }) }}
    </template>

    <template #trigger>
      <span />
    </template>

    <FlotoForm ref="formRef" class="h-full flex flex-col" @submit="handleSubmit">
      <div class="flex-1 overflow-y-auto">
        <FlotoFormItem
          v-model="formData.displayName"
          :label="t('image_name')"
          rules="required"
          :placeholder="t('enter_name')"
        />

        <FlotoFormItem v-model="formData.pollerId" :label="t('poller')">
          <PollerConfigPicker v-model="formData.pollerId" disabled />
        </FlotoFormItem>

        <FlotoFormItem v-model="formData.imagePath" :label="t('image_storage_path')" disabled />

        <FlotoFormItem v-model="formData.pathType" :label="t('path_type')">
          <MRadioGroup v-model="formData.pathType" as-button disabled :options="pathTypeOptions" />
        </FlotoFormItem>

        <template v-if="isPrivatePath">
          <FlotoFormItem
            v-model="formData.sharedDriveUsername"
            :label="t('domain_username')"
            rules="required"
            :placeholder="t('domain_username_placeholder')"
          />

          <PasswordInput
            v-model="formData.sharedDrivePassword"
            :label="t('password')"
            :validation-label="t('password')"
            rules="required"
            :placeholder="t('enter_password')"
            :enabled-encryption="false"
          />
        </template>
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
          variant="neutral-lighter"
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
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'ImageEditDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  editItem: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'save'])

const { t } = useI18n()
const formRef = ref(null)

const formData = ref({
  id: undefined,
  displayName: '',
  imagePath: '',
  pathType: 'public',
  pollerId: undefined,
  sharedDriveUsername: '',
  sharedDrivePassword: '',
})

const isPrivatePath = computed(() => formData.value.pathType === 'private')

const pathTypeOptions = computed(() => [
  { text: t('public'), key: 'public', value: 'public' },
  { text: t('private'), key: 'private', value: 'private' },
])

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen && props.editItem) {
      // Password is never returned by the server and must be re-entered on every edit.
      formData.value = { ...props.editItem, sharedDrivePassword: '' }
    }
  }
)

const triggerSubmit = () => {
  formRef.value.submit()
}

const handleSubmit = () => {
  emit('save', formData.value)
}
</script>

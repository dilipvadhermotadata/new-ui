<template>
  <FlotoFixedView>
    <div class="flex h-full">
      <!-- Main content -->
      <div class="flex-1 flex flex-col min-h-0">
        <!-- Header -->
        <div class="shrink-0 p-4 pb-2">
          <h5 class="text-regular font-semibold m-0">
            {{ t('add_module', { module: t('image_singular') }) }}
          </h5>
          <p class="text-neutral-darker text-sm mt-1">
            {{ t('add_image_description') }}
          </p>
        </div>
        <MDivider class="!mx-0 !my-1" />

        <!-- Form -->
        <div class="flex-1 overflow-y-auto">
          <FlotoScrollView class="h-full">
            <div class="px-4">
              <FlotoForm ref="formRef" @submit="onFormValid">
                <h6 class="text-regular font-semibold m-0 mb-2">
                  {{ t('image_details') }}
                </h6>
                <MRow :gutter="16">
                  <MCol :size="4">
                    <FlotoFormItem
                      v-model="formData.name"
                      :label="t('image_name')"
                      rules="required"
                      :placeholder="t('enter_name')"
                    />
                  </MCol>
                  <MCol :size="4">
                    <FlotoFormItem
                      v-model="formData.pollerId"
                      :label="t('poller')"
                      rules="required"
                    >
                      <PollerConfigPicker v-model="formData.pollerId" mandatory />
                    </FlotoFormItem>
                  </MCol>
                </MRow>

                <MDivider class="!mx-0 !my-2" />
                <h6 class="text-regular font-semibold m-0 mb-2">
                  {{ t('image_location') }}
                </h6>
                <MRow :gutter="16">
                  <MCol :size="4">
                    <FlotoFormItem
                      v-model="formData.imagePath"
                      rules="required"
                      :validation-label="t('image_storage_path')"
                      class="!mt-0.5"
                      :placeholder="t('storage_placeholder')"
                    >
                      <template #label>
                        <div class="flex !items-start">
                          <label class="mb-1" for="currentValue">
                            {{ t('image_storage_path') }}
                          </label>
                          <span class="required-form-item mt-1" />
                          <MTooltip>
                            <template #trigger>
                              <MIcon class="text-primary mx-2" name="info-circle" size="lg" />
                            </template>
                            {{ t('image_storage_path_info') }}
                          </MTooltip>
                        </div>
                      </template>
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="4">
                    <FlotoFormItem
                      v-model="formData.pathType"
                      :label="t('path_type')"
                      rules="required"
                    >
                      <MRadioGroup
                        v-model="formData.pathType"
                        as-button
                        :options="pathTypeOptions"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>

                <MRow v-if="isPrivatePath" :gutter="16">
                  <MCol :size="4">
                    <FlotoFormItem
                      v-model="formData.sharedDriveUsername"
                      rules="required"
                      :validation-label="t('domain_username')"
                      :placeholder="t('domain_username_placeholder')"
                    >
                      <template #label>
                        <div class="flex !items-start">
                          <label class="mb-1">{{ t('domain_username') }}</label>
                          <span class="required-form-item mt-1" />
                          <MTooltip>
                            <template #trigger>
                              <MIcon class="text-primary mx-2" name="info-circle" size="lg" />
                            </template>
                            {{ t('shared_drive_username_info') }}
                          </MTooltip>
                        </div>
                      </template>
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="4">
                    <PasswordInput
                      v-model="formData.sharedDrivePassword"
                      :label="t('password')"
                      :validation-label="t('password')"
                      rules="required"
                      :placeholder="t('enter_password')"
                      :enabled-encryption="false"
                    />
                  </MCol>
                </MRow>
                <template #submit><span /></template>
              </FlotoForm>
            </div>
          </FlotoScrollView>
        </div>

        <!-- Bottom buttons -->
        <div class="flex-shrink-0 border-t border-neutral-lighter px-4 py-3 flex justify-end">
          <MButton :loading="processing" class="mx-1" @click="handleSubmit">
            {{ t('add') }}
          </MButton>
          <FlotoLink :to="backRoute" as-button variant="default">{{ t('cancel') }}</FlotoLink>
        </div>
      </div>

      <!-- Right: Imaging Guidelines -->
      <ImagingGuidelines type="image" />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import PasswordInput from '@/components/password-input.vue'
import ImagingGuidelines from './imaging-guidelines.vue'

defineOptions({ name: 'ImageForm' })

const { t } = useI18n()
const { getModuleRoute } = useModules()

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const backRoute = computed(() => getModuleRoute('os-deployment', 'image-list'))

const formRef = ref(null)

const formData = reactive({
  name: props.defaultValue.name || '',
  imagePath: props.defaultValue.imagePath || '',
  pathType: props.defaultValue.pathType || 'public',
  pollerId: props.defaultValue.pollerId || undefined,
  sharedDriveUsername: props.defaultValue.sharedDriveUsername || '',
  sharedDrivePassword: '',
})

const isPrivatePath = computed(() => formData.pathType === 'private')

const pathTypeOptions = computed(() => [
  { text: t('public'), key: 'public', value: 'public' },
  { text: t('private'), key: 'private', value: 'private' },
])

function handleSubmit() {
  formRef.value?.submit()
}

function onFormValid() {
  const payload = { ...formData }
  if (!isPrivatePath.value) {
    payload.sharedDriveUsername = ''
    payload.sharedDrivePassword = ''
  }
  emit('submit', payload)
}
</script>

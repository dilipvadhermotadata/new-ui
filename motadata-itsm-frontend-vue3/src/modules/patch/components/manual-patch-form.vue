<template>
  <FlotoContentLoader :loading="false">
    <FlotoForm ref="formRef" @submit="handleFormSubmitted">
      <MRow :gutter="0">
        <MCol :size="12">
          <MRow :gutter="0" class="flex-1">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="title-input"
                    v-model="formValue.title"
                    auto-focus
                    :label="tc('title')"
                    :placeholder="tc('title')"
                    rules="required|short_text"
                  />
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="description-input"
                    v-model="formValue.description"
                    :label="tc('description')"
                    type="textarea"
                    :rows="2"
                  />
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.category"
                    id="category-picker"
                    :label="`${t('patch_category')}`"
                    rules="required"
                  >
                    <PatchCategoryPicker v-model="formValue.category" as-input />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.severity"
                    id="severity-picker"
                    :label="tc('severity')"
                    rules="required"
                  >
                    <PatchSeverityPicker v-model="formValue.severity" as-input />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="kbId-input"
                    v-model="formValue.kbId"
                    :label="tc('kb_number')"
                  />
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.releaseDate"
                    id="releaseDate-input"
                    :label="tc('release_date')"
                    rules="required|nonzero"
                  >
                    <FlotoDatePicker
                      v-model="formValue.releaseDate"
                      :max-date="Moment().valueOf()"
                      show-time
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.rebootBehaviour"
                    id="rebootBehaviour-picker"
                    :label="`${t('reboot_required')}`"
                    rules="required"
                  >
                    <FlotoDropdownPicker
                      v-model="formValue.rebootBehaviour"
                      as-input
                      class="w-full"
                      :placeholder="tc('select')"
                      :options="rebootBehaviourOptionsRef"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="supportUrl-input" :label="`${t('support_uninstallation')}`">
                    <MSwitch v-model="formValue.patchUnInstallationSupported" size="small" />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.arch"
                    id="arch-input"
                    :label="tc('architecture')"
                    rules="required"
                  >
                    <FlotoDropdownPicker
                      v-model="formValue.arch"
                      as-input
                      class="w-full"
                      :placeholder="tc('select')"
                      :options="patchArchitectureOptionsRef"
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.supportUrl"
                    id="supportUrl-input"
                    :label="`${t('reference_url')}`"
                    rules="ip_or_host"
                  />
                </MCol>
              </MRow>
            </MCol>

            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="os-application-ids-input" :label="`${tc('application', 2)}`">
                    <div
                      class="flex flex-1 flex-col min-h-0"
                      :style="{ height: `${applicationTableHeight}px` }"
                    >
                      <OsApplicationSelectionComponent
                        ref="osApplicationSelectionRef"
                        v-model="formValue.affectedProducts"
                        platform-name="windows"
                        scrollable
                        class="custom-line-heigth"
                        allow-product-type-filter
                        manual-patch
                      />
                    </div>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
      <MDivider class="mt-0" />
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'
import {
  patchArchitectureOptions,
  manualPatchplatform,
  rebootBehaviourOptions,
} from '@modules/patch/helpers/options-map'
import OsApplicationSelectionComponent from '@components/os-application-selection-component/os-application-selection-component.vue'
import { calculateTableHeight } from '@utils/table'

defineOptions({ name: 'ManualPatchForm' })

const props = defineProps({
  moduleName: { type: String, required: true },
  modelValue: { type: Object, default: () => ({}) },
  defaultValue: { type: Object, default: () => ({}) },
  withSubmit: { type: Boolean, default: true },
})

const emit = defineEmits(['submit', 'update:model-value'])
const formRef = ref(null)
const osApplicationSelectionRef = ref(null)
const { t, tc } = useI18n()

const patchArchitectureOptionsRef = ref(patchArchitectureOptions())
const rebootBehaviourOptionsRef = ref(rebootBehaviourOptions())

const manualPatch = ref(Object.assign({ ...props.defaultValue }, props.modelValue))

const formValue = computed({
  get() {
    return props.withSubmit ? manualPatch.value : props.modelValue
  },
  set(v) {
    if (props.withSubmit) manualPatch.value = v
    else emit('update:model-value', v)
  },
})

const applicationTableHeight = computed(() => {
  const length = (formValue.value.osApplicationIds || []).length
  return calculateTableHeight(length) + 100
})

function handleFormSubmitted() {
  emit('submit', formValue.value)
}

function submit() {
  formRef.value?.submit()
}

defineExpose({ submit })
</script>

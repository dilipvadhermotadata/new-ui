<template>
  <FlotoFixedView :gutter="0">
    <FlotoPageHeader
      use-divider
      class="px-4"
      :use-padding="false"
      :back-link="
        modules.getModuleRoute('asset-management', route.query.type, {
          query: {
            moduleName: route.query.moduleName,
            type: route.query.type,
          },
        })
      "
      :title="formData.id ? formData.name : t('create_value', { value: tc(route.query.type) })"
    >
      <template v-if="formData.id" v-slot:before-title>
        <img
          loading="lazy"
          v-if="formData.iconSrc"
          :src="formData.iconSrc"
          height="30"
          width="30"
          class="mr-2"
        />
        <CutomIcon
          v-else
          style="max-height: 20px"
          :name="iconName(formData)"
          size="sm"
          class="mr-2"
        />
      </template>
      <template v-slot:after-title>
        <MButton
          id="update-create-btn"
          class="mx-2"
          :loading="globalProcessing"
          @click="triggerSubmit"
        >
          {{ t(formData.id ? 'update' : 'create') }}
        </MButton>
        <FlotoLink
          id="cancel-btn"
          as-button
          variant="default"
          :to="
            modules.getModuleRoute('asset-management', route.query.type, {
              query: {
                moduleName: route.query.moduleName,
                type: route.query.type,
              },
            })
          "
        >
          {{ t('cancel') }}
        </FlotoLink>
      </template>
    </FlotoPageHeader>
    <div class="flex flex-col h-100 overflow-x-hidden">
      <FlotoScrollView>
        <MRow :gutter="0">
          <MCol auto-size class="px-4 !flex-none">
            <ImageSelector
              v-if="!formData.systemName"
              ref="imageSelector"
              :model-value="formData.iconSrc"
              @remove="handleRemoveImage"
            />
            <CutomIcon
              v-else
              style="width: 180px; height: 180px"
              :name="iconName(formData)"
              size="sm"
              class="mr-2"
            />
          </MCol>
          <MCol :size="6" class="px-4">
            <FlotoForm ref="basicForm" @submit="handleSubmit">
              <MRow :gutter="0">
                <MCol :size="12">
                  <MRow :gutter="0" class="flex-1">
                    <!-- form item start -->
                    <MCol :size="12">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="name"
                            v-model="formData.name"
                            :disabled="disabled"
                            :label="`${tc(route.query.type)}`"
                            rules="required|short_text"
                            :placeholder="`${tc(route.query.type)}`"
                          />
                        </MCol>
                      </MRow>
                    </MCol>
                    <!-- form item end -->
                    <!-- form item start -->
                    <!-- form item end -->
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            v-if="route.query.type === 'assettype'"
                            id="asset-prefix"
                            v-model="formData.assetTypePrefix"
                            :rules="{
                              min: 2,
                              max: 10,
                            }"
                            :label="t('asset_prefix')"
                            :placeholder="t('asset_prefix')"
                          />
                          <FlotoFormItem
                            v-if="route.query.type === 'citype'"
                            id="ci-prefix"
                            v-model="formData.ciTypePrefix"
                            :rules="{
                              min: 2,
                              max: 10,
                            }"
                            :label="t('ci_prefix')"
                            :placeholder="t('ci_prefix')"
                          />
                        </MCol>
                      </MRow>
                    </MCol>
                    <!-- form item start -->
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            v-if="route.query.type === 'assettype'"
                            id="barcode-prefix-input"
                            v-model="formData.barCodePrefix"
                            rules="min:2|max:4|short_text|alphanumeric"
                            :label="__t('barcode_prefix')"
                          >
                            <MInput
                              v-model="formData.barCodePrefix"
                              :placeholder="__t('barcode_prefix')"
                            />
                          </FlotoFormItem>
                        </MCol>
                      </MRow>
                    </MCol>
                    <MCol :size="6">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="unique-name-identifier"
                            v-model="formData.uniqueNameIdentifier"
                            rules="required|subject"
                            :label="__t('unique_name_identifier')"
                          >
                            <MInput
                              v-model="formData.uniqueNameIdentifier"
                              :placeholder="__t('unique_name_identifier')"
                              :disabled="Boolean(formData.id)"
                            />
                          </FlotoFormItem>
                        </MCol>
                      </MRow>
                    </MCol>
                    <!-- form item end -->
                    <!-- form item start -->
                    <MCol :size="12">
                      <MRow :gutter="0">
                        <MCol class="mx-2">
                          <FlotoFormItem
                            id="description"
                            v-model="formData.description"
                            :rows="4"
                            :label="`${t('description')}`"
                            :placeholder="t('description_instruction')"
                            rules="description"
                            type="textarea"
                          />
                        </MCol>
                      </MRow>
                    </MCol>
                    <!-- form item end -->
                  </MRow>
                </MCol>
              </MRow>

              <template v-slot:submit>
                <span />
              </template>
            </FlotoForm>
          </MCol>
          <MCol :size="12" class="my-2">
            <slot />
          </MCol>
        </MRow>
      </FlotoScrollView>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import CutomIcon from '@/components/custom-icon/custom-icon.vue'
import ImageSelector from '@/components/image-selector.vue'

defineOptions({ name: 'AssetTypeForm' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const { t, tc, __t } = useI18n()
const route = useRoute()
const modules = useModules()

const switchSize = 'small'

const basicForm = ref(null)
const imageSelector = ref(null)

const internalProcessing = ref(false)
const formData = reactive({
  ...props.defaultValue,
})

const globalProcessing = computed(() => {
  return props.processing || internalProcessing.value
})

watch(
  () => props.defaultValue,
  (newValue, prevValue) => {
    if (newValue !== prevValue) {
      Object.assign(formData, { ...newValue })
    }
  }
)

function iconName(item) {
  if (item.systemName) {
    const systemName = item.systemName.replace(/[() -]/g, '')
    return `${(systemName || '').split(' ').join('').toLowerCase() || ''}Icon`
  }
  return 'otherIcon'
}

function handleRemoveImage() {
  Object.assign(formData, {
    fileRefName: '',
    iconSrc: '',
  })
}

function triggerSubmit() {
  basicForm.value?.submit()
}

function handleSubmit() {
  internalProcessing.value = true
  if (imageSelector.value) {
    imageSelector.value
      .getFile()
      .then((image) => {
        const data = {
          ...formData,
          ...(image ? { fileRefName: image.refFileName } : {}),
        }
        if (route.query.parentId) {
          data.parentId = +route.query.parentId
        }
        emit('submit', data)
      })
      .finally(() => {
        nextTick(() => {
          internalProcessing.value = false
        })
      })
  } else {
    const data = {
      ...formData,
    }
    if (route.query.parentId) {
      data.parentId = +route.query.parentId
    }
    emit('submit', data)
    nextTick(() => {
      internalProcessing.value = false
    })
  }
}
</script>

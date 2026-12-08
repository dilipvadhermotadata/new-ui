<template>
  <AdminPage>
    <FlotoContentLoader :loading="loading">
      <MRow class="px-4 mb-4 chat-view">
        <MCol :md="9" :lg="8" :xxl="6" auto-size>
          <FlotoForm layout="vertical" @submit="handleSubmit">
            <FlotoFormItem :label="__t('allow_chat_support')">
              <MSwitch
                id="allow-chat-support"
                :checked="formData.enabled"
                :size="switchSize"
                @change="
                  (v) => {
                    formData.enabled = v
                  }
                "
              />
            </FlotoFormItem>
            <FlotoFormItem :label="__t('allow_collaboration_support')">
              <MSwitch
                id="allow-collaboration-support"
                :checked="formData.collaborationSupport"
                :size="switchSize"
                :disabled="!formData.enabled"
                @change="
                  (v) => {
                    formData.collaborationSupport = v
                  }
                "
              />
            </FlotoFormItem>
            <FlotoFormItem :label="__t('allow_requester_to_view_my_chat')">
              <MSwitch
                id="allow-requester-to-view-my-chat"
                :checked="formData.viewUserChatHistory"
                :size="switchSize"
                :disabled="!formData.enabled"
                @change="
                  (v) => {
                    formData.viewUserChatHistory = v
                  }
                "
              />
            </FlotoFormItem>
            <MDivider>
              {{ __t('support_engineers') }}
            </MDivider>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem id="technician-picker" :label="tc('technician')">
                  <FlotoTechnicianPicker
                    v-model="formData.userIds"
                    multiple
                    as-input
                    :disabled="!formData.enabled"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol :size="6">
                <FlotoFormItem id="technician-group-picker" :label="tc('technician_group')">
                  <FlotoTechnicianGroupPicker
                    v-model="formData.groupIds"
                    multiple
                    as-input
                    :disabled="!formData.enabled"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <FlotoFormItem :label="__t('first_name_only')">
              <MSwitch
                id="first-name-only"
                :checked="formData.userFirstNameOnly"
                :size="switchSize"
                :disabled="!formData.enabled"
                @change="
                  (v) => {
                    formData.userFirstNameOnly = v
                  }
                "
              />
            </FlotoFormItem>
            <MDivider />
            <FlotoFormItem
              id="welcome-message-input"
              v-model="formData.welcomeMessage"
              rules="required|subject"
              :label="__t('welcome_message')"
              :placeholder="__t('welcome_message')"
              :disabled="!formData.enabled"
            />
            <FlotoFormItem
              id="missed-message-input"
              v-model="formData.missedMessage"
              rules="required|subject"
              :label="__t('missed_message')"
              :placeholder="__t('missed_message')"
              :disabled="!formData.enabled"
            />
            <MRow>
              <MCol>
                <FlotoFormItem id="font-family-picker" :label="tc('font_family')">
                  <FontFamilyPicker
                    v-model="formData.fontFamily"
                    as-input
                    :disabled="!formData.enabled"
                    :style="`font-family: ${formData.fontFamily}`"
                  >
                    <template v-slot:menu-item="{ item: option, selectItem }">
                      <div
                        class="dropdown-item flex items-center"
                        href="javascript:;"
                        @click.stop="selectItem(option)"
                      >
                        <span
                          class="ml-2 text-ellipsis"
                          :style="`display: block; font-family:${option.key}`"
                        >
                          {{ option.text }}
                        </span>
                      </div>
                    </template>
                  </FontFamilyPicker>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  :model-value="formData.timeout"
                  :label="__t('timeout')"
                  :rules="{
                    required: true,
                    nonzero: true,
                    // eslint-disable-next-line
                    min_value: 30,
                    // eslint-disable-next-line
                    max_value: 900,
                  }"
                >
                  <MInputGroup compact class="input-group-container">
                    <div class="flex-1">
                      <MInputNumber
                        id="timeout-input"
                        v-model="formData.timeout"
                        :disabled="!formData.enabled"
                        :precision="0"
                      />
                    </div>
                    <div
                      class="px-2 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                      style="
                        display: inline-flex;
                        padding-left: 4px !important;
                        padding-right: 4px !important;
                      "
                    >
                      {{ tc('seconds') }}
                    </div>
                  </MInputGroup>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem id="chat-logo" :validation-label="tc('chat_logo_with_dimention')">
                  <template v-slot:label>
                    <div class="mb-1 flex">
                      <label>
                        {{ tc('chat_logo_with_dimention') }}
                      </label>
                      <MTooltip>
                        <template v-slot:trigger>
                          <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                        </template>
                        {{ tc('supported_file_format_list') }}
                      </MTooltip>
                    </div>
                  </template>
                  <FlotoAttachment
                    id="chat-logo-attachment"
                    v-model="formData.chatLogo"
                    upload-api="/api/internal/upload/file?event=image_upload&model=chat_config"
                    ignore-preference-validation
                    :max-files="1"
                    :allowed-extensions="['png', 'jpg', 'jpeg', 'gif']"
                    :button-text="tc('upload_chat_logo')"
                    @change="handleChangeImage($event, 'chatLogo')"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol v-if="(formData.chatLogo || []).length" :size="6">
                <FlotoFormItem :label="t('preview')">
                  <img loading="lazy" :src="formData.chatLogoSrc" style="max-height: 60px" />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  id="chat-favicon"
                  :validation-label="tc('chat_favion_with_dimention')"
                >
                  <template v-slot:label>
                    <div class="mb-1 flex">
                      <label>
                        {{ tc('chat_favion_with_dimention') }}
                      </label>
                      <MTooltip>
                        <template v-slot:trigger>
                          <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                        </template>
                        {{ tc('supported_file_format_list') }}
                      </MTooltip>
                    </div>
                  </template>
                  <FlotoAttachment
                    id="chat-favicon-attachment"
                    v-model="formData.chatFavicon"
                    ignore-preference-validation
                    upload-api="/api/internal/upload/file?event=image_upload&model=chat_config"
                    :max-files="1"
                    :allowed-extensions="['png', 'jpg', 'jpeg']"
                    :button-text="tc('upload_chat_favicon')"
                    @change="handleChangeImage($event, 'chatFavicon')"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol v-if="(formData.chatFavicon || []).length" :size="6">
                <FlotoFormItem :label="t('preview')">
                  <img loading="lazy" :src="formData.chatFaviconSrc" style="max-height: 30px" />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MDivider />
            <template v-slot:submit>
              <div class="flex justify-end">
                <MButton id="update-btn" type="submit" :loading="processing">
                  {{ t('update') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="getModuleRoute('admin')"
                  as-button
                  variant="default"
                >
                  {{ t('cancel') }}
                </FlotoLink>
              </div>
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  getChatConfigApi,
  updateChatConfigApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'
import { buildImageUrlFromRefFileName } from '@/data/attachment.js'
import FontFamilyPicker from '@/components/data-picker/font-family-picker.vue'
import Bus from '@/utils/emitter.js'

defineOptions({ name: 'ChatConfig' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})

// created logic
getChatConfigApi().then((data) => {
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateChatConfigApi(formData.value)
    .then((data) => {
      formData.value = data
      Bus.emit('chat_config_updated')
    })
    .finally(() => {
      processing.value = false
    })
}

function handleChangeImage(data, propKey) {
  if (data.length) {
    formData.value = {
      ...formData.value,
      [`${propKey}Src`]: buildImageUrlFromRefFileName(data[0].refFileName),
    }
  } else {
    formData.value = {
      ...formData.value,
      [`${propKey}Src`]: undefined,
    }
  }
}
</script>

<style lang="less" scoped>
.chat-view {
  :deep(.@{ant-prefix}-form-item-control-input) {
    min-height: 0 !important;
  }

  :deep(.@{ant-prefix}-form-item) {
    margin-bottom: 0px !important;
  }

  .input-group-container {
    top: 3px !important;
    display: flex !important;
    .@{ant-prefix}-input-number {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }
  }
}
</style>

<style lang="less">
.input-group-container {
  .duration-type {
    .@{ant-prefix}-select-selection {
      background-color: var(--neutral-lightest);
      color: var(--neutral);
    }
  }
}
</style>

<template>
  <MRow class="px-2 flex-1 mb-4" :gutter="0">
    <MCol :size="withSubmit ? 8 : 12">
      <FlotoForm :loading="processing" @submit="handleSubmit">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="helpdesk-name-input"
              v-model="data.name"
              :label="t('helpdesk_name')"
              :placeholder="t('helpdesk_name')"
              rules="required|max:80"
            />
          </MCol>
          <MCol v-if="withSubmit" :size="6">
            <FlotoFormItem
              id="technician-portal-title-input"
              v-model="data.technicianPortalTitle"
              :label="t('technician_portal_title')"
              :placeholder="t('technician_portal_title')"
              rules="required|max:40"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="support-portal-title-input"
              v-model="data.customerPortalTitle"
              :label="t('support_portal_title')"
              :placeholder="t('support_portal_title')"
              rules="required|max:40"
            />
          </MCol>
          <MCol v-if="withSubmit" :size="6">
            <FlotoFormItem
              id="login-screen-preference-picker"
              :label="tc('login_screen_preference')"
            >
              <FlotoDropdownPicker
                :model-value="data.loginScreenPreference"
                as-input
                :options="loginScreenPreferenceOptions"
                :allow-clear="false"
                @update:model-value="(val) => (data.loginScreenPreference = val)"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="support-email-input"
              v-model="data.email"
              :label="t('support_email')"
              :placeholder="t('support_email')"
              rules="email"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="contact-number-input"
              v-model="data.contactNumber"
              class="ltr-field"
              :label="t('support_contact_no')"
              :placeholder="t('support_contact_no')"
              rules="new_contact_number|max:50"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="guest-user-landing-page" :label="tc('landing_page_for_guest_users')">
              <MRadioGroup
                v-model="data.guestUserLandingPage"
                as-button
                :options="[
                  { text: tc('home_page'), value: 'home_page' },
                  { text: tc('login_page'), value: 'login_page' },
                ]"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="linkback-url-input"
              v-model="data.linkbackUrl"
              :label="tc('linkback_url')"
              :placeholder="tc('linkback_url')"
              rules="url"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="greeting-message-input" :label="tc('greeting_message')">
              <FlotoRichEditor
                ref="editorRef"
                v-model="data.greetingMessage"
                :max-height="200"
                :affix-toolbar="false"
                :placeholder="t('greeting_message')"
                :disallowed-extensions="[
                  'video',
                  'image',
                  'paragraph',
                  'font-family',
                  'bullet-list',
                  'ordered-list',
                  'table',
                  'link',
                ]"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MDivider />
        <MRow>
          <MCol v-if="withSubmit" :size="6">
            <FlotoFormItem
              id="technician-portal-logo-alignment"
              :label="t('technician_portal_logo_alignment')"
            >
              <MRadioGroup
                v-model="data.technicianPortalLogoAlignment"
                as-button
                :options="logoAlignmentOptions"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="support-portal-logo-alignment"
              :label="t('support_portal_logo_alignment')"
            >
              <MRadioGroup
                v-model="data.supportPortalLogoAlignment"
                as-button
                :options="logoAlignmentOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="brand-logo"
              :validation-label="
                t('brand_logo_for_better_resolution', {
                  size: '200px X 100px',
                })
              "
              rules="required"
              v-model="data.logo"
            >
              <template #label>
                <div class="mb-1 flex">
                  <label>
                    {{
                      t('brand_logo_for_better_resolution', {
                        size: '200px X 100px',
                      })
                    }}
                  </label>
                  <MTooltip>
                    <template #trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                    </template>
                    {{
                      t('supported_file_format_value', {
                        format: '.png, .jpg, .jpeg and .gif',
                      })
                    }}
                  </MTooltip>
                </div>
              </template>
              <FlotoAttachment
                v-model="data.logo"
                :max-files="1"
                :upload-api="imageUploadApi"
                :download-url="brandingDownloadUrl"
                ignore-preference-validation
                :allowed-extensions="['png', 'jpg', 'jpeg', 'gif']"
                :button-text="tc('upload_logo')"
                @change="handleChangeImage($event, 'logo')"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem :label="t('preview')">
              <img loading="lazy" :src="data.logoSrc" style="max-height: 60px" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="dark-theme-logo"
              :validation-label="
                t('dark_theme_logo_for_better_resolution', { size: '200px X 100px' })
              "
              rules="required"
              v-model="data.darkThemeLogo"
            >
              <template #label>
                <div class="mb-1 flex">
                  <label>
                    {{
                      t('dark_theme_logo_for_better_resolution', {
                        size: '200px X 100px',
                      })
                    }}
                  </label>
                  <MTooltip>
                    <template #trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                    </template>
                    {{
                      t('supported_file_format_value', {
                        format: '.png, .jpg, .jpeg and .gif',
                      })
                    }}
                  </MTooltip>
                </div>
              </template>
              <FlotoAttachment
                v-model="data.darkThemeLogo"
                :max-files="1"
                :upload-api="imageUploadApi"
                :download-url="brandingDownloadUrl"
                ignore-preference-validation
                :allowed-extensions="['png', 'jpg', 'jpeg', 'gif']"
                :button-text="tc('upload_dark_theme_logo')"
                @change="handleChangeImage($event, 'darkThemeLogo')"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem :label="t('preview')">
              <img loading="lazy" :src="data.darkThemeLogoSrc" style="max-height: 60px" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow class="mt-4">
          <MCol :size="6">
            <FlotoFormItem
              id="favicon"
              :validation-label="
                t('favicon_for_better_resolution', {
                  size: '16px X 16px',
                })
              "
              rules="required"
              v-model="data.favicon"
            >
              <template #label>
                <div class="mb-1 flex">
                  <label>
                    {{
                      t('favicon_for_better_resolution', {
                        size: '16px X 16px',
                      })
                    }}
                  </label>
                  <MTooltip>
                    <template #trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                    </template>
                    {{
                      t('supported_file_format_value', {
                        format: '.png, .jpg, .jpeg and .gif',
                      })
                    }}
                  </MTooltip>
                </div>
              </template>
              <FlotoAttachment
                v-model="data.favicon"
                :upload-api="imageUploadApi"
                :download-url="brandingDownloadUrl"
                :max-files="1"
                ignore-preference-validation
                :allowed-extensions="['png', 'jpg', 'jpeg']"
                :button-text="tc('upload_favicon')"
                @change="handleChangeImage($event, 'favicon')"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem :label="t('preview')">
              <img loading="lazy" :src="data.faviconSrc" style="max-height: 60px" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="support-portal-background"
              :validation-label="
                t('support_portal_banner_img_for_better_resolution', { size: '1920px X 550px' })
              "
            >
              <template #label>
                <div class="mb-1 flex">
                  <label>
                    {{
                      t('support_portal_banner_img_for_better_resolution', {
                        size: '1920px X 550px',
                      })
                    }}
                  </label>
                  <MTooltip>
                    <template #trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                    </template>
                    {{
                      t('supported_file_format_value', {
                        format: '.png, .jpg, .jpeg and .gif',
                      })
                    }}
                  </MTooltip>
                </div>
              </template>
              <FlotoAttachment
                v-model="data.supportPortalBackground"
                :max-files="1"
                :upload-api="imageUploadApi"
                ignore-preference-validation
                :allowed-extensions="['png', 'jpg', 'jpeg']"
                :button-text="t('upload_support_portal_banner_image')"
                @change="handleChangeImage($event, 'supportPortalBackground')"
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="data.supportPortalBackground" :size="6">
            <FlotoFormItem :label="t('preview')">
              <img loading="lazy" :src="data.supportPortalBackgroundSrc" style="max-height: 60px" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="withSubmit">
          <MCol :size="6">
            <FlotoFormItem
              id="product-setup-guide-background"
              :validation-label="
                t('product_setup_guide_img_for_better_resolution', { size: '500px X 950px' })
              "
            >
              <template #label>
                <div class="mb-1 flex">
                  <label>
                    {{
                      t('product_setup_guide_img_for_better_resolution', {
                        size: '500px X 950px',
                      })
                    }}
                  </label>
                  <MTooltip>
                    <template #trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                    </template>
                    {{
                      t('supported_file_format_value', {
                        format: '.png, .jpg, .jpeg and .gif',
                      })
                    }}
                  </MTooltip>
                </div>
              </template>
              <FlotoAttachment
                v-model="data.productSetupGuideBackground"
                :max-files="1"
                :upload-api="imageUploadApi"
                ignore-preference-validation
                :allowed-extensions="['png', 'jpg', 'jpeg']"
                :button-text="tc('upload_product_setup_guide_img')"
                @change="handleChangeImage($event, 'productSetupGuideBackground')"
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="data.productSetupGuideBackground" :size="6">
            <FlotoFormItem :label="t('preview')">
              <img
                loading="lazy"
                :src="data.productSetupGuideBackgroundSrc"
                style="max-height: 60px"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem id="helpViewEnable" :label="tc('enable_help')">
              <MSwitch
                :checked="data.helpViewEnable"
                size="small"
                class="mr-2"
                @change="handleHelpViewEnableChange"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-if="data.helpViewEnable">
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="helpViewIconForRequester"
                :validation-label="
                  t('help_view_icon_better_resolution', {
                    size: '16px X 16px',
                  })
                "
              >
                <template #label>
                  <div class="mb-1 flex">
                    <label>
                      {{
                        t('help_view_icon_better_resolution', {
                          size: '16px X 16px',
                        })
                      }}
                    </label>
                    <MTooltip>
                      <template #trigger>
                        <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                      </template>
                      {{
                        t('supported_file_format_value', {
                          format: '.png, .jpg, .jpeg and .gif',
                        })
                      }}
                    </MTooltip>
                  </div>
                </template>
                <FlotoAttachment
                  v-model="data.helpViewIconForRequester"
                  :max-files="1"
                  :upload-api="imageUploadApi"
                  ignore-preference-validation
                  :allowed-extensions="['png', 'jpg', 'jpeg', 'gif']"
                  :button-text="t('upload_help_view_icon_for_requester')"
                  @change="handleChangeImage($event, 'helpViewIconForRequester')"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem :label="t('preview')">
                <img
                  loading="lazy"
                  :src="data.helpViewIconForRequesterSrc"
                  style="max-height: 60px"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem id="helpViewType">
                <MRadioGroup
                  v-model="data.helpViewType"
                  as-button
                  :options="helpViewTypeOptions"
                  @change="handleHelpViewTypeChange"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="data.helpViewType === 'url'">
            <MCol :size="6">
              <FlotoFormItem
                id="helpViewUrlLink-input"
                v-model="data.helpViewUrlLink"
                :label="tc('url')"
                rules="required|url|max:255"
                as-input
              />
            </MCol>
          </MRow>
          <MRow v-if="data.helpViewType === 'attachment'">
            <MCol :size="6">
              <FlotoFormItem
                id="helpViewAttachment-input"
                :label="tc('attachment')"
                rules="required"
                v-model="data.helpViewAttachment"
              >
                <FlotoAttachment
                  v-model="data.helpViewAttachment"
                  :max-files="1"
                  :upload-api="attachmentUploadApi"
                  :show-upload-list="true"
                  use-public-api
                  ignore-preference-validation
                  :allowed-extensions="['pdf', 'doc', 'docx']"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </template>
        <template v-if="!isSupportPortalConfigDrawer">
          <MRow>
            <MCol>
              <FlotoFormItem
                id="helpViewEnableForTechnician"
                :label="tc('enable_help_for_technician_portal')"
              >
                <MSwitch
                  :checked="data.helpViewEnableForTechnician"
                  size="small"
                  class="mr-2"
                  @change="handleHelpViewEnableForTechnicianChange"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template v-if="data.helpViewEnableForTechnician">
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  id="helpViewIconForTechnician"
                  :validation-label="
                    t('help_view_icon_better_resolution', {
                      size: '16px X 16px',
                    })
                  "
                >
                  <template #label>
                    <div class="mb-1 flex">
                      <label>
                        {{
                          t('help_view_icon_better_resolution', {
                            size: '16px X 16px',
                          })
                        }}
                      </label>
                      <MTooltip>
                        <template #trigger>
                          <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                        </template>
                        {{
                          t('supported_file_format_value', {
                            format: '.png, .jpg, .jpeg and .gif',
                          })
                        }}
                      </MTooltip>
                    </div>
                  </template>
                  <FlotoAttachment
                    v-model="data.helpViewIconForTechnician"
                    :max-files="1"
                    :upload-api="imageUploadApi"
                    ignore-preference-validation
                    :allowed-extensions="['png', 'jpg', 'jpeg', 'gif']"
                    :button-text="tc('upload_help_view_icon_for_technician')"
                    @change="handleChangeImage($event, 'helpViewIconForTechnician')"
                  />
                </FlotoFormItem>
              </MCol>
              <MCol :size="6">
                <FlotoFormItem :label="t('preview')">
                  <img
                    loading="lazy"
                    :src="data.helpViewIconForTechnicianSrc"
                    style="max-height: 60px"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol>
                <FlotoFormItem id="helpViewTypeForTechnician">
                  <MRadioGroup
                    v-model="data.helpViewTypeForTechnician"
                    as-button
                    :options="helpViewTypeOptions"
                    @change="handleHelpViewTypeForTechnicianChange"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="data.helpViewTypeForTechnician === 'url'">
              <MCol :size="6">
                <FlotoFormItem
                  id="helpViewUrlLinkForTechnician-input"
                  v-model="data.helpViewUrlLinkForTechnician"
                  :label="tc('url')"
                  rules="required|url|max:255"
                  as-input
                />
              </MCol>
            </MRow>
            <MRow v-if="data.helpViewTypeForTechnician === 'attachment'">
              <MCol :size="6">
                <FlotoFormItem
                  id="helpViewAttachmentForTechnician-input"
                  :label="tc('attachment')"
                  rules="required"
                  v-model="data.helpViewAttachmentForTechnician"
                >
                  <FlotoAttachment
                    v-model="data.helpViewAttachmentForTechnician"
                    :upload-api="attachmentUploadApi"
                    :max-files="1"
                    :show-upload-list="true"
                    use-public-api
                    ignore-preference-validation
                    :allowed-extensions="['pdf', 'doc', 'docx']"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </template>
        </template>
        <MDivider v-if="withSubmit" />
        <template v-if="withSubmit" #submit>
          <div class="text-right">
            <MButton type="submit" class="mx-1">
              {{ tc('submit') }}
            </MButton>
            <FlotoLink id="cancel-btn" as-button variant="default" :to="getModuleRoute('admin')">
              {{ tc('cancel') }}
            </FlotoLink>
          </div>
        </template>
        <template v-else #submit>
          <span></span>
        </template>
      </FlotoForm>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import CloneDeep from 'lodash/cloneDeep'
import { buildImageUrlFromRefFileName } from '@data/attachment'
import { useBrandingComputed, useBrandingMethods } from '@/state/branding/helpers'

defineOptions({ name: 'BrandingDetails' })

const props = defineProps({
  withSubmit: { type: Boolean, default: true },
  modelValue: { type: Object, default: undefined },
  isSupportPortalConfigDrawer: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const { branding } = useBrandingComputed()
const { updateBranding, fetchBranding } = useBrandingMethods()
const { getModuleRoute } = useModules()

const attachmentUploadApi =
  '/api/internal/upload/file?event=document_attachment&model=branding&type=public_attachment'
const imageUploadApi = '/api/internal/upload/file?event=image_upload&model=branding'
// Branding assets render on the login screen, so they must download without a token.
const brandingDownloadUrl = (attachment) => `download/branding/file/${attachment.refFileName}`
const loginScreenPreferenceOptions = [
  { text: tc('single_login_screen'), key: 'single_login_screen' },
  { text: tc('separate_login_screen'), key: 'separate_login_screen' },
]

const processing = ref(false)
const formData = reactive({})

const data = computed({
  get() {
    if (props.withSubmit) {
      return formData
    }
    return props.modelValue
  },
  set(newData) {
    if (props.withSubmit) {
      Object.assign(formData, newData)
    } else {
      emit('update:modelValue', { ...props.modelValue, ...newData })
    }
  },
})

const logoAlignmentOptions = computed(() => [
  { text: tc('left'), value: 'left' },
  { text: tc('center'), value: 'center' },
  { text: tc('right'), value: 'right' },
])

const helpViewTypeOptions = computed(() => {
  return [
    { text: tc('url'), value: 'url' },
    { text: tc('attachment'), value: 'attachment' },
  ]
})

watch(
  () => branding,
  (newValue) => {
    if (props.withSubmit) {
      data.value = CloneDeep(newValue)
    }
  },
  { deep: true, immediate: true }
)

function handleSubmit() {
  processing.value = true
  updateBranding({
    payload: data.value,
    msg: t('branding_details'),
  }).finally(() => (processing.value = false))
}

function handleChangeImage(imageData, propKey) {
  // FlotoAttachment emits "change" before "update:modelValue" (_base-file-picker),
  // so write the new file array here too — otherwise the setter emits a fresh
  // object snapshotting the OLD file and the upload is lost (Bug 43066).
  data.value = {
    ...data.value,
    [propKey]: imageData,
    [`${propKey}Src`]: imageData.length
      ? buildImageUrlFromRefFileName(imageData[0].refFileName)
      : undefined,
  }
}

function handleHelpViewEnableChange(val) {
  data.value = {
    ...data.value,
    helpViewEnable: val,
    helpViewType: 'url',
    helpViewIconForRequester: [],
    helpViewAttachment: [],
    helpViewUrlLink: '',
  }
}

function handleHelpViewEnableForTechnicianChange(val) {
  data.value = {
    ...data.value,
    helpViewEnableForTechnician: val,
    helpViewTypeForTechnician: 'url',
    helpViewIconForTechnician: [],
    helpViewAttachmentForTechnician: [],
    helpViewUrlLinkForTechnician: '',
  }
}

function handleHelpViewTypeChange() {
  data.value = {
    ...data.value,
    helpViewAttachment: [],
    helpViewUrlLink: '',
  }
}

function handleHelpViewTypeForTechnicianChange() {
  data.value = {
    ...data.value,
    helpViewAttachmentForTechnician: [],
    helpViewUrlLinkForTechnician: '',
  }
}
</script>

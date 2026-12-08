<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow :gutter="0" class="flex-1">
        <MCol v-if="!allowedFields || allowedFields.indexOf('displayName') >= 0" :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem
                id="name-input"
                v-model="formData.displayName"
                :placeholder="t('name')"
                :label="t('name')"
                rules="required|short_text"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('description') >= 0" :size="12">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem id="description-input" :label="t('description')">
                <FlotoRichEditor
                  v-model="formData.description"
                  :affix-toolbar="false"
                  :placeholder="t('description')"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('surveyStartDate') >= 0" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem
                id="survey-start-date-picker"
                :label="t('survey_start_date')"
                :rules="{
                  required: true,
                  nonzero: true,
                  // eslint-disable-next-line
                  min_date: Moment().valueOf(),
                }"
                v-model="formData.surveyStartDate"
              >
                <FlotoDatePicker
                  v-model="formData.surveyStartDate"
                  :min-date="Moment().valueOf()"
                  :disabled="
                    !copySurvey &&
                    formData.id &&
                    formData.surveyStatus !== 'design' &&
                    formData.surveyStatus !== 'readytolaunch'
                  "
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('validityDays') >= 0" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem
                id="validity-days-input"
                v-model="formData.validityDays"
                :disabled="
                  !copySurvey &&
                  formData.id &&
                  formData.surveyStatus !== 'design' &&
                  formData.surveyStatus !== 'readytolaunch'
                "
                :label="tc('validity_day', 2)"
                rules="required|nonzero|min_value:1|max_value:30"
                type="number"
                :precision="0"
              />
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('serviceCatalogId') >= 0" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem
                id="service-catalog-picker"
                :placeholder="t('service_catalog')"
                :label="t('service_catalog')"
              >
                <ServiceCatalogPicker v-model="formData.serviceCatalogId" as-input />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('owner') >= 0" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem id="owner-picker" :placeholder="t('owner')" :label="t('owner')">
                <FlotoTechnicianPicker
                  v-model="formData.owner"
                  :keep-unassigned="false"
                  mandatory-selection
                  as-input
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('departmentId') >= 0" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem id="department-picker" :label="tc('department')">
                <FlotoDepartmentPicker v-model="formData.departmentId" as-input />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('locationId') >= 0" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem id="location-picker" :label="tc('location')">
                <FlotoLocationPicker v-model="formData.locationId" />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="enableMsp" :size="6">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem id="company-picker" :label="tc('company')">
                <CompanyPicker v-model="formData.companyId" as-input />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="12">
          <MRow v-if="!allowedFields || allowedFields.indexOf('tags') >= 0">
            <MCol class="mx-2">
              <FlotoFormItem id="tags-picker" :label="tc('tag', 2)">
                <FlotoTagsPicker v-model="formData.tags" />
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol v-if="!allowedFields || allowedFields.indexOf('audienceCount') >= 0" :size="12">
          <MRow>
            <MCol class="mx-2">
              <FlotoFormItem
                id="survey-audience-picker"
                class="flex-1"
                :model-value="audienceValue"
                :label="t('survey_audience_total', { total: formData.totalAudience })"
                :validation-label="t('survey_audience')"
                rules="required"
              >
                <SectionCard>
                  <MRow>
                    <MCol :size="12">
                      <div class="flex items-center justify-between">
                        <span class="text-neutral-light">{{ tc('email_plural', 2) }}</span>
                        <ImportCsvContainer
                          v-if="!audienceDisabled"
                          :module-name="Constants.SINGLE_COLUMN"
                          field-type="raw_string"
                          :additional-params="{ fieldType: 'email' }"
                          :submit-button-text="t('save')"
                          :upload-hint="emailImportHint"
                          :import-warning="emailUploadWarning"
                          @trigger="emailUploadWarning = null"
                          @file-uploaded="handleEmailFileUploaded"
                          @imported="handleEmailsImported"
                        >
                          <template v-slot:title>
                            {{ t('import_value', { value: tc('email', 2) }) }}
                          </template>
                          <template v-slot:trigger="{ open }">
                            <a
                              id="survey-audience-email-import"
                              class="text-neutral-light !flex items-center"
                              :class="
                                emailLimitReached
                                  ? 'opacity-50 !cursor-not-allowed'
                                  : 'hover:!text-primary'
                              "
                              :aria-disabled="emailLimitReached"
                              @click="!emailLimitReached && open()"
                            >
                              <MIcon name="plus-circle" class="mx-1" />
                              <span>{{ t('import_value', { value: tc('email', 2) }) }}</span>
                            </a>
                          </template>
                        </ImportCsvContainer>
                      </div>
                      <FlotoTagsInput
                        id="survey-audience-emails"
                        v-model="formData.externalEmails"
                        class="mt-1"
                        type="email"
                        :max-visible="1"
                        :max-items="MAX_AUDIENCE_EMAILS"
                        :disabled="audienceDisabled"
                        :title="tc('email_plural', 1)"
                        compact
                        :show-hint="false"
                        @error="(msg) => (emailTagError = msg)"
                      />
                      <div
                        v-if="!audienceDisabled"
                        class="flex justify-between items-baseline gap-2 mt-1"
                      >
                        <span class="text-error">{{ emailTagError }}</span>
                        <span class="text-neutral-light shrink-0 pr-2">
                          {{ t('press_enter_or_return_to_add') }}
                        </span>
                      </div>
                    </MCol>
                  </MRow>
                  <MRow class="mt-2">
                    <MCol :size="12">
                      <div class="text-neutral-light">{{ t('requester_group') }}</div>
                      <FlotoRequesterGroupPicker
                        id="survey-audience-group"
                        v-model="formData.requesterGroup"
                        multiple
                        as-input
                        :disabled="audienceDisabled"
                      />
                    </MCol>
                  </MRow>
                  <MRow class="mt-2">
                    <MCol :size="12">
                      <div class="flex justify-end">
                        <MCheckbox
                          id="exclude-technician"
                          v-model:checked="formData.excludeTechnicians"
                          :disabled="audienceDisabled || !audienceValue.length"
                        >
                          {{ tc('exclude_technician', 2) }}
                        </MCheckbox>
                      </div>
                    </MCol>
                  </MRow>
                </SectionCard>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import Moment from 'moment'
import Debounce from 'lodash/debounce'
import Constants from '@constants'
import { emailRegEx } from '@/validations'
import { readFirstColumn } from '@utils/read-first-column'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import SectionCard from '@/components/section-card.vue'
import ImportCsvContainer from '@/components/import-csv/import-csv-container.vue'
import { validateAudienceApi } from '../user-survey-api'

const MAX_AUDIENCE_EMAILS = 500

defineOptions({ name: 'UserSurveyForm' })

const props = defineProps({
  allowedFields: { type: Array, default: undefined },
  formData: { type: Object, required: true },
  copySurvey: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()
const { enableMsp } = useMspConfigComputed()

// Drives the single "at least one audience" rule — either channel satisfies it.
const audienceValue = computed(() => [
  ...(props.formData.requesterGroup || []),
  ...(props.formData.externalEmails || []),
])

// Same lock as start date / validity days: audience is editable until the survey is launched.
const audienceDisabled = computed(() =>
  Boolean(
    !props.copySurvey &&
    props.formData.id &&
    props.formData.surveyStatus !== 'design' &&
    props.formData.surveyStatus !== 'readytolaunch'
  )
)

function validateAudience() {
  validateAudienceApi(props.formData).then((response) => {
    props.formData.totalAudience = response.audienceCount
  })
}

// Coalesces the burst of edits from a 500-email import into one recount.
const validateAudienceDebounced = Debounce(validateAudience, 300)

const emailTagError = ref('')

const existingEmailCount = computed(() => (props.formData.externalEmails || []).length)

const emailLimitReached = computed(() => existingEmailCount.value >= MAX_AUDIENCE_EMAILS)

const emailImportHint = computed(() =>
  existingEmailCount.value
    ? t('max_audience_email_limit_remaining', {
        count: MAX_AUDIENCE_EMAILS,
        added: existingEmailCount.value,
        remaining: Math.max(MAX_AUDIENCE_EMAILS - existingEmailCount.value, 0),
      })
    : t('max_audience_email_limit', { count: MAX_AUDIENCE_EMAILS })
)

const emailUploadWarning = ref(null)

// Existing emails are kept; new ones fill the remaining slots in file order.
function planEmailImport(options) {
  const existing = props.formData.externalEmails || []
  const newEmails = [
    ...new Set(options.filter((email) => emailRegEx.test(email) && !existing.includes(email))),
  ]
  const accepted = newEmails.slice(0, Math.max(MAX_AUDIENCE_EMAILS - existing.length, 0))
  const warning =
    accepted.length < newEmails.length
      ? t('max_audience_email_import_skipped', {
          imported: accepted.length,
          total: newEmails.length,
          skipped: newEmails.length - accepted.length,
          count: MAX_AUDIENCE_EMAILS,
        })
      : null
  return { existing, accepted, warning }
}

// The warning is only a preview; a file we can't read must not block the import itself.
async function handleEmailFileUploaded(file) {
  const options = await readFirstColumn(file).catch(() => null)
  emailUploadWarning.value = options ? planEmailImport(options).warning : null
}

function handleEmailsImported({ options = [] }) {
  const { existing, accepted } = planEmailImport(options)
  props.formData.externalEmails = [...existing, ...accepted]
}

watch(
  [
    () => props.formData.requesterGroup,
    () => props.formData.externalEmails,
    () => props.formData.excludeTechnicians,
  ],
  () => {
    validateAudienceDebounced()
  }
)

validateAudience()
</script>

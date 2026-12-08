<template>
  <FlotoFixedView :gutter="0">
    <MRow :gutter="0" class="px-4">
      <MCol :lg="10" :sm="10" auto-size>
        <FlotoPageHeader
          use-divider
          :use-padding="false"
          :back-link="getModuleRoute('business-hours', '')"
          :title="
            t('value_business_hours', {
              value: t(formData.id ? 'edit' : 'add'),
            })
          "
        >
          <template v-slot:after-title>
            <div class="inline-flex justify-end">
              <MButton
                id="add-update-btn"
                class="mx-1"
                :loading="processing"
                @click="triggerSubmit"
              >
                {{
                  t('value_business_hours', {
                    value: t(formData.id ? 'update' : 'add'),
                  })
                }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                :to="getModuleRoute('business-hours', '')"
                as-button
                variant="default"
              >
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView>
      <MRow :gutter="0" class="mb-4 px-4">
        <MCol :lg="10" :sm="10" auto-size>
          <FlotoForm ref="flotoFormRef" @submit="handleSubmit">
            <FlotoFormItem
              id="name-input"
              v-model="formData.name"
              :placeholder="t('name')"
              rules="required|short_text"
              :label="t('name')"
            />
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              type="textarea"
              rules="description"
              :rows="4"
              :placeholder="t('description_instruction')"
              :label="t('description')"
            />
            <FlotoFormItem
              id="timezone-picker"
              v-model="formData.timezone"
              :placeholder="t('timezone')"
              rules="required"
              :label="t('timezone')"
            >
              <FlotoTimeZonePicker v-model="formData.timezone" style="width: 50%" />
            </FlotoFormItem>
            <FlotoFormItem id="working-hour-type-radio" :label="__tc('working_hours')">
              <MRadioGroup
                v-model="formData.workingHourType"
                as-button
                :options="[
                  { text: __t('24x7'), value: 'all_time' },
                  { text: __t('custom'), value: 'custom' },
                ]"
              />
            </FlotoFormItem>
            <Transition name="placeholder">
              <FlotoFormItem v-if="formData.workingHourType === 'custom'" :label="__t('set_time')">
                <WeekDaysTime v-model="formData.weekDayTimes" />
              </FlotoFormItem>
            </Transition>
            <FlotoFormItem v-if="formData.workingHourType === 'custom'" :label="t('excluded_time')">
              <ExcludedTimes v-model="formData.excludedTimes" />
            </FlotoFormItem>
            <FlotoFormItem>
              <template v-slot:label>
                <div class="mb-1 flex justify-between items-center w-full">
                  <label>{{ __t('yearly_holidays') }}</label>
                  <div class="flex items-center">
                    <ImportCsvContainer
                      :module-name="Constants.DAY_OF_YEAR"
                      field-type="raw_string"
                      :submit-button-text="t('save')"
                      @imported="handleImported"
                    >
                      <template v-slot:title>
                        {{ tc('import_holidays') }}
                      </template>
                      <template v-slot:trigger="{ open }">
                        <a
                          class="text-neutral-light flex items-center hover:text-neutral"
                          @click="open"
                        >
                          <MIcon name="plus-circle" class="mx-1" />
                          <span>
                            {{ tc('import_holidays') }}
                          </span>
                        </a>
                      </template>
                    </ImportCsvContainer>
                  </div>
                </div>
              </template>
              <YearlyHolidays v-model="formData.holidays" />
            </FlotoFormItem>
            <template v-slot:submit>
              <span />
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import ImportCsvContainer from '@/components/import-csv/import-csv-container.vue'
import ExcludedTimes from './excluded-times.vue'
import YearlyHolidays from './yearly-holidays.vue'
import WeekDaysTime from './week-days-time.vue'

defineOptions({ name: 'BusinessHourForm' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const { t, tc, __t, __tc } = useI18n()
const { getModuleRoute } = useModules()

const flotoFormRef = ref(null)

const formData = reactive({
  ...props.defaultValue,
})

function triggerSubmit() {
  flotoFormRef.value?.submit()
}

function handleSubmit() {
  emit('submit', formData)
}

function handleImported(data) {
  const holidays = [...new Set([...formData.holidays, ...data.processedCsvData])]
  formData.holidays = holidays
}
</script>

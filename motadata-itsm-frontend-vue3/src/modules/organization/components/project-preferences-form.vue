<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow>
      <MCol :size="12">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol :size="12">
              <FlotoFormItem :label="__t('set_time')">
                <WeekDaysTime
                  v-model="formData.weekDayTimes"
                  :selected-working-days="selectedWorkingDays"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template v-slot:submit>
            <MRow>
              <MCol :size="12">
                <div class="flex mb-2">
                  <MButton
                    id="update-btn"
                    type="submit"
                    :loading="processing"
                    :disabled="!selectedWorkingDays.length"
                  >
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
              </MCol>
            </MRow>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import WeekDaysTime from './project-preference/week-days-time.vue'
import { getProjectConfigApi, createProjectConfigApi } from '../project-preferences-api'

defineOptions({ name: 'ProjectPrefrencesForm' })

defineProps({
  type: { type: String, required: true },
})

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()

const formData = reactive({
  weekDayTimes: [],
})
const loading = ref(false)
const processing = ref(false)

const selectedWorkingDays = computed(() => formData.weekDayTimes.filter((v) => v.enabled))

getProjectConfigApi().then((data) => {
  Object.assign(formData, data)
})

function handleSubmit() {
  processing.value = true
  createProjectConfigApi(formData).finally(() => (processing.value = false))
}
</script>

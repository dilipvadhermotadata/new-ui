<template>
  <MPopover
    ref="mPopoverRef"
    trigger="click"
    placement="bottomRight"
    :overlay-style="{ width: '350px' }"
    v-model:open="isOpen"
    @hide="hide"
  >
    <template #trigger>
      <MButton variant="neutral-lighter" class="text-neutral" :shadow="false" shape="circle">
        <MTooltip placement="topLeft">
          <template #trigger>
            <a>
              <MIcon name="cog" size="md" />
            </a>
          </template>
          {{ __t('report_setting', 2) }}
        </MTooltip>
      </MButton>
    </template>
    <template #content>
      <h6>{{ __t('report_setting', 2) }}</h6>
      <FlotoForm @submit="handleFormSubmit">
        <MRow>
          <MCol>
            <FlotoFormItem class="switch-form-item" :label="__t('add_sr_no')">
              <MSwitch v-model="formData.srNo" class="!mr-2" size="small" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template #submit>
          <MDivider class="!mt-0" />
          <div class="!flex !justify-end">
            <MButton type="submit">{{ t('update') }}</MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getReportSettingApi, reportSettingUpdateApi } from '@/modules/reports/reports-api'

defineOptions({ name: 'ReportSettingBtn' })

const { t, tc, __t } = useI18n()

const mPopoverRef = ref(null)
const formData = ref({})
const defaultData = ref({})
const isOpen = ref(false)

onMounted(() => {
  getReportSettingApi().then((data) => {
    formData.value = data
    defaultData.value = Object.assign({}, data)
  })
})

function handleFormSubmit() {
  reportSettingUpdateApi(formData.value).then((data) => {
    formData.value = data
    defaultData.value = Object.assign({}, data)
    nextTick(() => {
      hide()
    })
  })
}

function hide() {
  if (mPopoverRef.value && typeof mPopoverRef.value.hide === 'function') {
    mPopoverRef.value.hide()
  }
  formData.value = Object.assign({}, defaultData.value)
  isOpen.value = false
}
</script>

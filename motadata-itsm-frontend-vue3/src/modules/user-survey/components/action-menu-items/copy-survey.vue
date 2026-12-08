<template>
  <FlotoDrawerForm width="50%" :open="open" @cancel="handleClose" @submit="handleSubmit">
    <template v-slot:header> {{ tc('copy_of_id') }}: {{ userSurvey.name }} </template>
    <UserSurveyForm :form-data="defaultValue" copy-survey />
    <template v-slot:actions="{ submit, hide }">
      <MButton :loading="processing" @click="submit">
        {{ tc('create') }}
      </MButton>
      <MButton variant="default" class="ml-2" @click="hide">
        {{ tc('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import UserSurveyForm from './../user-survey-form.vue'
import { copySurveyApi } from '../../user-survey-api'

defineOptions({ name: 'CopySurvey' })

const props = defineProps({
  userSurvey: { type: Object, required: true },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const processing = ref(false)
const defaultValue = reactive({
  ...props.userSurvey,
  displayName: t('copy_of_name', { name: props.userSurvey.displayName }),
})

function handleClose() {
  emit('close')
}

function handleSubmit() {
  processing.value = true
  copySurveyApi(defaultValue)
    .then((response) => {
      handleClose()
      router.push(
        getModuleRoute('user-survey', 'view', {
          params: { id: response.id },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>

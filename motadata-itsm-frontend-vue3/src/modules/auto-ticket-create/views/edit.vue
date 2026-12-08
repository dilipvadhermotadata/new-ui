<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="modulesStore.getModuleRoute('auto-ticket-create')"
              :title="t('value_incident_schedule', { value: t('edit') })"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="create-update-btn"
                    class="!mx-2"
                    :loading="processing"
                    type="submit"
                    @click="submitForm"
                  >
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="modulesStore.getModuleRoute('auto-ticket-create')"
                    variant="default"
                    as-button
                    class="mx-1"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <MRow :gutter="0" class="px-4">
            <MCol :lg="8" :sm="10" auto-size>
              <FlotoContentLoader :loading="loading" skeleton="form">
                <AutoTicketCreateForm
                  v-if="defaultValue.id"
                  ref="formRef"
                  avoid-default-value
                  :module-name="Constants.REQUEST"
                  :processing="processing"
                  :default-value="defaultValue"
                  @submit="updateAutoTicketCreate"
                />
              </FlotoContentLoader>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@/constants'
import { updateAutoTicketCreateApi, getAutoTicketCreateApi } from '../auto-ticket-create-api'
import AutoTicketCreateForm from '../components/auto-ticket-create-form.vue'

defineOptions({ name: 'UpdateAutoTicketCreate' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const formRef = ref(null)
const processing = ref(false)
const defaultValue = ref({})
const loading = ref(true)

getAutoTicketCreateApi(route.params.id).then(
  (data) => {
    loading.value = false
    defaultValue.value = data
  },
  () => router.replace({ name: '404' })
)

function submitForm() {
  formRef.value.submit()
}

function updateAutoTicketCreate(data) {
  processing.value = true
  updateAutoTicketCreateApi(data)
    .then(() => {
      router.push(modulesStore.getModuleRoute('auto-ticket-create'))
    })
    .finally(() => (processing.value = false))
}
</script>

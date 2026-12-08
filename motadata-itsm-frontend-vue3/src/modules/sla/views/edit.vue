<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <SlaForm
      v-if="defaultSla.id"
      :default-value="defaultSla"
      :support-data="supportData"
      :back-route="backRoute"
      :processing="processing"
      @save="handleSave"
    />
    <FlotoConfirmModal
      :open="Boolean(pendingChanges)"
      no-icon-shadow
      @cancel="pendingChanges = null"
      @confirm="handleConfirmUpdate"
    >
      <template v-slot:icon>
        <MIcon name="exclamation-circle" class="w-full text-secondary-orange" size="3x" />
      </template>
      <template v-slot:message>
        {{ t('confirm_sla_update') }}
      </template>
    </FlotoConfirmModal>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { getSupportDataApi, getSlaApi, updateSlaApi } from '../sla-api'
import SlaForm from '../components/sla-form.vue'

defineOptions({ name: 'EditSla' })

const { t } = useI18n()
const { getModuleRoute } = useModules()
const route = useRoute()
const router = useRouter()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultSla = ref({})
const pendingChanges = ref(null)

const backRoute = computed(() => {
  if (defaultSla.value.moduleName === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: defaultSla.value.parentId },
      query: { tabName: 'sla' },
    })
  }

  return getModuleRoute('sla', '', {
    state: { moduleName: defaultSla.value.moduleName },
  })
})

// Equivalent of created() - moduleName and id are URL params for edit route `:moduleName/:id`
getSla(route.params.moduleName, route.params.id)

function getSla(moduleName, id) {
  return getSlaApi(moduleName, id).then(
    (response) => {
      defaultSla.value = response
      if (
        availableModulesInLicense.value.indexOf('customSLA') === -1 &&
        response.canEdit &&
        !response.parentId
      ) {
        return router.replace({ name: 'upgrade-plan' })
      }
      return getSupportData(defaultSla.value.moduleName, response.parentId)
    },
    () => router.replace({ name: '404' })
  )
}

function getSupportData(moduleName, parentId) {
  getSupportDataApi(moduleName, parentId).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function handleSave(sla) {
  pendingChanges.value = sla
}

function handleConfirmUpdate() {
  processing.value = true
  const sla = pendingChanges.value
  return updateSlaApi(sla.moduleName, sla)
    .then(() => {
      pendingChanges.value = null
      router.push(backRoute.value)
    })
    .catch(() => {
      pendingChanges.value = null
      processing.value = false
    })
}
</script>

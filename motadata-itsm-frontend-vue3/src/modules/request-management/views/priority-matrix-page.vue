<template>
  <AdminPage>
    <div class="flex flex-col flex-1 px-4">
      <table class="priority-matrix-table m-border" style="width: 100%">
        <tr>
          <th rowspan="2" class="m-border">{{ tc('impact') }}</th>
          <th colspan="4" class="m-border">{{ tc('urgency') }}</th>
        </tr>
        <tr>
          <th v-for="urgency in urgencies" :key="urgency.id" class="m-border">
            {{ urgency.name }}
          </th>
        </tr>
        <tr v-for="impact in impacts" :key="impact.id">
          <th class="m-border">{{ impact.name }}</th>
          <td v-for="urgency in urgencies" :key="urgency.id" class="m-border">
            <FlotoPriorityPicker
              :mandatory="false"
              :model-value="currentMatrixItem(impact.id, urgency.id).priorityId"
              @update:model-value="
                handleChange({ priorityId: $event }, currentMatrixItem(impact.id, urgency.id).id)
              "
            >
            </FlotoPriorityPicker>
          </td>
        </tr>
      </table>

      <MDivider />
      <MCol>
        <MCol :size="12">
          <div class="flex items-center">
            <MSwitch
              id="enable-switch"
              :checked="(preferences.EnablePriorityMatrix || {}).value"
              @change="updatePreference(preferences.EnablePriorityMatrix, $event)"
            >
              <template v-slot:checked>
                {{ t('yes') }}
              </template>
              <template v-slot:unchecked>
                {{ t('no') }}
              </template>
            </MSwitch>
            <div class="mx-1">
              {{ t('enable') }}
            </div>
          </div>
        </MCol>
      </MCol>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import api from '@api'
import { useI18n } from '@/composables/useI18n'
import { getUrgenciesApi } from '@/state/urgency/api'
import { getImpactsApi } from '@/state/impact/api'
import { usePriorityMethods } from '@/state/priority/helpers'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { transformPreferences, transformPreferencesForServer } from '@data/it-infrastructure'
import { getPriorityMatrixsApi, updatePriorityMatrixApi } from '../request-management-api'

defineOptions({ name: 'PriorityMatrixPage' })

const { t, tc } = useI18n()
const { fetchPriorities } = usePriorityMethods()
const { fetchTenantPreferences } = usePreferenceMethods()

const allowedPropertyKeys = ['EnablePriorityMatrix']

const defaultPreferences = {}
allowedPropertyKeys.forEach((key) => {
  defaultPreferences[key] = {
    propertyKey: key,
    value: false,
    valueType: 'boolean',
  }
})

const loading = ref(false)
const preferences = ref(defaultPreferences)
const data = ref([])
const urgencies = ref([])
const impacts = ref([])

function getPreferences() {
  api.get('/tenantpreference').then((response) => {
    preferences.value = transformPreferences(response, allowedPropertyKeys)
    loading.value = false
  })
}

function updatePreference(preference, value) {
  api
    .patch('/tenantpreference', transformPreferencesForServer({ ...preference, value }), {
      message: t('saved_successfully', {
        resource: `${t('priority_matrix')} ${tc('preference', 2)}`,
      }),
    })
    .then((response) => {
      fetchTenantPreferences()
      preferences.value = transformPreferences(response, allowedPropertyKeys)
    })
}

function getUrgencies() {
  loading.value = true
  getUrgenciesApi().then((response) => {
    urgencies.value = response
    loading.value = false
  })
}

function getImpacts() {
  loading.value = true
  getImpactsApi().then((response) => {
    impacts.value = response
    loading.value = false
  })
}

function getPriorityMatrixs() {
  loading.value = true
  getPriorityMatrixsApi().then((response) => {
    loading.value = false
    data.value = response
  })
}

function currentMatrixItem(impactId, urgencyId) {
  const item = data.value.find((d) => d.impactId === impactId && d.urgencyId === urgencyId) || {}
  return item
}

function handleChange(change, id) {
  loading.value = true
  updatePriorityMatrixApi(change, id).then((response) => {
    const i = data.value.map(({ id }) => id).indexOf(response.id)
    data.value = [...data.value.slice(0, i), response, ...data.value.slice(i + 1)]
    loading.value = false
  })
}

// created logic — top-level
fetchPriorities()
getUrgencies()
getImpacts()
getPriorityMatrixs()
getPreferences()
</script>

<style scoped>
.priority-matrix-table {
  border: 1px solid var(--border-color);
  text-align: center;
  border-collapse: collapse;
}
.priority-matrix-table th,
.priority-matrix-table td {
  border: 1px solid var(--border-color);
  text-align: center;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  border-collapse: collapse;
}
</style>

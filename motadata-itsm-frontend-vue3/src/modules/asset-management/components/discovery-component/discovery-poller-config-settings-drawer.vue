<template>
  <a @click="trigger">
    <slot>
      <MButton id="settings-btn" variant="default">
        {{ tc('setting', 2) }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header> {{ tc('setting', 2) }} </template>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.refreshCycle"
            :rules="{
              numeric: true,
              nonzero: true,
            }"
            :label="`${tc('refresh_cycle')}`"
          >
            <MInputGroup compact class="input-group-container">
              <div class="flex-1">
                <MInputNumber
                  id="refresh-cycle-input"
                  v-model="formData.refreshCycle"
                  type="number"
                  :precision="0"
                />
              </div>
              <div
                class="px-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                style="display: inline-flex"
              >
                {{ tc('minutes', 2) }}
              </div>
            </MInputGroup>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton id="update-btn" :loading="processing" @click="submit">
          {{ tc('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getDiscoveryPollerConfigSettingsApi,
  updateDiscoveryPollerConfigSettingsApi,
} from '../../api/discovery-agents-api'

defineOptions({ name: 'SettingsDrawer' })

const { tc } = useI18n()

const isDrawerOpen = ref(false)
const formData = reactive({})
const drawer = ref(null)

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  getDiscoveryPollerConfigSettingsApi().then((data) => {
    Object.assign(formData, data)
  })
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const handleSubmit = () => {
  updateDiscoveryPollerConfigSettingsApi(formData).then((data) => {
    Object.assign(formData, data)
    isDrawerOpen.value = false
  })
}
</script>

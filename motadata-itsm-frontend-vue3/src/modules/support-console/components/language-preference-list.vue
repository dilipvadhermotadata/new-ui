<template>
  <FlotoForm width="40%" @submit="handleSubmit">
    <MRow class="my-2" :gutter="0">
      <MCol :size="6">
        <FlotoFormItem
          id="enabled-languages-picker"
          v-model="enabledLanguages"
          :label="tc('language')"
        >
          <FlotoDropdownPicker
            v-model="enabledLanguages"
            multiple
            as-input
            searchable
            :max-visible-tags="4"
            :options="languageOptions"
            :placeholder="t('select')"
            :get-popup-container="getPopupContainer"
            class="w-full"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow class="my-2" :gutter="0">
      <MCol :size="6" class="mb-3">
        <FlotoFormItem
          id="font-family-selector"
          v-model="defaultFontFamily"
          :label="t('font_family')"
        >
          <FlotoFontFamilySelector v-model="defaultFontFamily" :allow-clear="false" />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <template v-slot:submit="{ submit }">
      <MButton id="update-btn" :loading="loading" type="button" @click="submit">
        {{ tc('update') }}
      </MButton>
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthMethods } from '@state/auth/helpers'
import { getSupportedLanguagesApi } from '../api/language-preference-api'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@modules/organization/tenant-prefrences-api'
import { DEFAULT_FONT_FAMILY } from '@utils/font-family-map'
import { popupAtBody as getPopupContainer } from '@/utils/popup'

defineOptions({ name: 'LanguagePreferenceList' })

const { t, tc } = useI18n()
const { refreshUser } = useAuthMethods()

// Reactive data
const supportedLanguages = ref([])
const enabledLanguages = ref([])
const defaultFontFamily = ref(DEFAULT_FONT_FAMILY)
const loading = ref(false)

// English is the product's base language and can never be switched off
const BASE_LANGUAGE = 'en-US'
const languageOptions = computed(() =>
  supportedLanguages.value.map((language) => ({
    ...language,
    disabled: language.key === BASE_LANGUAGE,
  }))
)
watch(enabledLanguages, (keys) => {
  if (!keys.includes(BASE_LANGUAGE)) {
    enabledLanguages.value = [BASE_LANGUAGE, ...keys]
  }
})

// Methods
// /tenantpreference carries both enabledLanguages and defaultFontFamily, so one GET
// covers both; it runs in parallel with the supported-languages list.
function fetchPreferences() {
  getSupportedLanguagesApi().then((data) => {
    supportedLanguages.value = data.items
  })
  getTenantPrefrencesApi().then((prefs) => {
    enabledLanguages.value = prefs.enabledLanguages || []
    defaultFontFamily.value = prefs.defaultFontFamily || DEFAULT_FONT_FAMILY
  })
}

function handleSubmit() {
  loading.value = true
  updateTenantPrefrencesApi(
    { enabledLanguages: enabledLanguages.value, defaultFontFamily: defaultFontFamily.value },
    'language_preference'
  )
    .then((data) => {
      // The section PATCH may echo only what it owns — keep what was just saved
      // unless the response explicitly carries the field.
      enabledLanguages.value = data.enabledLanguages ?? enabledLanguages.value
      defaultFontFamily.value = data.defaultFontFamily ?? defaultFontFamily.value
      // /me carries the *effective* font (personal || org default), so re-fetching the
      // user lets the App watcher apply the new default — and leaves an admin with a
      // personal font untouched.
      refreshUser()
    })
    .finally(() => (loading.value = false))
}

fetchPreferences()
</script>

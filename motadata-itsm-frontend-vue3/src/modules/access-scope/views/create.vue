<template>
  <FlotoFixedView class="access-scope-page">
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :title="t('value_access_scope', { value: t('create') })"
            >
              <!-- With a subtitle the header tops the back button against the title row;
                   mt-0.5 centres it on the title line instead. -->
              <template #back-button>
                <FlotoBackButton :to="backRoute" class="text-neutral-light mx-2 mt-0.5" />
              </template>
              <small class="text-neutral-light">{{
                activeTab === ASSIGN_TAB ? t('assign_scope_subtitle') : t('access_scope_subtitle')
              }}</small>
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" type="submit" :loading="processing" @click="submitForm">
                    {{ t('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="backRoute"
                    as-button
                    variant="default"
                    class="mx-1"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
        <!-- Above the tabs, as on the Role form, so the scope stays in view while it is assigned. -->
        <template v-if="!loading">
          <FlotoForm ref="detailsFormRef" @submit="formRef?.submit()">
            <!-- The configuration form's column, so both share its max width. -->
            <MRow :gutter="0" class="px-4">
              <MCol :lg="8" :sm="10" auto-size>
                <MRow>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="name-input"
                      v-model="details.name"
                      :placeholder="t('name')"
                      rules="required|short_text"
                      :label="t('access_scope_name')"
                    />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="description-input"
                      v-model="details.description"
                      rules="description"
                      :rows="2"
                      :label="t('description')"
                      :placeholder="t('description')"
                      type="textarea"
                    />
                  </MCol>
                </MRow>
              </MCol>
            </MRow>
            <template #submit>
              <span />
            </template>
          </FlotoForm>
          <MDivider />
        </template>
        <div class="px-4">
          <MTab v-model:activeKey="activeTab">
            <MTabPane :key="CONFIGURATION_TAB" :tab="t('scope_configuration')" />
            <MTabPane :key="ASSIGN_TAB" :tab="t('assign_scope')" />
          </MTab>
        </div>
      </div>

      <div class="flex-1 min-h-0">
        <FlotoScrollView v-floto-popup-scroll ref="scrollViewRef" class="h-full">
          <!-- Full height only on Assign, whose list fills the page and scrolls itself. The
               configuration has to grow instead: the scroll view re-measures only when this
               box resizes, so a pinned height leaves the scrollbar stale as conditions change. -->
          <FlotoContentLoader
            :loading="loading"
            skeleton="form"
            class="flex flex-col"
            :class="{ 'h-full': activeTab === ASSIGN_TAB }"
          >
            <template v-if="!loading">
              <!-- Hidden rather than unmounted: the form seeds itself once, so a round trip
                   through the Assign tab would drop what was typed. -->
              <AccessScopeConfigurationForm
                v-show="activeTab === CONFIGURATION_TAB"
                ref="formRef"
                :default-value="defaultData"
                @save="createAccessScope"
                @module-change="scrollViewRef?.scrollToTop()"
              />
              <!-- Cached rather than remounted: each mount reloads every role and scope. -->
              <KeepAlive>
                <AccessScopeAssignForm v-if="activeTab === ASSIGN_TAB" v-model="holders" />
              </KeepAlive>
            </template>
          </FlotoContentLoader>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { createAccessScopeApi, getAccessScopeApi } from '../access-scope-api.js'
import AccessScopeConfigurationForm from '../components/access-scope-configuration-form.vue'
import AccessScopeAssignForm from '../components/access-scope-assign-form.vue'

defineOptions({ name: 'CreateAccessScope' })

const CONFIGURATION_TAB = 'configuration'
const ASSIGN_TAB = 'assign'

const { t } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const { cloningId } = window.history.state || {}

const detailsFormRef = ref(null)
const formRef = ref(null)
const scrollViewRef = ref(null)
// Name and Description, kept apart from the configuration form so they show on both tabs.
const details = ref({ name: '', description: '' })
const defaultData = ref({ defaultScope: false, modules: [] })
const loading = ref(Boolean(cloningId))
const processing = ref(false)
const activeTab = ref(CONFIGURATION_TAB)
// Both tabs share one scroll view; each opens at its top.
watch(activeTab, () => scrollViewRef.value?.scrollToTop())
// Kept here and sent with the scope itself on Create.
const holders = ref({ technicianIds: [], technicianGroupIds: [] })

// The server has no clone endpoint: copy the module entries here, leaving the holders behind.
if (cloningId) {
  getAccessScopeApi(cloningId)
    .then((scope) => {
      details.value = {
        name: t('copy_of_name', { name: scope.name }),
        description: scope.description,
      }
      defaultData.value = { defaultScope: false, modules: scope.modules }
    })
    // The api has already shown the error; left uncaught, it would also log an unhandled rejection.
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

const backRoute = computed(() => getModuleRoute('access-scope'))

// Name and Description first; once they pass, the configuration form validates and saves.
function submitForm() {
  detailsFormRef.value?.submit()
}

// One call creates the scope with its holders, as a role is saved with its users.
function createAccessScope(data) {
  processing.value = true
  createAccessScopeApi({ ...data, ...details.value }, holders.value)
    .then(() => router.push(backRoute.value))
    // The api has already shown the error; left uncaught, it would also log an unhandled rejection.
    .catch(() => {})
    .finally(() => {
      processing.value = false
    })
}
</script>

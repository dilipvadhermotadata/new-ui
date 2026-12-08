<template>
  <FlotoFixedView class="access-scope-page">
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :title="t('value_access_scope', { value: t('edit') })"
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
                  <MButton id="update-btn" type="submit" :loading="processing" @click="submitForm">
                    {{ t('update') }}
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
        <template v-if="details">
          <FlotoForm ref="detailsFormRef" @submit="formRef?.submit()">
            <!-- The configuration form's column, so both share its max width. -->
            <MRow :gutter="0" class="px-4">
              <MCol :lg="8" :sm="10" auto-size>
                <MRow>
                  <MCol :size="6">
                    <FlotoFormItem
                      id="name-input"
                      v-model="details.name"
                      :disabled="!scope.canEdit"
                      :placeholder="t('name')"
                      rules="required|short_text"
                      :label="t('access_scope_name')"
                    />
                  </MCol>
                  <MCol :size="6">
                    <!-- Editable on an OOB scope too: the server fixes only an OOB scope's name. -->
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
        <!-- Wrapped rather than `class="px-4"` on MTab: the class does not reach the tab
             root, leaving the bar flush left while the form below it is inset. -->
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
            <!-- A failed read (e.g. the link of a deleted scope) leaves nothing to hand the forms. -->
            <template v-if="!loading && scope">
              <!-- Hidden rather than unmounted: the form seeds itself from `scope` once, so
                   a round trip through the Assign tab would silently drop unsaved edits. -->
              <AccessScopeConfigurationForm
                v-show="activeTab === CONFIGURATION_TAB"
                ref="formRef"
                :default-value="scope"
                @save="updateAccessScope"
                @invalid="showInvalidConfiguration"
                @module-change="scrollViewRef?.scrollToTop()"
              />
              <!-- Cached rather than remounted: each mount reloads every role and scope. -->
              <KeepAlive>
                <AccessScopeAssignForm
                  v-if="activeTab === ASSIGN_TAB"
                  v-model="holders"
                  :scope-disabled="!scope.enabled"
                />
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
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getAccessScopeApi, updateAccessScopeApi } from '../access-scope-api.js'
import AccessScopeConfigurationForm from '../components/access-scope-configuration-form.vue'
import AccessScopeAssignForm from '../components/access-scope-assign-form.vue'

defineOptions({ name: 'EditAccessScope' })

const CONFIGURATION_TAB = 'configuration'
const ASSIGN_TAB = 'assign'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const detailsFormRef = ref(null)
const formRef = ref(null)
const scrollViewRef = ref(null)
const scope = ref(null)
// Name and Description, kept apart from the configuration form so they show on both tabs.
const details = ref(null)
const holders = ref(null)
const loading = ref(true)
const processing = ref(false)
let savedHolders = null

// Local state, not the URL: main.vue keys RouterView by fullPath, so a query change would remount.
const activeTab = ref(route.query.tab === ASSIGN_TAB ? ASSIGN_TAB : CONFIGURATION_TAB)
// Both tabs share one scroll view; each opens at its top.
watch(activeTab, () => scrollViewRef.value?.scrollToTop())

const backRoute = computed(() => getModuleRoute('access-scope'))

// Name and Description first; once they pass, the configuration form validates and saves.
function submitForm() {
  detailsFormRef.value?.submit()
}

// The error sits on the hidden Configuration tab, so show it.
function showInvalidConfiguration() {
  activeTab.value = CONFIGURATION_TAB
}

// One read: the scope carries its holder ids.
getAccessScopeApi(route.params.id)
  .then((data) => {
    scope.value = data
    details.value = { name: data.name, description: data.description }
    holders.value = {
      technicianIds: data.technicianIds,
      technicianGroupIds: data.technicianGroupIds,
    }
    savedHolders = holders.value
  })
  // The api has already shown the error; left uncaught, it would also log an unhandled rejection.
  .catch(() => {})
  .finally(() => {
    loading.value = false
  })

const sameIds = (a, b) => a.length === b.length && a.every((id) => b.includes(id))

const sameHolders = (a, b) =>
  sameIds(a.technicianIds, b.technicianIds) && sameIds(a.technicianGroupIds, b.technicianGroupIds)

// Holders go with the scope in one call, and only when they changed.
// ponytail: a changed list replaces the server's whole (the API takes no deltas), so a grant made
// elsewhere since load is lost; re-read and merge before saving if that ever bites.
function updateAccessScope(data) {
  processing.value = true
  const changed = !sameHolders(holders.value, savedHolders)
  updateAccessScopeApi(
    route.params.id,
    { ...data, ...details.value },
    changed ? holders.value : undefined
  )
    .then(() => router.push(backRoute.value))
    // The api has already shown the error; left uncaught, it would also log an unhandled rejection.
    .catch(() => {})
    .finally(() => {
      processing.value = false
    })
}
</script>

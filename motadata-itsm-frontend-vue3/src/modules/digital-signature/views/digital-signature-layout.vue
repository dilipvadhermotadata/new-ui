<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <div class="flex h-full min-h-0">
        <!-- With the panel open the content's right edge is the panel border, not the page
             edge, so the shell's outer gutter no longer separates them — pad it here.
             `pr-*` (not `px-*`) so the shell's gutter-flattening rule leaves it alone. -->
        <div class="flex-1 min-w-0" :class="{ 'pr-4': showHelpPanel }">
          <MTab
            v-model:activeKey="currentTab"
            position="left"
            class="!px-4 !pl-2 min-h-full h-full flex-tab admin-hide-tabnav"
          >
            <MTabPane
              v-if="canManageSignatureProviders"
              key="provider"
              class="flex flex-col h-full"
            >
              <template #tab>
                <span>{{ t('signature_provider') }}</span>
              </template>

              <ProviderList :module-name="moduleName" @open-help="showHelpPanel = true" />
            </MTabPane>

            <MTabPane
              v-if="canManageSignatureTemplates"
              key="template"
              class="flex flex-col h-full"
            >
              <template #tab>
                <span>{{ t('signature_templates') }}</span>
              </template>

              <TemplateList :module-name="moduleName" @open-help="showHelpPanel = true" />
            </MTabPane>
          </MTab>
        </div>

        <div
          v-if="showHelpPanel"
          class="admin-side-panel w-80 max-w-xs border-l py-4 border-[var(--border-color)] bg-[var(--nav-panel-bg)] flex flex-col"
        >
          <div class="flex items-start justify-between px-4">
            <div>
              <div class="flex items-center gap-2">
                <MIcon name="guide" size="xl" />
                <h5 class="mb-0 font-semibold text-regular">
                  {{ t('help_guide_title') }}
                </h5>
              </div>
              <p class="text-sm text-neutral-light">
                {{ t('help_guide_subtitle') }}
              </p>
            </div>
            <MButton
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="t('close')"
              @click="showHelpPanel = false"
            >
              <MIcon name="times" size="sm" />
            </MButton>
          </div>

          <FlotoScrollView class="flex-1 px-4 py-3">
            <!-- Signature Provider Setup -->
            <div class="mb-4">
              <div
                class="flex items-center justify-between cursor-pointer py-2"
                @click="providerSectionOpen = !providerSectionOpen"
              >
                <h6 class="mb-0 font-semibold text-regular">
                  {{ t('signature_provider_setup') }}
                </h6>
                <MIcon :name="providerSectionOpen ? 'chevron-up' : 'chevron-down'" size="xl" />
              </div>
              <ol
                v-if="providerSectionOpen"
                class="list-decimal ml-4 space-y-3 text-md text-regular mt-1"
              >
                <li>{{ t('help_provider_step_1') }}</li>
                <li>{{ t('help_provider_step_2') }}</li>
                <li>{{ t('help_provider_step_3') }}</li>
              </ol>
            </div>

            <MDivider class="my-2" />

            <!-- Template Configuration -->
            <div class="mb-4">
              <div
                class="flex items-center justify-between cursor-pointer py-2"
                @click="templateSectionOpen = !templateSectionOpen"
              >
                <h6 class="mb-0 font-semibold text-regular">
                  {{ t('template_configuration') }}
                </h6>
                <MIcon :name="templateSectionOpen ? 'chevron-up' : 'chevron-down'" size="xl" />
              </div>
              <ol
                v-if="templateSectionOpen"
                class="list-decimal ml-4 space-y-3 text-md text-regular mt-1"
              >
                <li>{{ t('help_template_step_1') }}</li>
                <li>{{ t('help_template_step_2') }}</li>
                <li>{{ t('help_template_step_3') }}</li>
                <li>{{ t('help_template_step_4') }}</li>
                <li>{{ t('help_template_step_5') }}</li>
                <li>{{ t('help_template_step_6') }}</li>
                <li>{{ t('help_template_step_7') }}</li>
              </ol>
            </div>
          </FlotoScrollView>
        </div>
      </div>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminPage from '@/components/_base-admin-page.vue'
import ProviderList from './provider-list.vue'
import TemplateList from './template-list.vue'
import { useI18n } from '@/composables/useI18n'
import { loadModuleTranslations } from '@/i18n'
import emitter from '@utils/emitter'
import { usePreferenceComputed } from '@/state/preference'

const props = defineProps({
  moduleName: { type: String, required: true },
  initialTab: {
    type: String,
    default: 'provider',
  },
})

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { myAllowedModules } = usePreferenceComputed()

const canManageSignatureProviders = computed(() =>
  myAllowedModules.value.includes('digital-signature.provider.manage')
)

const canManageSignatureTemplates = computed(() =>
  myAllowedModules.value.includes('digital-signature.template.manage')
)

const availableTabs = computed(() => {
  const tabs = []
  if (canManageSignatureProviders.value) tabs.push('provider')
  if (canManageSignatureTemplates.value) tabs.push('template')
  return tabs
})

const showHelpPanel = ref(false)
const providerSectionOpen = ref(true)
const templateSectionOpen = ref(true)

const handleOpenHelp = () => {
  showHelpPanel.value = true
}

onMounted(() => {
  loadModuleTranslations('digital-signature')
  emitter.on('digital-signature:help:open', handleOpenHelp)
})

onUnmounted(() => {
  emitter.off('digital-signature:help:open', handleOpenHelp)
})

const currentTab = computed({
  get: () => {
    const tabs = availableTabs.value
    if (!tabs.length) return ''

    const fromQuery = route.query.tab
    if (typeof fromQuery === 'string' && tabs.includes(fromQuery)) {
      return fromQuery
    }

    if (tabs.includes(props.initialTab)) {
      return props.initialTab
    }

    return tabs[0]
  },
  set: (val) => {
    if (!availableTabs.value.includes(val)) return
    router.replace({ query: { ...route.query, tab: val } })
  },
})
</script>

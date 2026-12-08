<template>
  <FlotoFixedView class="bg-neutral-lightest">
    <div class="flex flex-col gap-2 pb-2">
      <div
        class="flex flex-row items-end bg-[var(--page-background-color)] justify-between gap-10 py-1 pb-3"
      >
        <div>
          <div class="px-2 font-semibold text-2xl m-2 pb-1">
            {{ t('setup_center_title') }}
          </div>
          <div class="text-base text-lg px-4 -mt-3 pb-1">
            {{ t('setup_center_description') }}
          </div>
        </div>
        <div class="flex flex-col items-end text-right gap-0 text-lg">
          <div class="text-light text-lg px-4 pb-0">
            {{ t('overall_progress') }}
          </div>
          <div class="text-base text-lg font-semibold px-4 pb-1">
            {{ overallProgressText }}
          </div>
        </div>
      </div>
      <div class="flex flex-col flex-1 min-h-0 px-8 pb-1 gap-6">
        <div class="flex justify-end items-start h-full">
          <div class="flex flex-col items-end gap-2">
            <FlotoAnchorLink
              role="button"
              aria-label="Skip the Initial Setup"
              class="flex items-center cursor-pointer"
              @click.prevent="handleSkip"
            >
              <div class="mr-2">
                <div class="m-0 text-neutral font-semibold text-sm text-right">
                  {{ __t('skip_initial_setup') }}
                </div>
                <div class="text-neutral-light">
                  {{ __t('come_back_later_anytime') }}
                </div>
              </div>
              <div class="bg-[var(--page-background-color)] p-2 rounded">
                <MIcon name="sign-out-alt" size="2x" class="text-neutral" />
              </div>
            </FlotoAnchorLink>
            <div class="px-8">
              <MCheckbox
                v-if="!isSetupCompleted"
                :checked="skipPermanently"
                @update:model-value="skipPermanently = $event"
              >
                <span class="text-neutral">
                  {{ __t('do_not_show_this_again') }}
                </span>
              </MCheckbox>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="flex flex-col flex-1 min-h-0 px-6 pb-2 gap-6">
      <div class="flex flex-col flex-1 min-h-0 overflow-auto gap-6">
        <MCollapse
          :bordered="false"
          expand-icon-position="end"
          class="flex flex-col gap-4"
          :default-active-key="defaultActiveCard"
        >
          <template #expandIcon="{ isActive }">
            <MIcon :name="isActive ? 'chevron-down' : 'chevron-right'" class="text-light" />
          </template>
          <MCollapsePanel
            v-for="card in visibleCards"
            :key="card.id"
            :disabled="!card.sections.length"
            class="bg-[var(--page-background-color)] rounded-xl shadow-sm border border-neutral-ligest"
          >
            <template #header>
              <div class="flex flex-1 items-center gap-4">
                <div class="bg-primary-faded px-2 py-2 rounded">
                  <MIcon :name="card.icon" :type="card.iconType" class="text-xl text-primary" />
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-lg font-semibold">
                    {{ card.title }}
                  </div>
                  <p class="text-regular text-neutral m-0">
                    {{ card.description }}
                  </p>
                </div>
                <div class="flex items-center justify-center">
                  <ProgressViewer
                    :model-value="getCardCompletionPercent(card)"
                    :size="26"
                    :stroke-width="17"
                    :show-info="false"
                    stroke-color="var(--primary)"
                  />
                </div>
                <div class="text-light text-right w-44">
                  {{ renderProgress(card) }}
                </div>
              </div>
            </template>

            <div class="flex flex-col gap-3">
              <MCollapse :bordered="false" expand-icon-position="start" class="flex flex-col gap-3">
                <template #expandIcon="{ isActive }">
                  <MIcon :name="isActive ? 'chevron-down' : 'chevron-right'" class="text-light" />
                </template>
                <MCollapsePanel
                  v-for="(section, index) in getVisibleSections(card)"
                  :key="section.id"
                  :class="
                    index === getVisibleSections(card).length - 1 ? '' : 'bg-neutral-lightest'
                  "
                >
                  <template #header>
                    <div class="flex flex-row items-center gap-4 p-0">
                      <div class="flex-1 min-w-0">
                        <div class="text-base font-semibold">
                          {{ section.title }}
                        </div>
                        <p class="text-regular text-neutral m-0">
                          {{ section.shortDescription }}
                        </p>
                      </div>
                      <div class="flex items-center gap-4 flex-wrap">
                        <span
                          v-if="!section.completed && section.level"
                          class="text-regular tracking-wide text-neutral font-semibold px-2 py-1"
                        >
                          {{ t(section.level) }}
                        </span>
                        <span
                          class="flex items-center gap-1 text-xm font-semibold"
                          :class="
                            section.completed
                              ? 'text-secondary-green cursor-default'
                              : 'text-neutral cursor-pointer'
                          "
                          :aria-disabled="section.completed"
                          @click.stop="
                            !section.completed && markSectionCompleted(card.id, section.id)
                          "
                        >
                          <MIcon
                            :name="section.completed ? 'check-circle' : 'check'"
                            type="fal"
                            size="lg"
                            class="text-secondary-green"
                          />
                          {{ section.completed ? t('completed') : t('mark_as_completed') }}
                        </span>
                      </div>
                    </div>
                  </template>

                  <div class="flex flex-col gap-3">
                    <div
                      v-for="row in getSectionRows(section)"
                      :key="row.id"
                      class="flex flex-col gap-2"
                    >
                      <div
                        class="flex flex-row items-center gap-4 p-4 border border-neutral-lighter rounded-xl bg-gradient"
                      >
                        <div class="flex-1 text-neutral text-m min-w-0">
                          {{ row.description }}
                        </div>
                        <div class="flex items-center gap-3 flex-wrap">
                          <span
                            v-if="row.level"
                            class="text-regular text-neutral font-semibold px-2 py-1"
                          >
                            {{ t(row.level) }}
                          </span>
                          <span
                            v-if="row.duration"
                            class="flex items-center gap-1 text-xm text-neutral font-semibold"
                          >
                            <MIcon name="clock" size="lg" class="text-light" />
                            {{
                              t('duration_minutes', {
                                minutes: row.duration.minutes,
                              })
                            }}
                          </span>
                          <a
                            :href="row.route"
                            target="_blank"
                            @click="handleSetupClick(row, card.id, section.id)"
                          >
                            <MButton variant="primary">
                              {{ t('setup') }}
                            </MButton>
                          </a>
                        </div>
                      </div>
                      <a
                        v-if="row.documentationLink"
                        :href="row.documentationLink"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="flex items-center gap-2 cursor-pointer"
                      >
                        <MIcon name="conversation-note" type="fal" />
                        {{ t('doc') }}
                      </a>
                    </div>
                  </div>
                </MCollapsePanel>
              </MCollapse>
            </div>
          </MCollapsePanel>
        </MCollapse>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@state/modulesStore'
import { useGuidedTourComputed, useGuidedTourMethods } from '@state/guided-tour/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference'
import { useLicenseComputed } from '@state/license/helpers'
import Constants from '@constants'
import uniq from 'lodash/uniq'
import {
  pageText as requestPageText,
  availableSections as requestSections,
} from '../helper/request-guide'
import {
  pageText as knowledgePageText,
  availableSections as knowledgeSections,
} from '../helper/knowledge-guide'
import {
  pageText as automationPageText,
  availableSections as automationSections,
} from '../helper/automation-guide'
import {
  pageText as usersOrganizationPageText,
  availableSections as usersOrganizationSections,
} from '../helper/users-organization-guide'
import {
  pageText as supportChannelsPageText,
  availableSections as supportChannelsSections,
} from '../helper/support-channels-guide'
import {
  pageText as organizationPageText,
  availableSections as organizationSections,
} from '../helper/organization-guide'
import {
  pageText as serviceCatalogPageText,
  availableSections as serviceCatalogSections,
} from '../helper/service-catalog-guide'
import {
  pageText as problemManagementPageText,
  availableSections as problemManagementSections,
} from '../helper/problem-management-guide'
import {
  pageText as changeManagementPageText,
  availableSections as changeManagementSections,
} from '../helper/change-management-guide'
import {
  pageText as releaseManagementPageText,
  availableSections as releaseManagementSections,
} from '../helper/release-management-guide'
import {
  pageText as assetManagementPageText,
  availableSections as assetManagementSections,
} from '../helper/asset-management-guide'
import {
  pageText as supplierManagementPageText,
  availableSections as supplierManagementSections,
} from '../helper/supplier-management-guide'
import { pageText as cmdbPageText, availableSections as cmdbSections } from '../helper/cmdb-guide'
import {
  pageText as discoveryAgentsPageText,
  availableSections as discoveryAgentsSections,
} from '../helper/discovery-agents-guide'
import {
  pageText as endpointManagementPageText,
  availableSections as endpointManagementSections,
} from '../helper/endpoint-management-guide'
import {
  pageText as contractManagementPageText,
  availableSections as contractManagementSections,
} from '../helper/contract-management-guide'
import {
  pageText as purchaseManagementPageText,
  availableSections as purchaseManagementSections,
} from '../helper/purchase-management-guide'
import {
  pageText as patchManagementPageText,
  availableSections as patchManagementSections,
} from '../helper/patch-management-guide'
import {
  pageText as vulnerabilityManagementPageText,
  availableSections as vulnerabilityManagementSections,
} from '../helper/vulnerability-management-guide'
import {
  pageText as projectManagementPageText,
  availableSections as projectManagementSections,
} from '../helper/project-management-guide'
import {
  pageText as taskManagementPageText,
  availableSections as taskManagementSections,
} from '../helper/task-management-guide'
import ProgressViewer from '@/components/numeric-slider/progress-viewer.vue'

const router = useRouter()
const modulesStore = useModulesStore()
const { guidedTour, setupCompletedSections } = useGuidedTourComputed()
const { updateGuidedTour } = useGuidedTourMethods()
const { myAllowedModules: preferenceMyAllowedModules } = usePreferenceComputed()
const { updatePreference } = usePreferenceMethods()
const { isSetupCompleted } = usePreferenceComputed()
const { hasProjectRequesterLicense, availableModules: licenseAvailableModules } =
  useLicenseComputed()
const { t, tc, __t } = useI18n()

// Reactive data
const skipPermanently = ref(false)

const normalizeSection = (section) => {
  const hasCustomRows = Array.isArray(section.descriptionRows) && section.descriptionRows.length
  const normalizedRows = hasCustomRows
    ? section.descriptionRows.map((row, index) => ({
        ...row,
        id: row.id || `${section.id}-${index}`,
        completed: !!row.completed,
      }))
    : [
        {
          id: section.id,
          description: section.description,
          route: section.route,
          completed: !!section.completed,
        },
      ]

  return {
    ...section,
    completed: !!section.completed,
    rows: normalizedRows,
  }
}

const buildCard = (pageText, sectionsFactory) => ({
  ...pageText,
  sections: sectionsFactory().map(normalizeSection),
})

const cards = ref([
  buildCard(requestPageText(), requestSections),
  buildCard(automationPageText(), automationSections),
  buildCard(usersOrganizationPageText(), usersOrganizationSections),
  buildCard(supportChannelsPageText(), supportChannelsSections),
  buildCard(organizationPageText(), organizationSections),
  buildCard(serviceCatalogPageText(), serviceCatalogSections),
  buildCard(problemManagementPageText(), problemManagementSections),
  buildCard(changeManagementPageText(), changeManagementSections),
  buildCard(releaseManagementPageText(), releaseManagementSections),
  buildCard(assetManagementPageText(), assetManagementSections),
  buildCard(supplierManagementPageText(), supplierManagementSections),
  buildCard(cmdbPageText(), cmdbSections),
  buildCard(discoveryAgentsPageText(), discoveryAgentsSections),
  buildCard(endpointManagementPageText(), endpointManagementSections),
  buildCard(contractManagementPageText(), contractManagementSections),
  buildCard(knowledgePageText(), knowledgeSections),
  buildCard(purchaseManagementPageText(), purchaseManagementSections),
  buildCard(patchManagementPageText(), patchManagementSections),
  buildCard(vulnerabilityManagementPageText(), vulnerabilityManagementSections),
  buildCard(projectManagementPageText(), projectManagementSections),
  buildCard(taskManagementPageText(), taskManagementSections),
])

const completedSections = computed(() => {
  const savedById = new Set(setupCompletedSections.value || [])
  for (const card of guidedTour.value?.newSetupGuideDetails || []) {
    for (const section of card.sections || []) {
      if (section.completed) {
        savedById.add(section.id)
      }
    }
  }
  return savedById
})

watch(
  completedSections,
  (completed) => {
    const savedDetails = guidedTour.value?.newSetupGuideDetails

    cards.value.forEach((card) => {
      const savedCard = savedDetails?.find((c) => c.id === card.id)

      card.sections.forEach((section) => {
        const isCompleted = completed.has(section.id)
        const savedSection = savedCard?.sections?.find((s) => s.id === section.id)

        if (isCompleted) {
          section.completed = true
          section.rows?.forEach((row) => {
            row.completed = true
          })
        } else if (savedSection?.rows) {
          section.rows?.forEach((row) => {
            const savedRow = savedSection.rows.find((r) => r.id === row.id)
            row.completed = savedRow ? !!savedRow.completed : false
          })
          section.completed = areAllRowsCompleted(section)
        }
      })
    })
  },
  { immediate: true }
)

const availableModules = computed(() => licenseAvailableModules.value || [])

const moduleAccessRules = {
  request_management: {
    licenses: [Constants.REQUEST],
  },
  service_catalog: {
    licenses: [Constants.SERVICE_CATALOG],
  },
  problem_management: {
    licenses: [Constants.PROBLEM],
  },
  change_management: {
    licenses: [Constants.CHANGE],
  },
  release_management: {
    licenses: [Constants.RELEASE],
  },
  asset_management: {
    licenses: [Constants.ASSET],
  },
  supplier_management: {
    licenses: [Constants.ASSET, Constants.CMDB],
  },
  cmdb: {
    licenses: [Constants.CMDB],
  },
  discovery_agents: {
    licenses: [Constants.ASSET, Constants.CMDB, Constants.PATCH],
  },
  endpoint_management: {
    licenses: [Constants.VULN, Constants.PATCH],
  },
  contract_management: {
    licenses: [Constants.CONTRACT],
  },
  purchase_management: {
    licenses: [Constants.PURCHASE],
  },
  patch_management: {
    licenses: [Constants.PATCH, Constants.DEPLOYMENT],
  },
  vulnerability_management: {
    licenses: [Constants.VULN],
  },
  project_management: {
    licenses: [Constants.PROJECT],
  },
  task_management: {
    licenses: [Constants.TASK],
  },
}

const hasLicense = (rule) => {
  if (rule?.licenseOptional || !rule?.licenses?.length) return true
  return rule.licenses.some((moduleName) => availableModules.value.includes(moduleName))
}

const hasModuleAccess = (moduleId) => {
  const rule = moduleAccessRules[moduleId]
  if (!rule) {
    return true
  }
  return hasLicense(rule)
}

const visibleCards = computed(() => {
  // Filter cards by permissions first, then by content availability
  return cards.value.filter((card) => {
    if (!hasModuleAccess(card.id)) return false

    // Only show card if it has at least one visible section with visible rows
    const visibleSections = getVisibleSections(card)
    return visibleSections.length > 0
  })
})

const defaultActiveCard = computed(() => {
  const firstCard = visibleCards.value[0]
  return firstCard ? [firstCard.id] : []
})

const overallProgress = computed(() => {
  const stats = visibleCards.value.reduce(
    (result, card) => {
      const visibleSections = getVisibleSections(card)
      if (visibleSections.length > 0) {
        result.total += 1
        if (visibleSections.every((section) => section.completed)) {
          result.completed += 1
        }
      }
      return result
    },
    { completed: 0, total: 0 }
  )
  return stats
})

const overallProgressText = computed(() => {
  const { completed, total } = overallProgress.value
  return `${completed}/${total} ${t('overall_completed')}`
})

const getCardProgress = (card) => {
  const visibleSections = getVisibleSections(card)
  const total = visibleSections.length
  const completed = visibleSections.filter((section) => section.completed).length
  return { completed, total }
}

const renderProgress = (card) => {
  const { completed, total } = getCardProgress(card)
  return `${completed}/${total} ${t('section_completed')}`
}

const getCardCompletionPercent = (card) => {
  const { completed, total } = getCardProgress(card)
  return total ? (completed / total) * 100 : 0
}

const getSectionRows = (section) =>
  (section.rows || []).filter(
    (row) => !row.isModuleAvailable || row.isModuleAvailable(availableModules.value)
  )

const getVisibleSections = (card) =>
  card.sections.filter((section) => getSectionRows(section).length > 0)

const areAllRowsCompleted = (section) =>
  section.rows?.length ? section.rows.every((row) => row.completed) : !!section.completed

const persistSetupProgress = async (sectionId) => {
  const updatedSections = uniq([...(setupCompletedSections.value || []), sectionId])

  await updateGuidedTour({
    id: guidedTour.value?.id,
    setupCompletedSections: updatedSections,
    newSetupGuideDetails: cards.value,
  })
}

const markRowCompleted = (cardId, sectionId, rowId) => {
  if (!rowId) return false

  // Find the card and section by index to ensure reactivity
  const cardIndex = cards.value.findIndex((c) => c.id === cardId)
  if (cardIndex === -1) return false

  const sectionIndex = cards.value[cardIndex].sections.findIndex((s) => s.id === sectionId)
  if (sectionIndex === -1) return false

  const section = cards.value[cardIndex].sections[sectionIndex]
  const rowIndex = section.rows?.findIndex((r) => r.id === rowId)
  if (rowIndex === -1 || rowIndex === undefined) return false

  // Mark the row as completed (only if not already completed)
  if (!section.rows[rowIndex].completed) {
    section.rows[rowIndex].completed = true
  }

  // Check if all rows in this section are now completed
  const allRowsCompleted = areAllRowsCompleted(section)

  // Update section completion status only if all rows are completed
  if (allRowsCompleted) {
    section.completed = true
  }

  return allRowsCompleted
}

const markSectionCompleted = async (cardId, sectionId) => {
  const card = cards.value.find((c) => c.id === cardId)
  if (!card) return

  const section = card.sections.find((s) => s.id === sectionId)
  if (!section || section.completed) return

  section.completed = true
  section.rows?.forEach((row) => {
    row.completed = true
  })

  await persistSetupProgress(sectionId)
}

const handleSetup = async (sectionRow, cardId, sectionId) => {
  if (!cardId || !sectionId) return

  // Mark the row as completed and check if all rows are now completed
  const sectionCompleted = markRowCompleted(cardId, sectionId, sectionRow?.id)

  // Save progress to database
  if (sectionCompleted) {
    await persistSetupProgress(sectionId)
  } else {
    await updateGuidedTour({
      id: guidedTour.value?.id,
      setupCompletedSections: setupCompletedSections.value || [],
      newSetupGuideDetails: cards.value,
    })
  }
}

const handleSetupClick = async (row, cardId, sectionId) => {
  await handleSetup(row, cardId, sectionId)
}

const handleSkip = async () => {
  if (skipPermanently.value) {
    await updatePreference({
      isSetupCompleted: true,
    })
  }
  router.push(modulesStore.getModuleRoute('dashboard') || { name: 'dashboard' })
}
</script>

<style scoped>
:deep(.ant-collapse) {
  background: transparent !important;
}

:deep(.ant-collapse-arrow) {
  transform: translateY(15px);
}

:deep(.ant-collapse-expand-icon svg) {
  color: var(--neutral-regular) !important;
}

:deep(.ant-collapse-item:last-child) {
  border-bottom: none !important;
  border-radius: 10px !important;
}
</style>

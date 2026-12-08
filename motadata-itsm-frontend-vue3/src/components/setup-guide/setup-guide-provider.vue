<template>
  <slot />
</template>

<script setup>
/**
 * @migrated 2025-01-22
 * @from Vue 2 Options API with Vuex
 * @changes
 * - Converted to Composition API with <script setup>
 * - Migrated from Vuex to Pinia
 * - Updated import patterns for Vue 3
 * - Replaced $router and $modules with composables
 * - Implemented provide/inject pattern for Vue 3
 * @preserved All business logic and UI structure
 */

import { ref, computed, provide, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@state/modulesStore'
import uniq from 'lodash/uniq'
import findIndex from 'lodash/findIndex'
import cloneDeep from 'lodash/cloneDeep'
import { useGuidedTourStore } from '@state/guided-tour/guidedTourStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'

// Component name
defineOptions({
  name: 'SetupGuideProvider',
})

// Composables
const router = useRouter()
const modulesStore = useModulesStore()
const guidedTourStore = useGuidedTourStore()
const preferenceStore = usePreferenceStore()

// Reactive data
const sections = ref([])
const guideType = ref(undefined)
const currentSectionId = ref(undefined)
const currentStepId = ref(undefined)
const isCurrentGuideCompleted = ref(false)

// Computed properties from stores
const setupCompletedSections = computed(() => guidedTourStore.setupCompletedSections || [])
const setupCompletedSteps = computed(() => guidedTourStore.setupCompletedSteps || [])
const setupCompletedGuides = computed(() => guidedTourStore.setupCompletedGuides || [])

const currentSection = computed(() => {
  const index = findIndex(sections.value, { id: currentSectionId.value })
  return sections.value[index]
})

const currentStep = computed(() => {
  if (currentStepId.value && currentSection.value) {
    const steps = currentSection.value.steps
    const index = findIndex(steps, { id: currentStepId.value })
    if (index >= 0) {
      return steps[index]
    }
  }
  return undefined
})

// Methods
const handleUpdatePartialGuidedTour = async (data) => {
  return await guidedTourStore.updateGuidedTour(data)
}

const init = (guideTypeParam, sectionsParam) => {
  guideType.value = guideTypeParam
  sections.value = Object.freeze(cloneDeep(sectionsParam))
  const completedSectionsList = setupCompletedSections.value
  const nextPossibleSection = sectionsParam.find(
    (s) => completedSectionsList.includes(s.id) === false
  )
  if (nextPossibleSection) {
    isCurrentGuideCompleted.value = false
    currentSectionId.value = nextPossibleSection.id
    const completedStepsList = setupCompletedSteps.value
    const nextPossibleStep = nextPossibleSection.steps.find(
      (step) => completedStepsList.includes(step.id) === false
    )
    if (nextPossibleStep) {
      currentStepId.value = nextPossibleStep.id
    } else {
      moveToNextSection()
    }
  } else {
    isCurrentGuideCompleted.value = true
    currentSectionId.value = sections.value[0].id
    currentStepId.value = sections.value[0].steps[0].id
  }
}

const goToSection = (id) => {
  const index = findIndex(sections.value, { id })
  const section = sections.value[index]
  if (section) {
    currentSectionId.value = section.id
    currentStepId.value = section.steps[0] ? section.steps[0].id : undefined
  }
}

const goToStep = (id) => {
  currentStepId.value = id
}

const moveToNextSection = async (allowCompleteGuide = true) => {
  const index = findIndex(sections.value, { id: currentSectionId.value })
  const nextSection = sections.value[index + 1]
  if (nextSection) {
    isCurrentGuideCompleted.value = !!setupCompletedSections.value.includes(nextSection.id)
    currentSectionId.value = nextSection.id
    currentStepId.value = nextSection.steps[0] ? nextSection.steps[0].id : undefined
    return await handleUpdatePartialGuidedTour({
      setupCompletedSteps: uniq([
        ...setupCompletedSteps.value,
        ...sections.value[index].steps.map((i) => i.id),
      ]),
      setupCompletedSections: uniq([
        ...(setupCompletedSections.value || []),
        sections.value[index].id,
      ]),
    })
  } else {
    if (allowCompleteGuide) {
      return await completeGuide()
    } else {
      return Promise.resolve()
    }
  }
}

const moveToNextStep = async () => {
  const index = findIndex(sections.value, { id: currentSectionId.value })
  const currentSectionItem = sections.value[index]
  if (currentSectionItem) {
    const stepIndex = findIndex(currentSectionItem.steps, {
      id: currentStepId.value,
    })
    const nextStep = currentSectionItem.steps[stepIndex + 1]
    if (nextStep) {
      currentStepId.value = nextStep.id
      return await handleUpdatePartialGuidedTour({
        setupCompletedSteps: uniq([
          ...(setupCompletedSteps.value || []),
          currentSectionItem.steps[stepIndex].id,
        ]),
      })
    } else {
      return await moveToNextSection()
    }
  }
}

const completeGuide = async () => {
  return await handleUpdatePartialGuidedTour({
    setupCompletedGuides: uniq(
      [...(setupCompletedGuides.value || []), guideType.value].filter(Boolean)
    ),
    setupCompletedSections: uniq(
      [...(setupCompletedSections.value || []), ...sections.value.map(({ id }) => id)].filter(
        Boolean
      )
    ),
    setupCompletedSteps: uniq(
      [
        ...(setupCompletedSteps.value || []),
        ...sections.value.reduce((prev, { steps }) => [...prev, ...steps.map(({ id }) => id)], []),
      ].filter(Boolean)
    ),
  }).then(() => {
    isCurrentGuideCompleted.value = true
    sections.value = []
    currentSectionId.value = undefined
    currentStepId.value = undefined
    router.replace(modulesStore.getModuleRoute('product-setup'))
  })
}

const skipGuidePermanently = async () => {
  return await preferenceStore
    .updatePreference({
      isSetupCompleted: true,
    })
    .then(() => {
      sections.value = []
      currentSectionId.value = undefined
      currentStepId.value = undefined
      router.replace(modulesStore.getModuleRoute('dashboard'))
    })
}

// Lifecycle
onMounted(() => {
  guidedTourStore.fetch()
})

// Provide setup guide context
const setupGuideContext = {
  // Methods
  moveToNextSection,
  moveToNextStep,
  goToSection,
  goToStep,
  skipGuidePermanently,
  completeGuide,
  init,

  // Computed properties
  get sections() {
    return sections.value
  },
  get currentSection() {
    return currentSection.value
  },
  get currentStep() {
    return currentStep.value
  },
  get guideType() {
    return guideType.value
  },
  get isCurrentGuideCompleted() {
    return isCurrentGuideCompleted.value
  },
}

provide('setupGuideContext', setupGuideContext)
</script>

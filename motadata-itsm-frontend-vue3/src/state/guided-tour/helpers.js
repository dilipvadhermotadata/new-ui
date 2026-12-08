import { storeToRefs } from 'pinia'
import { useGuidedTourStore } from './guidedTourStore'

export const useGuidedTourComputed = () => {
  const store = useGuidedTourStore()
  const {
    guidedTour,
    setupCompleted,
    setupCompletedSteps,
    setupCompletedSections,
    setupCompletedGuides,
  } = storeToRefs(store)

  return {
    guidedTour,
    setupCompleted,
    setupCompletedSteps,
    setupCompletedSections,
    setupCompletedGuides,
  }
}

export const useGuidedTourMethods = () => {
  const store = useGuidedTourStore()
  return {
    updateGuidedTour: store.updateGuidedTour,
    fetchGuidedTour: store.fetch,
    destroyGuidedTour: store.destroy,
  }
}

export { useGuidedTourStore }

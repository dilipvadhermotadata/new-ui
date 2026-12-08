export function transformGuidedTour(guidedTour) {
  return {
    id: guidedTour.id,
    setupCompleted: guidedTour.setupCompleted,
    setupCompletedSteps: guidedTour.setupCompletedSteps,
    setupCompletedSections: guidedTour.setupCompletedSections,
    setupCompletedGuides: guidedTour.setupCompletedGuides,
    newSetupGuideDetails: guidedTour.newSetupGuideDetails,
  }
}

export function transformGuidedTourForServer(guidedTour) {
  // Transform newSetupGuideDetails to include section and row completion data
  const transformNewSetupGuideDetails = (guideDetails) => {
    if (!Array.isArray(guideDetails)) {
      return guideDetails
    }
    const completedSectionsList = guidedTour.setupCompletedSections || []

    return guideDetails.map((guide) => ({
      id: guide.id,
      sections: (guide.sections || []).map((section) => ({
        id: section.id,
        completed: !!(section.completed || completedSectionsList.includes(section.id)),
        rows: (section.rows || []).map((row) => ({
          id: row.id,
          completed: !!row.completed,
        })),
      })),
    }))
  }

  return {
    id: guidedTour.id,
    setupCompleted: guidedTour.setupCompleted,
    setupCompletedSteps: guidedTour.setupCompletedSteps,
    setupCompletedSections: guidedTour.setupCompletedSections,
    setupCompletedGuides: guidedTour.setupCompletedGuides,
    newSetupGuideDetails: transformNewSetupGuideDetails(guidedTour.newSetupGuideDetails),
  }
}

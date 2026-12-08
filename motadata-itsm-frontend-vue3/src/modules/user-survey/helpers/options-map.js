import { DESIGN, READYTOLAUNCH, LIVE, EXPIRED, CLOSED, CANCELLED } from './utils'

// Same keys the survey status picker translates, so the detail reads as the list does.
export const SURVEY_STATUS_LABEL_KEY = {
  [DESIGN]: 'design',
  [READYTOLAUNCH]: 'ready_to_launch',
  [LIVE]: 'live',
  [EXPIRED]: 'expired',
  [CLOSED]: 'closed',
  [CANCELLED]: 'cancelled',
}

export const surveyStatusColor = () => ({
  [DESIGN]: 'var(--neutral-regular)',
  [READYTOLAUNCH]: 'var(--primary)',
  [LIVE]: 'var(--secondary-green)',
  [EXPIRED]: 'var(--secondary-orange)',
  [CLOSED]: 'var(--neutral-light)',
  [CANCELLED]: 'var(--secondary-red)',
})

// Matches the survey source picker's options.
export const SURVEY_SOURCE_LABEL_KEY = {
  manual: 'manual',
  scheduler: 'scheduler',
}

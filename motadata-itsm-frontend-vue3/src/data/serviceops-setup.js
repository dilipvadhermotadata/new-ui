const STEP_KEYS = ['step-1-welcome', 'step-2-branding', 'step-3-email', 'step-4-technician-invites']

const DEFAULT_STEP_STATE = {
  status: 'pending',
}

const TECHNICIAN_INVITES_STEP_KEY = 'step-4-technician-invites'

function cloneDefaultState() {
  return STEP_KEYS.reduce((acc, key) => {
    acc[key] = { ...DEFAULT_STEP_STATE }
    if (key === TECHNICIAN_INVITES_STEP_KEY) {
      acc[key].technician_invites = []
    }
    return acc
  }, {})
}

export function transformProductWizard(wizard = {}) {
  const normalized = cloneDefaultState()

  STEP_KEYS.forEach((key) => {
    if (wizard[key] && typeof wizard[key] === 'object') {
      normalized[key] = {
        ...normalized[key],
        ...wizard[key],
      }

      if (key === TECHNICIAN_INVITES_STEP_KEY) {
        normalized[key].technician_invites = Array.isArray(wizard[key].technician_invites)
          ? wizard[key].technician_invites
          : []
      }
    }
  })

  return normalized
}

export function transformProductWizardForServer(wizard = {}) {
  return wizard || {}
}

export function transformTechnicianInviteForServer(invite = {}) {
  return invite || {}
}

export function transformTechnicianInvite(invite = {}) {
  return invite || {}
}

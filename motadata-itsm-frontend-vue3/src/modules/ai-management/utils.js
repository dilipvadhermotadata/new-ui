import { formatDateTime } from '@/utils/date'

export const AI_KNOWLEDGE_STATUS_LABELS = {
  crawling: 'Crawling',
  crawled: 'Crawled',
  chunking: 'Chunking',
  embedding: 'Embedding',
  completed: 'Completed',
  idle: 'Idle',
  failed: 'Failed',
}

export const getStatusVariant = (status) => {
  const normalizedStatus = status?.toLowerCase()
  if (normalizedStatus === 'indexed' || normalizedStatus === 'completed') return 'success'
  if (
    normalizedStatus === 'processing' ||
    normalizedStatus === 'crawl in progress' ||
    normalizedStatus === 'crawling' ||
    normalizedStatus === 'chunking' ||
    normalizedStatus === 'embedding'
  )
    return 'warning'
  if (normalizedStatus === 'failed') return 'error'
  if (normalizedStatus === 'crawled') return 'info'
  return 'default'
}

export const getFormattedSchedule = (schedule, t) => {
  if (!schedule) return null
  const { frequency, recurringDay, recurringDate, recurringMonth, startAt, recurringHour } =
    schedule

  let timeStr = ''
  if (startAt && frequency === 'once') {
    timeStr = formatDateTime(startAt, 'hh:mm A')
  } else if (recurringHour !== undefined) {
    const d = new Date()
    d.setHours(recurringHour, 0, 0, 0)
    timeStr = formatDateTime(d, 'hh:mm A')
  }

  if (frequency === 'once') {
    return `${t('once')} ${startAt ? formatDateTime(startAt) : ''}`
  }

  if (frequency === 'daily') {
    return `${t('daily')} ${t('at')} ${timeStr}`
  }

  if (frequency === 'weekly') {
    const days = [
      t('sunday'),
      t('monday'),
      t('tuesday'),
      t('wednesday'),
      t('thursday'),
      t('friday'),
      t('saturday'),
    ]
    const dayStr = Array.isArray(recurringDay) ? recurringDay.map((d) => days[d]).join(', ') : ''
    return `${t('weekly')} ${t('on')} ${dayStr} ${t('at')} ${timeStr}`
  }

  if (frequency === 'monthly') {
    const monthStr = recurringMonth ? `${t('every')} ${recurringMonth} ${t('months')}` : ''
    const dateStr = recurringDate ? `${t('on_date')} ${recurringDate}` : ''
    return `${monthStr} ${dateStr} ${t('at')} ${timeStr}`
  }

  return null
}

export const isUrl = (url) => {
  if (!url) return false
  return /^https?:\/\//.test(url)
}

// Import SVG files as raw content
export const robotAvatarModules = import.meta.glob('@/assets/images/RobotAvatar*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
})

/**
 * Convert raw SVG content to File object
 * @param {string} svgContent
 * @param {string} fileName
 * @returns {File}
 */
export const svgContentToFile = (svgContent, fileName) => {
  const blob = new Blob([svgContent], { type: 'image/svg+xml' })
  return new File([blob], fileName, { type: 'image/svg+xml' })
}

/**
 * Gets a robot avatar info by path/module
 * @param {string} path
 * @param {any} module
 * @returns {object|null}
 */
export const getRobotAvatarInfo = (path, module) => {
  const match = path.match(/RobotAvatar(\d+)\.svg$/)
  if (match) {
    const avatarNumber = match[1]
    let svgContent = null
    if (typeof module === 'string') {
      svgContent = module
    } else if (module?.default) {
      svgContent =
        typeof module.default === 'string' ? module.default : module.default?.default || null
    } else if (module) {
      svgContent = module
    }

    if (svgContent) {
      const fileName = `RobotAvatar${avatarNumber}.svg`
      const file = svgContentToFile(svgContent, fileName)

      return {
        id: `robot-${avatarNumber}`,
        name: `Robot Avatar ${avatarNumber}`,
        file: file,
        type: 'image',
      }
    }
  }
  return null
}

/**
 * Gets a random robot avatar as a File object with metadata
 * @returns {Promise<{id: string, name: string, file: File, type: string} | null>}
 */
export const getRandomRobotAvatar = () => {
  try {
    const avatarEntries = Object.entries(robotAvatarModules)
    if (avatarEntries.length === 0) return null

    const randomIndex = Math.floor(Math.random() * avatarEntries.length)
    const [path, module] = avatarEntries[randomIndex]

    return getRobotAvatarInfo(path, module)
  } catch (error) {
    console.error('Error generating random avatar:', error)
    return null
  }
}

/**
 * Gets all predefined robot avatars
 * @returns {Array}
 */
export const getPredefinedRobotAvatars = () => {
  const avatars = []
  const avatarEntries = Object.entries(robotAvatarModules)

  avatarEntries.forEach(([path, module]) => {
    const info = getRobotAvatarInfo(path, module)
    if (info) {
      avatars.push({
        ...info,
        previewUrl: URL.createObjectURL(info.file),
      })
    }
  })

  avatars.sort((a, b) => {
    const numA = parseInt(a.id.replace('robot-', ''), 10)
    const numB = parseInt(b.id.replace('robot-', ''), 10)
    return numA - numB
  })

  return avatars
}

export const getStatusTooltip = (statusLabel) => {
  if (statusLabel === 'crawling') {
    return 'crawling_help'
  } else if (statusLabel === 'chunking') {
    return 'chunking_help'
  } else if (statusLabel === 'embedding') {
    return 'embedding_help'
  } else if (statusLabel === 'completed') {
    return 'completed_help'
  } else if (statusLabel === 'failed') {
    return 'failed_help'
  } else if (statusLabel === 'idle') {
    return 'idle_help'
  } else if (statusLabel === 'crawled') {
    return 'crawled_help'
  }
  return statusLabel
}

export const formatNumber = (num) => {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(num)
}

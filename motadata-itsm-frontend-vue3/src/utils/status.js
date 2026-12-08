import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
const __t = getRootTranslator()
const __tc = getRootPluaralTranslator()

export let DraftPublishedStatusOptions = () => [
  { text: __tc('draft'), key: 'draft', color: '#7b8fa5' },
  { text: __tc('published'), key: 'published', color: '#89c540' },
]

export let KnowledgeStatusOptions = () => [
  { text: __tc('draft'), key: 'draft', color: '#7b8fa5' },
  { text: __tc('published'), key: 'published', color: '#89c540' },
  { text: __tc('expired'), key: 'expired', color: '#f04e3e' },
]

export const changeStages = () => [
  { text: __tc('submitted'), key: 'submitted' },
  { text: __tc('planning'), key: 'planning' },
  { text: __tc('approval'), key: 'approval' },
  { text: __tc('implementation'), key: 'implementation' },
  { text: __tc('review'), key: 'review' },
]

export const stageConstants = {
  REVIEW: 'review',
  PLANNING: 'planning',
  BUILD: 'build',
  TESTING: 'testing',
  DEPLOYMENT: 'deployment',
  APPROVAL: 'approval',
}

export const releaseStages = () => [
  { text: __tc('submitted'), key: 'submitted' },
  { text: __tc('planning'), key: 'planning' },
  { text: __tc('approval'), key: 'approval' },
  { text: __tc('build'), key: 'build' },
  { text: __tc('testing'), key: 'testing' },
  { text: __tc('deployment'), key: 'deployment' },
  { text: __tc('review'), key: 'review' },
]

/**
 * Display label for a Change/Release stage key.
 *
 * The lists above feed stage PICKERS, so they stop at Review — a status can be
 * configured into those stages and no further. A ticket still reports the
 * closing stage it ends in, which read as the raw key ("close") wherever a
 * label was resolved straight off those lists.
 */
export const ticketStageLabel = (moduleName, stageKey) => {
  if (!stageKey) return ''
  const stages = moduleName === 'release' ? releaseStages() : changeStages()
  const match = stages.find((s) => s.key === stageKey)
  if (match) return match.text
  if (stageKey === 'close') return __t('closed')
  return stageKey
}

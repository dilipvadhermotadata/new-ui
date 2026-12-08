/**
 * Extension → badge palette for the redesigned attachment cards. The groups and
 * colours are the reference prototype's, kept as literals rather than theme
 * tokens: they are a fixed file-type code (PDF red, sheets green, images
 * violet…), not part of the themeable surface.
 */
const PALETTES = [
  { match: ['pdf'], bg: '#FEF3F2', text: '#B42318' },
  { match: ['doc', 'docx', 'rtf'], bg: '#EFF8FF', text: '#175CD3' },
  { match: ['xls', 'xlsx', 'csv'], bg: '#ECFDF3', text: '#067647' },
  { match: ['ppt', 'pptx'], bg: '#FFF4ED', text: '#B93815' },
  { match: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'], bg: '#F4F3FF', text: '#5925DC' },
  { match: ['zip', 'rar', '7z', 'tar', 'gz'], bg: '#FEF6E7', text: '#B4690E' },
  { match: ['msg', 'eml'], bg: '#FDF2FA', text: '#C11574' },
]

const FALLBACK = { bg: '#F1F5F9', text: '#475467' }

export function fileExtension(name = '') {
  const parts = String(name).split('.')
  // A name with no dot at all has no extension — `pop()` would return the whole
  // filename and label the badge with it.
  return parts.length > 1 ? parts.pop().toLowerCase() : ''
}

export function fileTypePalette(name) {
  const ext = fileExtension(name)
  return PALETTES.find((p) => p.match.includes(ext)) || FALLBACK
}

/** Badge text: the extension capped at 4 characters, "FILE" when there is none. */
export function fileTypeLabel(name) {
  return fileExtension(name).slice(0, 4).toUpperCase() || 'FILE'
}

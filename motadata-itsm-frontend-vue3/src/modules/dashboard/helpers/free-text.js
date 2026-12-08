import { generateId } from '@utils/id'

// the title is derived from the first line so the tile has a readable name in menus
const firstLine = (html) => {
  const text = new DOMParser().parseFromString(html || '', 'text/html').body.innerText || ''
  const line = (text.split('\n').find((l) => l.trim()) || '').trim()
  return line.length > 48 ? `${line.slice(0, 47).trimEnd()}…` : line
}

// a free text tile owns its content (it has no library item), so "saving" only builds the tile;
// the server stores it when the board is saved
export const buildFreeText = (note) => ({
  ...note,
  id: note.id || generateId(),
  type: 'free_text',
  name: firstLine(note.content),
  canEdit: true,
  canDelete: true,
})

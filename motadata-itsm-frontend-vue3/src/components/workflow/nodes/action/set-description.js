// One numbered "Set …" line per configured action — the auto-description the
// record drawers emit for their node.
export function formatSetDescriptions(descriptions) {
  return (descriptions || [])
    .filter(Boolean)
    .map((desc, index) => `${index + 1}. Set ${String(desc).trim()}`)
    .join('\n')
}

// osName is free text from the agent ("Microsoft Windows 11 Pro", "Ubuntu
// Linux 22.04 LTS", "macOS 14 Sonoma") — no enum to key off, so match the
// three OS families by substring. Falls back to the asset module's generic
// "other" icon for anything unrecognized (BSD, unlisted distros, etc.).
// Resolves to a CustomIcon `name` — see `@modules/asset/icons.js` for the
// underlying SVG exports.
export function osIconName(osName) {
  const name = (osName || '').toLowerCase()
  if (name.includes('mac') || name.includes('darwin')) return 'macosIcon'
  if (
    name.includes('linux') ||
    name.includes('ubuntu') ||
    name.includes('centos') ||
    name.includes('rhel')
  )
    return 'linuxIcon'
  if (name.includes('windows')) return 'windowsIcon'
  return 'otherIcon'
}

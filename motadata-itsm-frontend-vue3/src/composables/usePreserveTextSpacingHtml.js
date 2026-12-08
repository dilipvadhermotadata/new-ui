const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const preserveTextSpaces = (s) =>
  String(s ?? '')
    .replace(/\t/g, '&nbsp;&nbsp;&nbsp;&nbsp;')
    .replace(/ {2,}/g, (spaces) => ' ' + '&nbsp;'.repeat(spaces.length - 1))

export const usePreserveTextSpacingHtml = () => {
  const textToHtml = (text) => {
    if (!text) return ''

    return String(text)
      .split(/\n{2,}/)
      .map(
        (para) =>
          `<p>${preserveTextSpaces(escapeHtml(para.trimEnd())).replace(/\n/g, '<br />')}</p>`
      )
      .join('<p></p>')
  }

  return {
    textToHtml,
  }
}

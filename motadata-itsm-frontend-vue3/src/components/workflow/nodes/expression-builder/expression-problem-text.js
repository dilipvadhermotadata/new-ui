// References stay raw in the document and are only drawn as chips, so copy/paste/undo carry
// the exact saved syntax. Lives here because this file has no imports: the provider loads with
// every workflow page, and expression-language.js would pull the editor and SpEL parser in.
export const REFERENCE_RE = /#\{\{\$\.ReferenceValueRest\.\{\{([^}]+)\}\}\}\}/g

// Editor checks and the server's validate response share these codes; this is the one place
// a code becomes text.
export const PROBLEM_CODE = {
  required: 'REQUIRED',
  unknownFunction: 'UNKNOWN_FUNCTION',
  arity: 'ARITY',
  missingClosingBracket: 'MISSING_CLOSING_BRACKET',
  unexpectedClosingBracket: 'UNEXPECTED_CLOSING_BRACKET',
  unclosedQuote: 'UNCLOSED_QUOTE',
  unknownReference: 'UNKNOWN_REFERENCE',
  parseError: 'PARSE_ERROR',
  typeMismatch: 'TYPE_MISMATCH',
}

const KEY_OF = {
  [PROBLEM_CODE.missingClosingBracket]: 'expression_error_missing_closing_bracket',
  [PROBLEM_CODE.unexpectedClosingBracket]: 'expression_error_unexpected_closing_bracket',
  [PROBLEM_CODE.unclosedQuote]: 'expression_error_unclosed_quote',
  [PROBLEM_CODE.unknownReference]: 'expression_error_unknown_reference',
  [PROBLEM_CODE.parseError]: 'expression_error_parse',
}

export function createProblemDescriber({ t, tc, __t, __tc }) {
  return function describeProblem(code, params = {}) {
    switch (code) {
      case PROBLEM_CODE.required:
        return t('veevalidaion_messages.required', { field: tc('expression') })

      case PROBLEM_CODE.unknownFunction:
        return params.suggestion
          ? __t('expression_error_unknown_function_suggestion', params)
          : __t('expression_error_unknown_function', params)

      case PROBLEM_CODE.arity: {
        // `expected` is a count, or "1 or 2" for an overloaded function; plural either way.
        const expected = Number(params.expected)
        return __tc(
          'expression_error_parameter_count',
          Number.isFinite(expected) ? expected : 2,
          params
        )
      }

      case PROBLEM_CODE.typeMismatch:
        // tc() throws on a missing key, so a response without the types gets the generic text.
        if (params.returnType && params.outputType) {
          return __t('expression_error_type_mismatch', {
            returnType: tc(params.returnType),
            outputType: tc(params.outputType),
          })
        }
    }
    // A code this build does not know — a newer server, or a rejection sent without one.
    return __t(KEY_OF[code] || 'expression_error_invalid', params)
  }
}

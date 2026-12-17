const STRIP_COMMENTS_PATTERN = /(["'`])(?:\\.|(?!\1)[^\\])*\1|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g;

function replaceCommentMatch(match: string): string {
  if (match.startsWith('"') || match.startsWith("'") || match.startsWith("`")) {
    return match;
  }
  return "";
}

export function stripComments(code: string): string {
  return code.replaceAll(STRIP_COMMENTS_PATTERN, replaceCommentMatch);
}

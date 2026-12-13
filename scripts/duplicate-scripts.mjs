// Extract direct keys from a scripts object while respecting nested JSON values.
export function duplicateScriptKeys(packageText) {
  const scriptsStart = packageText.indexOf('"scripts"');
  const open = scriptsStart < 0 ? -1 : packageText.indexOf('{', scriptsStart);
  if (open < 0) return [];

  let depth = 0;
  let inString = false;
  let escaped = false;
  let close = -1;
  for (let i = open; i < packageText.length; i += 1) {
    const char = packageText[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') depth += 1;
    else if (char === '}' && --depth === 0) { close = i; break; }
  }
  if (close < 0) throw new SyntaxError('Unclosed scripts object');

  const keys = [];
  const objectText = packageText.slice(open + 1, close);
  const keyPattern = /(?:^|,)\s*"((?:\\.|[^"\\])*)"\s*:/g;
  for (const match of objectText.matchAll(keyPattern)) keys.push(match[1]);
  return [...new Set(keys.filter((key, index) => keys.indexOf(key) !== index))];
}

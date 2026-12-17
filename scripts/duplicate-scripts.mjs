// Find duplicate direct members of the top-level package.json scripts object.
export function duplicateScriptKeys(packageText) {
  let i = 0;
  const ws = () => { while (/\s/.test(packageText[i] ?? '')) i++; };
  const readString = () => {
    if (packageText[i] !== '"') throw new SyntaxError('Expected JSON string');
    const start = i++;
    while (i < packageText.length) {
      if (packageText[i] === '\\') { i += 2; continue; }
      if (packageText[i++] === '"') return JSON.parse(packageText.slice(start, i));
    }
    throw new SyntaxError('Unclosed JSON string');
  };
  const skip = () => {
    ws();
    if (packageText[i] === '"') { readString(); return; }
    if (packageText[i] === '{' || packageText[i] === '[') {
      const open = packageText[i++], close = open === '{' ? '}' : ']'; ws();
      while (i < packageText.length && packageText[i] !== close) {
        if (open === '{') { readString(); ws(); if (packageText[i++] !== ':') throw new SyntaxError('Expected colon'); }
        skip(); ws(); if (packageText[i] === close) break;
        if (packageText[i++] !== ',') throw new SyntaxError('Expected comma'); ws();
      }
      if (packageText[i++] !== close) throw new SyntaxError('Unclosed JSON value');
      return;
    }
    while (i < packageText.length && !/[\s,}\]]/.test(packageText[i])) i++;
  };
  ws(); if (packageText[i++] !== '{') return [];
  const seenRoot = new Set(), seenScripts = new Set(), duplicates = new Set();
  ws();
  while (i < packageText.length && packageText[i] !== '}') {
    const key = readString(); ws(); if (packageText[i++] !== ':') throw new SyntaxError('Expected colon'); ws();
    const duplicateRoot = seenRoot.has(key);
    seenRoot.add(key);
    if (key === 'scripts' && packageText[i] === '{' && !duplicateRoot) {
      i++; ws();
      while (i < packageText.length && packageText[i] !== '}') {
        const script = readString(); ws(); if (packageText[i++] !== ':') throw new SyntaxError('Expected colon'); skip(); ws();
        if (seenScripts.has(script)) duplicates.add(script);
        seenScripts.add(script);
        if (packageText[i] === '}') break;
        if (i >= packageText.length) throw new SyntaxError('Unclosed scripts object');
        if (packageText[i++] !== ',') throw new SyntaxError('Expected comma'); ws();
      }
      if (packageText[i++] !== '}') throw new SyntaxError('Unclosed scripts object');
    } else skip();
    ws(); if (packageText[i] === '}') break;
    if (i >= packageText.length) throw new SyntaxError('Unclosed JSON object');
    if (packageText[i++] !== ',') throw new SyntaxError('Expected comma'); ws();
  }
  if (packageText[i++] !== '}') throw new SyntaxError('Unclosed JSON object');
  if (packageText.slice(i).trim()) throw new SyntaxError('Invalid JSON');
  return [...duplicates];
}

const pythonHeader = /^(?:async\s+(?:def|for|with)|def|class|if|elif|else|while|for|try|except|finally|with|match|case)\b.*:$/u;
const nativeBraces = new Set(['java','c','cpp']);
const lineStartAt = (value, offset) => offset > 0 ? value.lastIndexOf('\n', offset - 1) + 1 : 0;
const indentationOf = line => /^[\t ]*/u.exec(line)[0];
const indentUnit = (language, indent) => indent.startsWith('\t') ? '\t' : ' '.repeat(language === 'python' || nativeBraces.has(language) ? 4 : 2);

function quoteEnd(value, start, quote) {
  const multiline = quote.length === 3 || quote === '`';
  for (let index = start; index < value.length; index++) {
    if (value[index] === '\\') index++;
    else if (value.startsWith(quote, index)) return index + quote.length;
    else if (!multiline && value[index] === '\n') return index;
  }
  return -1;
}

function maskCommentsAndStrings(prefix, language) {
  const markers = language === 'python' ? /"""|'''|['"#]/gu : /\/\/|\/\*|["'`]/gu;
  const parts = [];
  let cursor = 0;
  for (const item of prefix.matchAll(markers)) {
    const { index } = item;
    if (index < cursor) continue;
    const marker = item[0];
    parts.push(prefix.slice(cursor, index));
    if (marker === '//' || marker === '#') {
      const end = prefix.indexOf('\n', index);
      cursor = end < 0 ? prefix.length : end;
      parts.push(' ');
      continue;
    }
    const comment = marker === '/*';
    const start = index + marker.length;
    const end = comment ? prefix.indexOf('*/', start) : quoteEnd(prefix, start, marker);
    if (end < 0) return null;
    cursor = comment ? end + 2 : end;
    parts.push(prefix.slice(index, cursor).replace(/[^\n]+/gu, ''), comment ? ' ' : '"');
  }
  return parts.join('') + prefix.slice(cursor);
}

function endsWithOpener(prefix, language) {
  const code = maskCommentsAndStrings(prefix, language);
  if (code === null) return false;
  const line = code.slice(code.lastIndexOf('\n') + 1).trim();
  if (language === 'javascript' || nativeBraces.has(language)) return /[({\[]$/u.test(line);
  if (language !== 'python' || !pythonHeader.test(line)) return false;
  let depth = 0;
  for (const char of code) {
    if ('([{'.includes(char)) depth++;
    else if (')]}'.includes(char)) depth--;
  }
  return depth === 0;
}

export function codingEnterEdit(value, start, end, language) {
  const prefix = value.slice(0, start);
  const indent = indentationOf(prefix.slice(lineStartAt(value, start)));
  const text = '\n' + indent + (endsWithOpener(prefix, language) ? indentUnit(language, indent) : '');
  const caret = start + text.length;
  return { start, end, text, selectionStart: caret, selectionEnd: caret };
}

function offsetAfterChanges(offset, changes) {
  let delta = 0;
  for (const { start, end, text } of changes) {
    if (offset < start) break;
    if (offset < end) return start + delta;
    delta += text.length - (end - start);
  }
  return offset + delta;
}

export function codingLineIndentEdit(value, start, end, language, outdent = false) {
  const lastSelected = end > start ? end - 1 : start;
  const changes = [];
  let offset = lineStartAt(value, start);
  while (offset <= lastSelected) {
    const newline = value.indexOf('\n', offset);
    const indent = indentationOf(value.slice(offset, newline < 0 ? value.length : newline));
    const unit = indentUnit(language, indent);
    const removed = outdent ? Math.min(/^ */u.exec(indent)[0].length, unit.length) : 0;
    const removeTo = offset + (outdent && indent.startsWith('\t') ? 1 : removed);
    if (!outdent || removeTo > offset) changes.push({ start: offset, end: removeTo, text: outdent ? '' : unit });
    if (newline < 0) break;
    offset = newline + 1;
  }
  if (!changes.length) return null;

  const first = changes[0].start;
  const last = changes.at(-1).end;
  let cursor = first;
  let text = '';
  for (const change of changes) {
    text += value.slice(cursor, change.start) + change.text;
    cursor = change.end;
  }
  return { start: first, end: last, text,
    selectionStart: offsetAfterChanges(start, changes), selectionEnd: offsetAfterChanges(end, changes) };
}

function fits(source, edit) {
  const limit = source.maxLength;
  return limit < 0 || source.value.length - (edit.end - edit.start) + edit.text.length <= limit;
}

function applyEdit(source, edit) {
  const document = source.ownerDocument;
  const previous = source.value;
  const updated = previous.slice(0, edit.start) + edit.text + previous.slice(edit.end);
  const direction = source.selectionDirection;
  const inputType = edit.text ? 'insertText' : 'deleteContentBackward';
  let reported = false;
  const recordInput = event => {
    // Chromium can report line breaks and their adjoining text as separate input events.
    if (reported || source.value !== updated) event.stopImmediatePropagation();
    else reported = true;
  };
  source.focus({ preventScroll: true });
  source.setSelectionRange(edit.start, edit.end);
  source.addEventListener('input', recordInput, true);
  try {
    document.execCommand?.(edit.text ? 'insertText' : 'delete', false, edit.text);
  } catch {
    // Some browsers reject edits from within a beforeinput handler.
  } finally {
    source.removeEventListener('input', recordInput, true);
  }
  if (source.value === previous) {
    source.setRangeText(edit.text, edit.start, edit.end, 'end');
    reported = false;
  }
  source.setSelectionRange(edit.selectionStart, edit.selectionEnd, direction);
  if (!reported) {
    source.dispatchEvent(new document.defaultView.InputEvent('input', {
      bubbles: true, inputType, data: edit.text || null,
    }));
  }
}

export function bindCodingEditorTyping(source, { language, indentButton, outdentButton, signal }) {
  const options = { signal };
  let composing = false;
  const canEdit = () => !source.readOnly && !source.disabled && !composing;
  source.addEventListener('compositionstart', () => { composing = true; }, options);
  source.addEventListener('compositionend', () => { composing = false; }, options);

  function insertNewline(event) {
    if (!canEdit() || event.defaultPrevented || !event.cancelable || event.isComposing) return;
    const edit = codingEnterEdit(source.value, source.selectionStart, source.selectionEnd, language());
    if (edit.text === '\n' || !fits(source, edit)) return;
    event.preventDefault();
    applyEdit(source, edit);
  }

  function shiftIndentation(outdent) {
    if (!canEdit()) return;
    const edit = codingLineIndentEdit(source.value, source.selectionStart, source.selectionEnd, language(), outdent);
    if (edit && fits(source, edit)) applyEdit(source, edit);
  }

  source.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
      insertNewline(event);
    }
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && ['[',']'].includes(event.key) && canEdit()) {
      event.preventDefault();
      shiftIndentation(event.key==='[');
    }
  }, options);
  source.addEventListener('beforeinput', event => {
    if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') insertNewline(event);
  }, options);

  for (const [button, outdent] of [[indentButton, false], [outdentButton, true]]) {
    button?.addEventListener('pointerdown', event => {
      if (source.ownerDocument.activeElement === source && event.button === 0) event.preventDefault();
    }, options);
    button?.addEventListener('click', () => {
      shiftIndentation(outdent);
    }, options);
  }
}

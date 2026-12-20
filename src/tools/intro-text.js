// The saved file contains just the editable text, with no byte-order mark.
// The preview always reads UTF-8, as specified by the simulated web page.
export function saveText(text, encoding) {
  const encoder = new TextEncoder();
  const groups = Array.from(text, character => {
    const bytes = [];
    if (encoding==='utf-16le') {
      for (let i=0;i<character.length;i++) {
        const unit = character.charCodeAt(i);
        bytes.push(unit & 255,unit >> 8);
      }
    } else bytes.push(...encoder.encode(character));
    return {character,bytes};
  });
  const contents = Uint8Array.from(groups.flatMap(group=>group.bytes));
  return {text, encoding, groups, count:contents.length, preview:new TextDecoder().decode(contents)};
}

export function verifyText(file, text, encoding) {
  if (!file) return {step:1, message:'网页还没有保存的内容。输入“你好”，选择 UTF-8，再点「保存」。'};
  if (file.text!==text || file.encoding!==encoding)
    return {step:2, message:'刷新读取的是上次保存的字节。请先保存改动，再刷新。'};
  if (file.text!=='你好')
    return {step:1, message:'请让正文只有“你好”两个字。空格和标点也会占用字节。'};
  if (file.encoding!=='utf-8')
    return {step:2, message:'网页按 UTF-8 读取，文件却用 UTF-16LE 保存。请改用 UTF-8 重新保存并刷新。'};
  return {step:3, ok:true, message:'两个汉字各占 3 字节。网页用相同的编码读取，显示“你好”。'};
}

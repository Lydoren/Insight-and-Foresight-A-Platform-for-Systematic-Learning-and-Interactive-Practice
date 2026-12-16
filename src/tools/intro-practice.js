export const keyboardTarget = '(a=1)';

export function checkKeyboard(input = '') {
  let index = 0;
  while (index < keyboardTarget.length && input[index] === keyboardTarget[index]) index++;
  const expected = keyboardTarget[index] || '';
  const actual = index < input.length ? String.fromCodePoint(input.codePointAt(index)) : '';
  if (!expected && !actual) {
    return {ok:true, index:-1, expected, actual, message:'五个字符完全一致，括号和等号都对了。'};
  }
  const position = '第 '+(index+1)+' 个字符';
  let message;
  if (/\s/u.test(actual)) {
    message = position+'多了一处空白，请删掉空格或换行。';
  } else if (!expected) {
    message = '右括号后还有字符，请删掉多余的内容。';
  } else if (!actual) {
    message = '接着输入半角的 '+expected+'。';
  } else if (/[！-～]/u.test(actual)) {
    message = position+'是全角字符，切换到半角后输入 '+expected+'。';
  } else if (actual === 'A' && expected === 'a') {
    message = '这里是大写 A，请检查大写锁定键，改成小写 a。';
  } else if (input.slice(index) === keyboardTarget.slice(index+1)) {
    message = position+'漏了 '+expected+'，请在它原来的位置补上。';
  } else {
    message = '请从'+position+'开始检查，这里需要 '+expected+'。';
  }
  return {ok:false, index, expected, actual, message};
}

export function checkFile(folder = '', name = '') {
  const dot = name.lastIndexOf('.');
  const extension = dot > 0 && dot < name.length-1 ? name.slice(dot) : '';
  const hiddenName = extension ? name.slice(0,dot) : name;
  let message = '';
  if (folder !== 'learning-notes') {
    message = folder.toLowerCase() === 'learning-notes'
      ? '文件夹名需要全小写，请写成 learning-notes。'
      : '请把文件夹命名为 learning-notes，两个单词之间用短横线。';
  } else if (/[\\/]/u.test(name)) {
    message = '文件夹已单独指定，文件名栏只填 index.html。';
  } else if (name.toLowerCase() === 'index.html' && name !== 'index.html') {
    message = '请核对大小写，文件名和扩展名都用小写。';
  } else if (name !== 'index.html') {
    if (!extension) message = '请写出完整的文件名 index.html，最后要有 .html。';
    else if (hiddenName.toLowerCase() === 'index.html') {
      message = '隐藏扩展名时看似正确，末尾实际还有 '+extension+'。请显示完整文件名并去掉多余的后缀。';
    } else {
      message = '最后一段扩展名是 '+extension+'。请核对完整文件名 index.html。';
    }
  }
  return {ok:!message, hiddenName, extension, path:folder+'/'+name,
    message:message || '位置和名称都正确。隐藏 .html 后，列表里只会显示 index。'};
}

const image = 'assets/pin.png';

// Only resolve plain relative paths in this practice project. No input becomes a URL.
function resolveImage(input, fromDocs) {
  const stack = fromDocs ? ['docs'] : [];
  const steps = [{part:'', path:stack.join('/'), label:fromDocs ? '从 docs 出发' : '从项目根目录出发'}];
  const result = (message, status = null, label = '未发起请求') =>
    ({ok:status === 200 && stack.join('/') === image, path:stack.join('/'), steps, message, status, label});

  if (!input) return result('请先填写图片相对于当前网页的路径。');
  if (input.startsWith('/') || input.includes(':')) return result('请从当前网页所在的目录出发，使用项目内的相对路径。');
  if (input.includes('\\')) return result('请用正斜线 / 分隔网页路径。');
  if (input.length > 160 || !/^[a-z0-9._/-]+$/iu.test(input) || input.includes('//')) {
    return result('本练习只填目录和文件名，层与层之间用一个 / 分隔。');
  }
  const parts = input.split('/');
  for (const [i,part] of parts.entries()) {
    let label;
    if (part === '..') {
      if (!stack.length) {
        steps.push({part, path:'', label:'已到项目根目录'});
        return result('再往上会离开项目目录，请去掉多余的 ../。');
      }
      stack.pop();
      label = stack.length ? '回到上一级' : '回到项目根目录';
    } else if (part === '.' || !part) {
      label = '留在当前目录';
    } else {
      stack.push(part);
      label = i === parts.length-1 ? '查找文件' : '进入目录';
    }
    steps.push({part, path:stack.join('/'), label});
  }
  const path = stack.join('/');
  if (['.', '..', ''].includes(parts.at(-1))) return result('路径停在目录上，请补上图片文件名。',404,'未找到图片');
  if (path === image) return result('文件名和路径都正确，已找到图片。',200,'图片已加载');
  if (path === 'index.html' || path === 'docs/help.html') {
    return result('读取到了 HTML 网页，请改为指向 PNG 图片。',200,'返回网页');
  }
  let message = '项目中找不到这个文件，请核对 assets 目录和 pin.png 文件名。';
  if (path.toLowerCase() === image) message = '请核对大小写。目录 assets 和图片 pin.png 都用小写。';
  else if (fromDocs && path.startsWith('docs/')) message = '图片和 docs 在不同目录，先用 ../ 回到项目根目录。';
  return result(message,404,'未找到图片');
}

export function tracePath(input = '') {
  const {ok, message, path, steps} = resolveImage(input,true);
  return {ok, message, path, steps};
}

export function checkImage(src = '') {
  const {ok, message, path, status, label} = resolveImage(src,false);
  return {ok, message, path, status, label};
}

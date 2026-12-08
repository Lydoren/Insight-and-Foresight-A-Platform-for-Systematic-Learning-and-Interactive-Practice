import { createQuizPlayer } from './quiz-player.js';
import { checkedQuizDeck } from './quiz-project-model.js';
import { downloadBlob } from './stored-zip.js';

const sheetStyles = `
:root{color-scheme:light;font:16px/1.55 system-ui,sans-serif;color:#152f29;background:#eee3cf}
*,*::before,*::after{box-sizing:border-box}
body{margin:0} button,input{font:inherit} button:disabled{opacity:.55}
:focus-visible{outline:3px solid #318a85;outline-offset:3px}
.quiz-sheet-top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px max(15px,3vw);background:#0c5042;color:#fffaf0}
.quiz-sheet-top h1{margin:0;font:700 clamp(25px,3.5vw,48px)/1.15 Georgia,serif}
.quiz-sheet-top output{color:#fffaf0;font-weight:700;font-size:clamp(15px,1.8vw,23px)}
main{width:min(1080px,100%);display:grid;grid-template-columns:minmax(160px,.64fr) minmax(0,1.36fr);gap:clamp(12px,2.5vw,34px);align-items:stretch;margin:0 auto;padding:clamp(12px,3vw,45px)}
.quiz-sheet-art{width:100%;height:100%;max-height:635px;object-fit:cover;object-position:center;border-radius:5px;border:1px solid #a38b6c}
.quiz-sheet-cover{min-width:0;box-shadow:0 6px 26px #43301420;background:#fff6e5;border:1px solid #8f9c7c;outline:1px solid #8f9c7c;outline-offset:-7px;border-radius:7px;padding:clamp(17px,4vw,49px)}
.quiz-play-question{font-size:clamp(23px,3vw,37px);line-height:1.22;margin:0 0 .6em;border-inline-start:5px solid #18775e;padding-inline-start:.4em;overflow-wrap:anywhere}
.quiz-play-answers{margin:0;padding:0;min-width:0;border:0;display:grid;gap:7px}
.quiz-play-answers legend{margin-block:0 8px;font-weight:650}
.quiz-play-option{display:flex;min-width:0;align-items:center;gap:9px;padding:10px 11px;border:1px solid #ab9f88;border-radius:8px;background:#fff9ed;overflow-wrap:anywhere}
.quiz-play-option:has(input:checked){border-color:#126c56;background:#dcead7}
.quiz-play-option input[type=radio]{width:1.15em;height:1.15em;flex:none;margin:0;accent-color:#126c56}
.quiz-play-option input[type=text]{width:100%;min-width:0;border:1px solid #8a9884;border-radius:6px;background:white;padding:7px}
.quiz-play-option:has(input[type=text]){display:grid}
.quiz-play-actions,.quiz-play-nav{display:grid;gap:8px;align-items:center;margin-block-start:14px}
.quiz-play-actions{grid-template-columns:1fr 1fr}
.quiz-play-nav{grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid #d1c2a4;padding-block-start:12px}
.quiz-play-button{border:1px solid #166553;background:transparent;color:#115745;border-radius:8px;padding:6px;min-height:44px;font-weight:680}
.quiz-play-check{color:#fffaf1;background:#96601a;border-color:#96601a}
.quiz-play-next{background:#0c5042;color:#fffaf0}
.quiz-play-feedback{border-radius:8px;overflow-wrap:anywhere}
.quiz-play-feedback:not(:empty){margin-top:12px;padding:11px 13px;border:1px solid #b7825d;background:#f7e7d5}
.quiz-play-feedback[data-result=correct]{background:#e1eddb;border-color:#86a985}
.quiz-play-feedback p{margin:4px 0} .quiz-play-score{text-align:center;font-weight:680}
.quiz-sheet-note{grid-column:1/-1;margin:0;color:#42554a}
@media(max-width:620px){main{grid-template-columns:1fr} .quiz-sheet-art{max-height:135px;object-position:50% 53%}}
@media(max-width:350px){.quiz-play-nav{grid-template-columns:1fr 1fr}.quiz-play-score{grid-row:2;grid-column:1/-1}}
`;

function scriptData(value) {
  const escaped = { '<': '\\u003c', '>': '\\u003e', '&': '\\u0026', '\u2028': '\\u2028', '\u2029': '\\u2029' };
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/gu, match => escaped[match]);
}

export function createOfflineQuiz(questions, artwork) {
  const deck = checkedQuizDeck(questions);
  const safeArtwork = typeof artwork === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/u.test(artwork) ? artwork : '';
  const art = safeArtwork ? '<img class="quiz-sheet-art" src="' + safeArtwork + '" alt="拾迹带着答题卡在窗边学习">' : '';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'">'
    + '<title>答题学习页</title><style>' + sheetStyles + (art ? '' : 'main{grid-template-columns:minmax(0,1fr);max-width:810px}') + '</style></head>'
    + '<body><header class="quiz-sheet-top"><h1>答题学习页</h1><output id="quiz-progress"></output></header>'
    + '<main>' + art + '<article class="quiz-sheet-cover" id="question" aria-label="答题练习" tabindex="-1"></article>'
    + '<p class="quiz-sheet-note">作答保存在本次打开的页面中。关闭或刷新即清空作答。</p></main>'
    + '<noscript>开启 JavaScript 后可检查答案和切换题目。</noscript>'
    + '<script type="application/json" id="quiz-data">' + scriptData(deck) + '</script>'
    + '<script>(' + createQuizPlayer.toString() + ')().mount(document.getElementById("question"), JSON.parse(document.getElementById("quiz-data").textContent), {progress:document.getElementById("quiz-progress")})</script></body></html>';
}

export async function downloadQuiz(questions) {
  const response = await fetch(new URL('../../assets/studio-quiz-sheet.jpg', import.meta.url));
  if (!response.ok) throw new Error('无法读取离线页面插画。');
  const artwork = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    response.blob().then(blob => reader.readAsDataURL(blob), reject);
  });
  const page = createOfflineQuiz(questions, artwork);
  return downloadBlob(new Blob([page], { type: 'text/html;charset=utf-8' }), '拾迹答题学习页.html');
}

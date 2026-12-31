/**
 * 文件职责：开屏波普拼贴控制、五场景切页与三套过场动画调度、AI 案例切换、下载菜单与视频弹窗。
 * 所属模块：website
 * 依赖边界：只操作本地演示素材与页面动画状态，不提交任何库存操作。
 */
document.documentElement.classList.add('ef-motion');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. 开屏波普几何拼贴（复刻视频 1 · 2–4s） ---------- */
const intro = document.querySelector('#ef-intro');
let introTimer;
function bindIntro(el) {
  el.addEventListener('click', () => {
    clearTimeout(introTimer);
    el.classList.add('is-done');
    document.body.classList.remove('intro-lock');
  });
  introTimer = setTimeout(() => {
    el.classList.add('is-done');
    document.body.classList.remove('intro-lock');
  }, 1500);
}
if (intro) {
  if (reduceMotion) {
    intro.classList.add('is-done');
  } else {
    document.body.classList.add('intro-lock');
    bindIntro(intro);
  }
}
document.querySelector('#replay-intro')?.addEventListener('click', () => {
  const cur = document.querySelector('#ef-intro');
  if (!cur || reduceMotion) return;
  clearTimeout(introTimer);
  const fresh = cur.cloneNode(true);
  fresh.classList.remove('is-done');
  cur.replaceWith(fresh);
  document.body.classList.add('intro-lock');
  bindIntro(fresh);
});

/* ---------- 2. 首屏系统版本下拉菜单 ---------- */
const picker = document.querySelector('.picker');
const toggle = picker.querySelector('#platform-toggle');
const platforms = picker.querySelector('#platform-menu');
function setPicker(open) {
  platforms.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => setPicker(platforms.hidden);
document.addEventListener('click', e => { if (!toggle.contains(e.target)) setPicker(false); });
document.addEventListener('focusin', e => { if (!picker.contains(e.target)) setPicker(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !platforms.hidden) { setPicker(false); toggle.focus(); }
});

/* ---------- 3. 五场景动态舞台（45°斜切刷卡 + 细圆环 + 8x3 像素解码） ---------- */
const tabs = [...document.querySelectorAll('.hub-tab')];
const panels = [...document.querySelectorAll('[data-panel]')];
const stageFx = document.querySelector('#stage-fx');
const fxWord = document.querySelector('#fx-word');
const fxPixels = document.querySelector('#fx-pixels');
const stageCode = document.querySelector('#stage-code');
const stageLabel = document.querySelector('#stage-label');
const fxSub = document.querySelector('#fx-sub');
const sceneLabels = {
  filament: ['01', 'FILAMENT SWATCHES', '#14161a', '#ffe600'],
  hardware: ['02', 'HARDWARE MATRIX', '#ffe600', '#14161a'],
  mobile: ['03', 'LAN ACCESS', '#22262e', '#ffe600'],
  stats: ['04', 'PRICE & STATS', '#ffe600', '#14161a'],
  ai: ['05', 'AI COPILOT', '#14161a', '#ffe600']
};
// 生成 8x3 棋盘像素解码格栅，在幕布退场瞬间交错闪烁消失。
if (fxPixels) {
  for (let i = 0; i < 24; i++) {
    const cell = document.createElement('span');
    cell.style.setProperty('--d', ((i * 21) % 210 + 540) + 'ms');
    fxPixels.appendChild(cell);
  }
}
let activeScene = 'filament', swapTimer, fxTimer;
function runStageFx(sceneKey, tabBtn, swapContent) {
  const [code, label, bg, wordColor] = sceneLabels[sceneKey] || sceneLabels.filament;
  if (tabBtn && !reduceMotion) {
    tabBtn.classList.remove('is-slashing');
    void tabBtn.offsetWidth;
    tabBtn.classList.add('is-slashing');
  }
  const apply = () => {
    panels.forEach(p => { p.hidden = p.dataset.panel !== sceneKey; });
    if (stageCode) stageCode.textContent = code;
    if (stageLabel) stageLabel.textContent = label;
  };
  if (!stageFx || reduceMotion) { apply(); return; }
  clearTimeout(swapTimer);
  clearTimeout(fxTimer);
  stageFx.style.setProperty('--fx-bg', bg);
  stageFx.style.setProperty('--fx-word-color', wordColor);
  if (fxWord) fxWord.textContent = tabBtn?.dataset.word || label;
  if (fxSub) fxSub.textContent = `FILAMENT VAULT // MODULE ${code}`;
  stageFx.classList.remove('is-playing');
  void stageFx.offsetWidth;
  stageFx.classList.add('is-playing');
  if (swapContent) swapTimer = setTimeout(apply, 460);
  fxTimer = setTimeout(() => stageFx.classList.remove('is-playing'), 1020);
}
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    const key = tab.dataset.scene;
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    activeScene = key;
    runStageFx(key, tab, true);
  });
}
document.querySelector('#replay-stage')?.addEventListener('click', () => {
  const btn = tabs.find(t => t.dataset.scene === activeScene);
  runStageFx(activeScene, btn, false);
});

/* ---------- 4. AI 面板内 4 案例切换 ---------- */
const aiBtns = [...document.querySelectorAll('[data-example]')];
const aiImg = document.querySelector('#ai-img');
for (const btn of aiBtns) {
  btn.addEventListener('click', () => {
    aiBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    if (aiImg) {
      aiImg.src = '/media/' + btn.dataset.example + '.webp';
      aiImg.alt = '示例对话 · ' + btn.textContent.trim();
    }
    runStageFx('ai', null, false);
  });
}

/* ---------- 5. 滚动揭幕 & 视频弹窗 ---------- */
const revealItems = [...document.querySelectorAll('[data-reveal]')];
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealItems.forEach(el => el.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
  revealItems.forEach(el => observer.observe(el));
}
const movie = document.querySelector('#movie');
if (movie) {
  const video = movie.querySelector('video');
  document.querySelector('#watch').onclick = () => {
    movie.showModal();
    video.play().catch(() => { /* 部分移动浏览器仅允许点击原生控件播放。 */ });
  };
  movie.addEventListener('close', () => video.pause());
}

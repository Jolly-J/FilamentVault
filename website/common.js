/**
 * 文件职责：导航、平台选择、同站下载、复制与预览。
 * 所属模块：website
 * 依赖边界：只操作当前页面，既不读取真实库存，也不向外发送访客信息。
 */
const $ = s => document.querySelector(s);
const menu = $('#menu');
const navbar = $('#primary');
const download = $('#download');
const lightbox = $('#lightbox');
const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function toggleMenu(open) {
  navbar.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
}
function choose(os) {
  document.querySelectorAll('[data-os]').forEach(el=>el.hidden = el.dataset.os!==os);
  document.querySelectorAll('[data-platform]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.platform===os)));
}
function showDownloads(os) {
  $('#mobile-hint').hidden=!mobile;
  $('#site-address').textContent=location.origin+'/#download';
  choose(os || (!mobile && /mac/i.test(navigator.platform) ? 'mac':'win'));
  download.showModal();
}
menu.onclick=()=>toggleMenu(!navbar.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false);});
let timeout;
async function copy(id) {
  const source=document.getElementById(id);
  try {
    await navigator.clipboard.writeText(source.textContent.trim());
    $('#notice').textContent='已复制';
  }catch{
    const range=document.createRange();
    range.selectNodeContents(source);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $('#notice').textContent='已选中文字，请手动复制';
  }
  const holder=document.querySelector('dialog[open]') || document.body;
  holder.append($('#notice'));
  clearTimeout(timeout);
  timeout=setTimeout(()=>{$('#notice').textContent='';},2200);
}
document.addEventListener('click', e=>{
  const el=e.target.closest('button,a,dialog');
  if(!e.target.closest('#menu'))toggleMenu(false);
  if(!el)return;
  if(el.matches('[data-get]')){e.preventDefault();showDownloads(el.dataset.get);}
  if(el.dataset.platform)choose(el.dataset.platform);
  if(el.dataset.copy)copy(el.dataset.copy);
  if(el.hasAttribute('data-zoom')){
    const src=el.querySelector('img');
    lightbox.querySelector('img').src=src.currentSrc || src.src;
    lightbox.querySelector('img').alt=src.alt;
    lightbox.showModal();
  }
  if(el.matches('[data-close],dialog a[href*="/manual/"]'))el.closest('dialog').close();
  if(el.tagName==='DIALOG'&&e.target===el){
    const r=el.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
  }
});
if(location.hash==='#download')showDownloads();
download.addEventListener('close',()=>{
  if(location.hash==='#download')history.replaceState(null,'',location.pathname+location.search);
});

/**
 * 文件职责：页面内全文检索、章节定位及移动目录。
 * 所属模块：website/manual
 * 依赖边界：仅索引已呈现的中文手册正文，关键词保留在当前浏览器。
 */
const toc=document.querySelector('#toc');
const menuButton=document.querySelector('#chapters');
const input=document.querySelector('#search');
const results=document.querySelector('#results');
const links=[...toc.querySelectorAll('a')];
const chapters=links.map(link=>document.querySelector(link.hash));
const fragments=[];
for(const chapter of chapters){
  let heading=chapter.querySelector('h2');
  for(const child of chapter.children){
    if(child.matches('h3'))heading=child;
    let fragment=fragments.at(-1);
    if(fragment?.heading!==heading){
      fragment={heading,text:''};
      fragments.push(fragment);
    }
    fragment.text+=child.textContent.trim().replace(/\s+/g,' ')+' ';
  }
}
function setContents(open) {
  toc.classList.toggle('visible',open);
  menuButton.setAttribute('aria-expanded',String(open));
}
function dismiss(){
  input.value='';
  results.hidden=true;
  setContents(false);
}
function search(){
  const term=input.value.toLowerCase().trim();
  document.querySelector('#hits').replaceChildren();
  setContents(false);
  results.hidden=!term;
  if(!term)return;
  let count=0;
  // 标题命中优先，避免搜「订单」时先跳到偶尔提及订单的统计章节。
  const ranked=fragments.slice().sort((a,b)=>
    Number(b.heading.textContent.toLowerCase().includes(term))-Number(a.heading.textContent.toLowerCase().includes(term)));
  for(const {heading,text} of ranked){
    const index=text.toLowerCase().indexOf(term);
    if(index<0)continue;
    count++;
    const link=document.createElement('a');
    link.href='#'+(heading.id||heading.closest('section').id);
    const title=document.createElement('b');
    title.textContent=heading.textContent;
    const preview=document.createElement('span');
    const mark=document.createElement('mark');
    mark.textContent=text.slice(index,index+term.length);
    preview.append(text.slice(Math.max(0,index-10),index),mark,text.slice(index+term.length,index+18));
    link.append(title,preview);
    document.querySelector('#hits').append(link);
  }
  document.querySelector('#matches').textContent=count?'找到 '+count+' 个章节':'没有匹配，试试「色号」或「手机」';
}
menuButton.onclick=()=>{
  const open=!toc.classList.contains('visible');
  dismiss();setContents(open);
};
input.addEventListener('input',search);
document.addEventListener('click',e=>{
  if(!e.target.closest('.contents')||e.target.closest('.contents a'))dismiss();
});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.isComposing)return;
  if(e.key==='Escape'){dismiss();input.blur();}
  if(e.key==='/'&&document.activeElement!==input&&!e.metaKey&&!e.ctrlKey){
    e.preventDefault();input.focus();
  }
  if(e.key==='Enter'&&e.target===input&&!results.hidden)document.querySelector('#hits a')?.click();
});
// 只在章节发生变化时更新选中状态，避免长文滚动触发多次无效重绘。
let current=-1;
function sync(){
  const last=window.scrollY+innerHeight>=document.documentElement.scrollHeight-8;
  const index=last?chapters.length-1:Math.max(0,chapters.findLastIndex(el=>el.getBoundingClientRect().top<185));
  if(index===current)return;
  links[current]?.removeAttribute('aria-current');
  links[index].setAttribute('aria-current','location');
  current=index;
}
window.addEventListener('scroll',sync,{passive:true});sync();

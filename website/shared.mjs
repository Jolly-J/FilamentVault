/**
 * 文件职责：生成两个页面共用的平面风格导航、下载中心和图片预览框。
 * 所属模块：website
 * 依赖边界：只使用构建时提供的版本、文件状态和公开地址。
 */
export const repo = 'https://github.com/Jolly-J/FilamentVault';
const brand = '<a class="brand" href="/" aria-label="耗材库首页"><img src="/media/logo.png" width="28" height="28" alt="">耗材库 <span>FILAMENT VAULT</span></a>';

/** 生成顶部导航，移动端保留同一份手册和下载链接。 */
export function navigation(manual) {
  return `<header><div class="top wrap">${brand}
    <nav id="primary" aria-label="主导航">
    <a href="/#hub">核心功能</a><a href="/#features">特性规格</a><a href="/#faq">常见问题</a>
    <a class="drawer-only" href="/manual/">[i:BookOpen] 用户手册</a>
    <a class="drawer-only" href="${repo}" target="_blank" rel="noopener">[i:Github] GitHub</a>
    <a class="drawer-only drawer-get" href="#download" data-get>[i:Download] 下载电脑版</a>
    </nav>
    <div class="shortcuts-nav">
      <a class="guide-link" href="/manual/" ${manual ? 'aria-current="page"' : ''}>[i:BookOpen] 手册</a>
      <a href="${repo}" target="_blank" rel="noopener">[i:Github] GitHub</a>
      <a class="small" href="#download" data-get>[i:Download] 下载客户端</a>
    </div>
    <button id="menu" aria-controls="primary" aria-expanded="false" aria-label="导航菜单">[i:Menu]</button>
    </div></header>`;
}

/** 从已校验的文件信息组装下载入口。缺失本地副本时只明确提供官方备用地址。 */
export function footer(version, packages) {
  const choices = packages.map(({ type, name, file, local, hash, description, size }) => {
    const ext = file.split('.').pop().toUpperCase();
    const meta = Number(size) > 0 ? `${size} MB · ${ext}` : ext;
    const checksumBlock = hash
      ? `<details><summary>文件名与 SHA-256 校验值</summary><code>${file}</code><code>${hash}</code></details>`
      : '';
    return `
   <article id="os-${type}" data-os="${type}">
    <div class="row"><strong>${name}</strong><span>${meta}</span></div>
    <p>${description}</p>
    <a class="btn" href="${local ? '/release/' + version + '/' + type + '/' + file : repo + '/releases/download/v' + version + '/' + file}" ${local ? 'download' : ''}>
      [i:Download] ${local ? '立即下载' : '从 GitHub 下载'}</a>
    ${checksumBlock}
   </article>`;
  }).join('');
  return `<footer><div class="wrap row">${brand}<div class="links">
    <a href="/manual/">用户手册</a><a href="${repo}/releases">版本记录</a><a href="${repo}/issues">反馈问题</a>
    <a href="${repo}/blob/main/LICENSE">MIT 开源许可</a></div></div></footer>
  <dialog id="download" aria-labelledby="download-title">
    <button class="close" aria-label="关闭下载窗口" data-close>[i:X]</button>
    <h2 id="download-title">下载耗材库 <small>v${version}</small></h2>
    <div id="mobile-hint" hidden><p>请在电脑上打开这个网址安装。之后用手机扫码，就能在局域网里查看和管理库存。</p>
    <button class="inline" data-copy="site-address">[i:Copy] 复制下载页地址</button><code id="site-address"></code></div>
    <div class="platforms" aria-label="选择平台">
    <button data-platform="win">[i:Monitor] Windows</button><button data-platform="mac">[i:Apple] macOS</button>
    <button data-platform="docker">[i:Server] NAS</button></div>
    ${choices}
    <article data-os="docker"><strong>Docker / NAS</strong><p>适合常开的家庭服务器。部署后，电脑和手机都能通过浏览器访问。</p>
    <a class="btn" href="/manual/#docker">查看部署步骤 [i:ArrowRight]</a></article>
    <a class="inline" href="/manual/#install">第一次打开遇到问题？查看安装说明 [i:ArrowUpRight]</a>
  </dialog>
  <dialog id="lightbox" aria-label="放大预览"><button class="close" aria-label="关闭预览" data-close>[i:X]</button><img alt=""></dialog>
  <div id="notice" role="status" aria-live="polite"></div>`;
}

(() => {
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];

  // 登录回跳：保存 token 并立即清理地址栏
  const params = new URLSearchParams(location.search);
  if (params.get('token')) {
    localStorage.setItem('yt_token', params.get('token'));
    if (params.get('email')) localStorage.setItem('yt_email', params.get('email'));
    if (params.get('provider')) localStorage.setItem('yt_provider', params.get('provider'));
    params.delete('token'); params.delete('email'); params.delete('provider');
    const q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
    sessionStorage.setItem('yt_login_toast', '1');
    const back = sessionStorage.getItem('yt_login_return');
    sessionStorage.removeItem('yt_login_return');
    if (back && back !== location.pathname + location.search) {
      location.replace(back);
    }
  }

  // 顶栏当前页高亮：在哪页，哪页按钮是强调色
  (() => {
    const path = location.pathname;
    let selector = null;
    if (path.endsWith('/share.html') || path.endsWith('/invite.html')) selector = 'nav a.share-link';
    else if (path.endsWith('/prob.html') || path.endsWith('/prob-detail.html')) selector = 'nav a.trial';
    else if (path === '/' || path.endsWith('/index.html')) selector = 'nav a.home-link';
    else selector = 'nav a[href*="#categories"]';
    const current = selector && $(selector);
    if (current) current.classList.add('active');
  })();

  $$('a.github-btn').forEach(link => link.addEventListener('click', () => {
    sessionStorage.setItem('yt_login_return', location.pathname + location.search);
  }));

  const loginBtn = $('#loginBtn');
  const modal = $('#loginModal');
  const email = localStorage.getItem('yt_email');
  const loggedIn = !!localStorage.getItem('yt_token');

  function paintLogin() {
    if (!loginBtn) return;
    const label = loginBtn.querySelector('[data-login-label]');
    const avatar = loginBtn.querySelector('.avatar');
    if (loggedIn) {
      loginBtn.classList.add('logged');
      loginBtn.title = '点击退出登录';
      if (label) label.textContent = '已登录';
      if (avatar) avatar.textContent = 'Y';
    } else {
      loginBtn.classList.remove('logged');
      loginBtn.title = '使用 GitHub 登录';
      if (label) label.textContent = '登录';
    }
  }
  paintLogin();

  function openLogin() { if (modal) { modal.classList.add('open'); document.body.style.overflow = 'hidden'; } }
  function closeLogin() { if (modal) { modal.classList.remove('open'); document.body.style.overflow = ''; } }
  window.ytOpenLogin = openLogin;
  window.ytLoggedIn = loggedIn;
  window.ytEmail = email;

  const logoutModal = $('#logoutModal');
  function openLogout() { if (logoutModal) { logoutModal.classList.add('open'); document.body.style.overflow = 'hidden'; } }
  function closeLogout() { if (logoutModal) { logoutModal.classList.remove('open'); document.body.style.overflow = ''; } }
  if (loginBtn) loginBtn.addEventListener('click', () => {
    if (loggedIn) openLogout(); else openLogin();
  });
  if (logoutModal) {
    logoutModal.addEventListener('click', e => { if (e.target === logoutModal) closeLogout(); });
    const cancel = logoutModal.querySelector('[data-close-logout]');
    if (cancel) cancel.addEventListener('click', closeLogout);
    const confirmBtn = $('#confirmLogout');
    if (confirmBtn) confirmBtn.addEventListener('click', () => {
      localStorage.removeItem('yt_token');
      localStorage.removeItem('yt_email');
      localStorage.removeItem('yt_provider');
      location.reload();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLogout(); });
  }
  if (modal) {
    modal.addEventListener('click', e => { if (e.target === modal) closeLogin(); });
    const close = modal.querySelector('[data-close-login]');
    if (close) close.addEventListener('click', closeLogin);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLogin(); });
  }

  // 模型页登录门：未登录弹出说明弹窗，确定回到首页
  if (document.body.dataset.tool === 'prob' && !loggedIn) {
    const gate = $('#gateModal');
    if (gate) {
      gate.classList.add('open');
      document.body.style.overflow = 'hidden';
      history.pushState({ sharePlayer: true }, '', location.href);
      const confirm = $('#gateConfirm');
      if (confirm) confirm.addEventListener('click', () => { location.href = 'index.html'; });
    }
  }

  // 模型试用申请：未登录先登录，已登录用邮件申请（不把名单存在不可靠的免费服务器上）
  const declareModal = $('#declareModal');
  const declareCheck = $('#declareCheck');
  const declareConfirm = $('#declareConfirm');
  function closeDeclare() {
    if (declareModal) { declareModal.classList.remove('open'); document.body.style.overflow = ''; }
  }
  if (declareModal) {
    declareModal.addEventListener('click', e => { if (e.target === declareModal) closeDeclare(); });
    const cancel = declareModal.querySelector('[data-close-declare]');
    if (cancel) cancel.addEventListener('click', closeDeclare);
    if (declareCheck && declareConfirm) {
      declareCheck.addEventListener('change', () => { declareConfirm.disabled = !declareCheck.checked; });
    }
    if (declareConfirm) declareConfirm.addEventListener('click', () => {
      if (!declareCheck || !declareCheck.checked) return;
      closeDeclare();
      const subject = encodeURIComponent('申请 YunTai Prob 1.0 交流体验');
      const body = encodeURIComponent(
        '你好，我想申请 YunTai Prob 1.0 交流体验。\n\n' +
        '登录邮箱：' + (email || '') + '\n' +
        '关注品种：BTC / ETH（请保留一个）\n\n' +
        '我已清楚了解：YunTai Prob 1.0 为技术交流用途的趣味自研项目，非产品，不对外提供服务。'
      );
      location.href = 'mailto:tyyteny@yuntai.dpdns.org?subject=' + subject + '&body=' + body;
    });
  }
  $$('[data-apply-trial]').forEach(btn => btn.addEventListener('click', e => {
    e.preventDefault();
    if (!loggedIn) { openLogin(); toast('登录后即可申请'); return; }
    if (declareCheck) declareCheck.checked = false;
    if (declareConfirm) declareConfirm.disabled = true;
    if (declareModal) { declareModal.classList.add('open'); document.body.style.overflow = 'hidden'; }
  }));


  // YT共享：列表与投稿（Cloudflare Worker + R2）

  if (document.body.dataset.tool === 'admin') {
    const API = 'https://yuntai-share.439853439xi.workers.dev';
    let token = localStorage.getItem('yt_admin_token') || '';
    const escA = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    async function loadPending() {
      const r = await fetch(API + '/admin/pending', { headers: { 'X-Admin-Token': token } });
      if (!r.ok) throw new Error('bad token');
      const items = await r.json();
      $('#adminGate').style.display = 'none';
      $('#adminTabs').style.display = '';
      const list = $('#adminList'); list.style.display = '';
      list.innerHTML = items.length ? items.map(it =>
        '<article class="share-card"><div class="share-cover ' + (it.category === 'game' ? 'cover-game' : 'cover-tool') + '">' + escA((it.title || 'Y').slice(0,1)) + '</div>' +
        '<div class="share-card-body"><b>' + escA(it.title) + '</b><small>' + escA(it.desc || '') + '</small>' +
        '<div class="share-meta">' + escA(it.uploader || '') + (it.parent ? ' · 二创' : '') + '</div>' +
        '<span class="share-actions"><button class="btn" data-preview="' + it.id + '" data-title="' + escA(it.title) + '" type="button">预览</button>' +
        '<button class="btn primary" data-approve="' + it.id + '" type="button">通过</button>' +
        '<button class="btn" data-reject="' + it.id + '" type="button">拒绝</button></span></div></article>').join('')
        : '<p class="share-empty">没有待审核作品。</p>';
    }
    async function loadPublished() {
      const r = await fetch(API + '/list');
      const items = await r.json();
      const list = $('#adminPublished');
      list.innerHTML = items.length ? items.map(it =>
        '<article class="share-card"><div class="share-cover ' + (it.category === 'game' ? 'cover-game' : 'cover-tool') + '">' + escA((it.title || 'Y').slice(0,1)) + '</div>' +
        '<div class="share-card-body"><b>' + escA(it.title) + '</b><small>' + escA(it.desc || '') + '</small>' +
        '<div class="share-meta">' + escA(it.uploader || '') + '</div>' +
        '<span class="share-actions"><button class="btn" data-preview="' + it.id + '" data-title="' + escA(it.title) + '" type="button">预览</button>' +
        '<button class="btn" data-delete="' + it.id + '" type="button">下架</button></span></div></article>').join('')
        : '<p class="share-empty">还没有已上架作品。</p>';
    }
    document.addEventListener('click', async e => {
      const tab = e.target.closest('[data-admintab]');
      if (tab) {
        document.querySelectorAll('[data-admintab]').forEach(x => x.classList.toggle('active', x === tab));
        const pub = tab.dataset.admintab === 'published';
        $('#adminList').style.display = pub ? 'none' : '';
        $('#adminPublished').style.display = pub ? '' : 'none';
        if (pub) loadPublished();
      }
      const del = e.target.closest('[data-delete]');
      if (del) {
        await fetch(API + '/admin/delete?id=' + del.dataset.delete, { method: 'POST', headers: { 'X-Admin-Token': token } });
        toast('已下架');
        setTimeout(loadPublished, 1500);
      }
    });
    $('#adminEnter').addEventListener('click', async () => {
      token = $('#adminToken').value.replace(/\s+/g, '');
      $('#adminNote').textContent = '正在验证…';
      try { await loadPending(); localStorage.setItem('yt_admin_token', token); }
      catch (e) { $('#adminNote').textContent = '口令不对，再检查一下。'; }
    });
    if (token) loadPending().catch(() => localStorage.removeItem('yt_admin_token'));
    document.addEventListener('click', async e => {
      const pv = e.target.closest('[data-preview]'), ap = e.target.closest('[data-approve]'), rj = e.target.closest('[data-reject]');
      if (pv) {
        $('#adminPlayer').style.display = '';
        $('#adminPlayerTitle').textContent = pv.dataset.title;
        $('#adminFrame').src = API + '/play/' + pv.dataset.preview;
        $('#adminPlayer').scrollIntoView({ behavior: 'smooth' });
      }
      if (ap || rj) {
        const id = (ap || rj).dataset.approve || (ap || rj).dataset.reject;
        await fetch(API + '/admin/' + (ap ? 'approve' : 'reject') + '?id=' + id, { method: 'POST', headers: { 'X-Admin-Token': token } });
        toast(ap ? '已通过上架' : '已拒绝');
        setTimeout(loadPending, 1500);
      }
    });
    $('#adminPlayerClose').addEventListener('click', () => { $('#adminPlayer').style.display = 'none'; $('#adminFrame').src = 'about:blank'; });
  }

  if (document.body.dataset.tool === 'share' && $('#shareList')) {
    const API = 'https://yuntai-share.439853439xi.workers.dev';
    const listEl = $('#shareList');
    const noteEl = $('#shareNote');
    function fmtSize(n) {
      if (!n) return '';
      if (n < 1024) return n + ' B';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
      return (n / 1024 / 1024).toFixed(1) + ' MB';
    }
    async function loadShares() {
      try {
        const res = await fetch(API + '/list');
        if (!res.ok) throw new Error('bad');
        const items = await res.json();
        if (!items.length) {
          listEl.innerHTML = '<p class="share-empty">还没有社区作品，来做第一个分享的人吧。</p>';
          return;
        }
        window.__shareItems = items;
        renderShares('all');
      } catch {
        listEl.innerHTML = '<p class="share-empty">共享区即将开放，敬请期待。</p>';
      }
    }
    function renderShares(cat) {
      const items = (window.__shareItems || []).filter(it => cat === 'all' || it.category === cat);
      if (!items.length) {
        listEl.innerHTML = '<p class="share-empty">这个分类还没有作品，来做第一个分享的人吧。</p>';
        return;
      }
      const esc = s => String(s || '').replace(/</g, '&lt;').replace(/"/g, '&quot;');
      const card = (it, isChild, childCount) =>
        '<article class="share-card' + (isChild ? ' share-child' : '') + '">' +
        '<div class="share-cover ' + (it.category === 'game' ? 'cover-game' : 'cover-tool') + '">' + esc((it.title || 'Y').slice(0, 1)) +
        '<button class="like-btn' + (localStorage.getItem('yt_liked_' + it.id) ? ' liked' : '') + '" data-like="' + it.id + '" type="button">♥ ' + (it.likes || 0) + '</button></div>' +
        '<div class="share-card-body"><b>' + esc(it.title) + '</b>' + (isChild ? ' <span class="share-tag remix-tag">二创</span>' : '') +
        '<small>' + esc(it.desc || '') + '</small>' +
        '<div class="share-meta">' + esc(it.uploader || '匿名') + ' · ' + fmtSize(it.size) + (childCount ? ' · ' + childCount + ' 个二创' : '') + '</div>' +
        '<span class="share-actions"><button class="btn primary" data-play="' + it.id + '" data-title="' + esc(it.title) + '" type="button">打开</button>' +
        '<button class="btn" data-remix="' + it.id + '" data-title="' + esc(it.title) + '" type="button">二创</button>' +
'</span></div></article>';
      const q = ($('#shareSearch') || {}).value || '';
      const sort = document.querySelector('.share-subtab.active')?.dataset.sort || 'hot';
      let roots = items.filter(it => !it.parent);
      if (q.trim()) roots = roots.filter(it => (it.title + ' ' + (it.desc || '')).toLowerCase().includes(q.trim().toLowerCase()));
      const childCount = id => items.filter(c => c.parent === id).length;
      roots.sort((x, y) => sort === 'hot' ? ((y.likes||0) - (x.likes||0)) || (childCount(y.id) - childCount(x.id)) || ((y.time||0)-(x.time||0)) : (y.time || 0) - (x.time || 0));
      if (!roots.length) { listEl.innerHTML = '<p class="share-empty">没有找到作品。</p>'; return; }
      listEl.innerHTML = roots.map(it => {
        const children = items.filter(c => c.parent === it.id);
        return card(it, false, children.length) + (children.length
          ? '<div class="share-children"><div class="share-children-title">二创作品（' + children.length + '）</div><div class="share-grid">' + children.map(c => card(c, true, 0)).join('') + '</div></div>'
          : '');
      }).join('');
    }
    const tabs = $('#shareTabs');
    if (tabs) tabs.addEventListener('click', e => {
      const tab = e.target.closest('.share-cat');
      if (!tab) return;
      tabs.querySelectorAll('.share-cat').forEach(t => t.classList.toggle('active', t === tab));
      renderShares(tab.dataset.cat);
    });
    const searchInput = $('#shareSearch');
    if (searchInput) searchInput.addEventListener('input', () => renderShares(document.querySelector('.share-cat.active')?.dataset.cat || 'all'));
    const sortSelect = $('#shareSort');
    if (sortSelect) sortSelect.addEventListener('change', () => renderShares(document.querySelector('.share-cat.active')?.dataset.cat || 'all'));
    const sortTabs = $('#shareSortTabs');
    if (sortTabs) sortTabs.addEventListener('click', e => {
      const t = e.target.closest('.share-subtab'); if (!t) return;
      sortTabs.querySelectorAll('.share-subtab').forEach(x => x.classList.toggle('active', x === t));
      renderShares(document.querySelector('.share-cat.active')?.dataset.cat || 'all');
    });
    const fab = $('#shareFab'), modal = $('#shareModal');
    if (modal) document.body.appendChild(modal);
    if (fab && modal) fab.addEventListener('click', () => {
      if (!loggedIn) { openLogin(); toast('登录后即可发布作品'); return; }
      modal.classList.add('open'); document.body.style.overflow = 'hidden';
    });
    const modalClose = $('#shareModalClose');
    if (modalClose && modal) modalClose.addEventListener('click', () => { modal.classList.remove('open'); document.body.style.overflow = ''; });
    if (modal) modal.addEventListener('click', e => { if (e.target === modal) { modal.classList.remove('open'); document.body.style.overflow = ''; } });
    window.__openShareModal = () => { if (modal) { modal.classList.add('open'); document.body.style.overflow = 'hidden'; } };
    loadShares();
    async function doRemixDownload(remixBtn) {
        const srcRes = await fetch(API + '/source/' + remixBtn.dataset.remix, { headers: { Authorization: 'Bearer ' + (localStorage.getItem('yt_token') || '') } });
        if (!srcRes.ok) { toast('只有创作者可以下载源码'); return; }
        const blob = await srcRes.blob();
        const aEl = document.createElement('a');
        aEl.href = URL.createObjectURL(blob);
        aEl.download = remixBtn.dataset.title + '.html';
        document.body.appendChild(aEl); aEl.click(); aEl.remove();
        setTimeout(() => URL.revokeObjectURL(aEl.href), 4000);
        const parentInput = $('#shareParent');
        const parentNote = $('#shareParentNote');
        if (parentInput) parentInput.value = remixBtn.dataset.remix;
        if (parentNote) parentNote.textContent = '源码已下载。改好后在下方投稿，将作为「' + remixBtn.dataset.title + '」的二创作品展示在其下方。';
        if (window.__openShareModal) window.__openShareModal();
        toast('源码已下载，改好来投稿二创');
    }
    listEl.addEventListener('click', async e => {
      const likeBtn = e.target.closest('[data-like]');
      if (likeBtn) {
        if (!loggedIn) { openLogin(); toast('登录后即可点爱心'); return; }
        const r = await fetch(API + '/like/' + likeBtn.dataset.like, { method: 'POST', headers: { Authorization: 'Bearer ' + (localStorage.getItem('yt_token') || '') } });
        const d = await r.json().catch(() => ({}));
        if (r.ok) { likeBtn.textContent = '♥ ' + d.likes; likeBtn.classList.toggle('liked', d.liked); if (d.liked) localStorage.setItem('yt_liked_' + likeBtn.dataset.like, '1'); else localStorage.removeItem('yt_liked_' + likeBtn.dataset.like); }
        return;
      }
      const remixBtn = e.target.closest('[data-remix]');
      if (remixBtn) {
        if (!loggedIn) { openLogin(); toast('登录并投稿审核通过，成为 YunTai 创作者后即可下载源码'); return; }
        fetch(API + '/creator', { headers: { Authorization: 'Bearer ' + (localStorage.getItem('yt_token') || '') } })
          .then(r => r.json())
          .then(d => {
            if (!d.creator) { toast('投稿一个作品并审核通过，成为 YunTai 创作者后即可下载源码二创'); return; }
            doRemixDownload(remixBtn);
          })
          .catch(() => toast('创作者身份校验失败，稍后再试'));
        return;
      }
      const btn = e.target.closest('[data-play]');
      if (!btn) return;
      $('#sharePlayerTitle').textContent = btn.dataset.title;
      const frame = $('#shareFrame');
      const loading = $('#shareLoading');
      if (loading) loading.style.display = 'flex';
      frame.onload = () => setTimeout(() => { if (loading) loading.style.display = 'none'; }, 600);
      frame.src = API + '/play/' + btn.dataset.play;
      const player = $('#sharePlayer');
      player.style.display = 'block';
      player.classList.add('immersive');
      document.body.appendChild(player);
      document.body.style.overflow = 'hidden';
      $('#sharePlayer').scrollIntoView({ behavior: 'smooth' });
    });
    const closeBtn = $('#sharePlayerClose');
    if (closeBtn) closeBtn.addEventListener('click', () => {
      const player = $('#sharePlayer');
      $('#shareFrame').src = 'about:blank';
      player.style.display = 'none';
      player.classList.remove('immersive');
      document.body.style.overflow = '';
      const loading = $('#shareLoading');
      if (loading) loading.style.display = 'none';
      window.scrollTo(0, 0);
    });
    const submitBtn = $('#shareSubmit');
    const agreeBox = $('#shareAgree');
    if (agreeBox && submitBtn) agreeBox.addEventListener('change', () => { submitBtn.disabled = !agreeBox.checked; });
    if (submitBtn) submitBtn.addEventListener('click', async () => {
      if (!loggedIn) { openLogin(); toast('登录后即可投稿'); return; }
      if (agreeBox && !agreeBox.checked) { noteEl.textContent = '请先勾选同意《YT共享投稿协议》。'; return; }
      const title = $('#shareTitle').value.trim();
      const desc = $('#shareDesc').value.trim();
      const file = $('#shareFile').files[0];
      if (!title) { noteEl.textContent = '请填写标题。'; return; }
      if (!file) { noteEl.textContent = '请选择要分享的文件。'; return; }
      if (file.size > 20 * 1024 * 1024) { noteEl.textContent = '文件超过 20MB 上限。'; return; }
      submitBtn.disabled = true;
      noteEl.textContent = '正在上传…';
      try {
        const form = new FormData();
        form.append('title', title);
        form.append('desc', desc);
        form.append('category', $('#shareCat').value);
        form.append('email', email || '');
        const parentVal = ($('#shareParent') || {}).value || '';
        if (parentVal) form.append('parent', parentVal);
        form.append('file', file);
        const res = await fetch(API + '/upload', { method: 'POST', body: form, headers: { Authorization: 'Bearer ' + (localStorage.getItem('yt_token') || '') } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || '上传失败');
        noteEl.textContent = '投稿成功，审核通过后公开上架。';
        $('#shareTitle').value = ''; $('#shareDesc').value = ''; $('#shareFile').value = '';
      } catch (err) {
        noteEl.textContent = '上传失败：' + err.message + '（共享区可能尚未开放）';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  window.addEventListener('pageshow', () => {
    $$('.card-leaving').forEach(c => c.classList.remove('card-leaving'));
  });
  // 卡片点击动画：涟漪 + 轻微按压后跳转
  $$('.cat-card,.tool-row,.tool-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.row-fav')) return;
      const rect = card.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      const size = Math.max(rect.width, rect.height) * 2.1;
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left) + 'px';
      ripple.style.top = (e.clientY - rect.top) + 'px';
      card.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
      const href = card.getAttribute('href');
      if (href && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        card.classList.add('card-leaving');
        setTimeout(() => { location.href = href; }, 190);
      }
    });
  });

  // 收藏与最近使用（只存在本机浏览器）
  const favKey = 'yt_favorites', recentKey = 'yt_recent';
  const readList = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
  const writeList = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let favorites = readList(favKey);

  $$('.tool-card, .tool-row').forEach(card => {
    const slug = card.dataset.slug;
    const fav = card.querySelector('.fav');
    if (fav) {
      const paint = () => {
        const on = favorites.includes(slug);
        fav.classList.toggle('on', on);
        fav.textContent = on ? '★' : '☆';
        fav.title = on ? '取消收藏' : '收藏工具';
      };
      paint();
      fav.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        favorites = favorites.includes(slug) ? favorites.filter(x => x !== slug) : [slug, ...favorites];
        writeList(favKey, favorites); paint(); renderSaved();
        toast(favorites.includes(slug) ? '已收藏' : '已取消收藏');
      });
    }
    card.addEventListener('click', () => {
      const recent = [slug, ...readList(recentKey).filter(x => x !== slug)].slice(0, 8);
      writeList(recentKey, recent);
    });
  });

  function renderSaved() {
    const wrap = $('#savedSection');
    if (!wrap) return;
    const recent = readList(recentKey);
    const slugs = [...new Set([...favorites, ...recent])].slice(0, 8);
    const grid = $('#savedGrid');
    if (!slugs.length) { wrap.style.display = 'none'; return; }
    wrap.style.display = '';
    grid.innerHTML = '';
    slugs.forEach(slug => {
      const source = document.querySelector('.tool-card[data-slug="' + slug + '"], .tool-row[data-slug="' + slug + '"]');
      if (!source) return;
      const clone = source.cloneNode(true);
      const fav = clone.querySelector('.fav');
      if (fav) fav.remove();
      grid.appendChild(clone);
    });
  }
  renderSaved();

  // 首页搜索与分类
  const search = $('#toolSearch');
  const cards = $$('#allTools .tool-card, #allTools .tool-row');
  const empty = $('#noTools');
  let category = 'all';
  function filter() {
    const q = (search ? search.value : '').trim().toLowerCase();
    let shown = 0;
    cards.forEach(card => {
      const okCat = category === 'all' || card.dataset.category === category;
      const okText = !q || card.dataset.search.toLowerCase().includes(q);
      const show = okCat && okText;
      card.style.display = show ? '' : 'none';
      if (show) shown++;
    });
    if (empty) empty.style.display = shown ? 'none' : 'block';
    // 首页：有搜索词显示结果、隐藏分类；清空回到分类卡片
    const catSection = $('#categories');
    const searchSection = $('#searchSection');
    if (catSection && searchSection) {
      catSection.style.display = q ? 'none' : '';
      searchSection.style.display = q ? '' : 'none';
    }
  }
  if (search) search.addEventListener('input', filter);
  $$('.cats button').forEach(btn => btn.addEventListener('click', () => {
    $$('.cats button').forEach(b => b.classList.toggle('on', b === btn));
    category = btn.dataset.category; filter();
  }));
  // 工具台卡片：跳到目录并按分类过滤
  $$('[data-suite-cat]').forEach(btn => btn.addEventListener('click', () => {
    category = btn.dataset.suiteCat;
    $$('.cats button').forEach(b => b.classList.toggle('on', b.dataset.category === category));
    filter();
    const t = document.getElementById('categories');
    if (t) t.scrollIntoView({ behavior: 'smooth' });
  }));
  const searchBtn = $('#searchBtn');
  const scrollToTools = () => {
    const target = document.getElementById(search && search.value.trim() ? 'searchSection' : 'categories');
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  };
  if (searchBtn) searchBtn.addEventListener('click', scrollToTools);
  if (search) search.addEventListener('keydown', e => {
    if (e.key === 'Enter') scrollToTools();
  });

  // 通用复制
  $$('[data-copy-target]').forEach(btn => btn.addEventListener('click', async () => {
    const el = document.getElementById(btn.dataset.copyTarget);
    const text = el ? (el.value !== undefined && el.tagName !== 'DIV' ? el.value : el.innerText) : '';
    if (!text.trim()) { toast('没有可复制的内容'); return; }
    try { await navigator.clipboard.writeText(text); toast('已复制'); }
    catch { toast('复制失败，请手动选择复制'); }
  }));
  $$('[data-clear-target]').forEach(btn => btn.addEventListener('click', () => {
    const el = document.getElementById(btn.dataset.clearTarget);
    if (!el) return;
    if ('value' in el) el.value = ''; else el.innerHTML = '';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }));

  let toastTimer;
  function toast(text) {
    let el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = text;
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  window.ytToast = toast;
  if (sessionStorage.getItem('yt_login_toast')) {
    sessionStorage.removeItem('yt_login_toast');
    setTimeout(() => toast('登录成功'), 350);
  }
})();

/* ===== 动效升级 2026-12-29：导航滑块 / 交错入场 / 光泽倾斜磁吸 / 数字滚动 / 页面淡出 ===== */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];

  /* 导航滑动胶囊：跟随当前页，悬停时滑过去 */
  const nav = document.querySelector('nav');
  if (nav && !reduced) {
    const pill = document.createElement('span');
    pill.className = 'nav-pill';
    nav.prepend(pill);
    nav.classList.add('has-pill');
    const items = $$('a,button', nav);
    const move = el => {
      if (!el || el.offsetParent === null) { pill.style.opacity = '0'; return; }
      pill.style.width = el.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + el.offsetLeft + 'px)';
      pill.style.opacity = '1';
    };
    const home = () => move(nav.querySelector('a.active') || items[0]);
    requestAnimationFrame(home);
    addEventListener('resize', home);
    addEventListener('load', home);
    if (fine) {
      items.forEach(el => el.addEventListener('pointerenter', () => move(el)));
      nav.addEventListener('pointerleave', home);
    }
  }

  /* 交错入场 */
  const SEL = '.cat-card,.tool-row,.tool-card,.share-card,.feature,.metric,.step,.section-head';
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('fx-on'); io.unobserve(e.target); }
    }), { threshold: .08, rootMargin: '0px 0px -4% 0px' });
    const arm = (root=document) => $$(SEL, root).forEach((el, i) => {
      if (el.dataset.fx) return;
      el.dataset.fx = '1';
      el.style.setProperty('--fx-d', (i % 12) * 45 + 'ms');
      el.classList.add('fx-in');
      io.observe(el);
    });
    arm();
    /* YT共享/收藏等动态渲染的卡片也入场 */
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType === 1) { if (n.matches && n.matches(SEL) && !n.dataset.fx) { n.dataset.fx='1'; n.classList.add('fx-in'); io.observe(n); } arm(n); }
    }))).observe(document.body, { childList: true, subtree: true });
    /* 兜底：1.6s 后仍未触发的直接显示，绝不留白 */
    setTimeout(() => $$('.fx-in:not(.fx-on)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight) el.classList.add('fx-on');
    }), 1600);
  }

  /* 光泽跟随 + 卡片微倾斜 + 按钮磁吸（仅精细指针） */
  if (fine && !reduced) {
    let raf = 0;
    document.addEventListener('pointermove', e => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const card = e.target.closest('.cat-card,.tool-row,.tool-card,.feature,.metric,.step,.share-card,.btn');
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
          card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
          if (card.matches('.cat-card,.tool-card,.share-card') && card.classList.contains('fx-on')) {
            const rx = ((e.clientY - r.top) / r.height - .5) * -5;
            const ry = ((e.clientX - r.left) / r.width - .5) * 5;
            card.style.transform = 'translateY(-4px) perspective(800px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
          }
        }
        const mag = e.target.closest('.btn,.share-fab');
        if (mag) {
          const r = mag.getBoundingClientRect();
          mag.style.setProperty('--mag-x', ((e.clientX - r.left - r.width / 2) * .14).toFixed(1) + 'px');
          mag.style.setProperty('--mag-y', ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + 'px');
        }
      });
    }, { passive: true });
    document.addEventListener('pointerout', e => {
      const card = e.target.closest && e.target.closest('.cat-card,.tool-card,.share-card');
      if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
      const mag = e.target.closest && e.target.closest('.btn,.share-fab');
      if (mag && !mag.contains(e.relatedTarget)) {
        mag.style.setProperty('--mag-x', '0px');
        mag.style.setProperty('--mag-y', '0px');
      }
    }, { passive: true });
  }

  /* 数字滚动：36 个工具 / 100% / 0.2493 / 6.84ms */
  const nums = $$('.stats b,.metric b');
  if (nums.length && !reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, raw = el.textContent.trim();
      const m = raw.match(/^([\d.]+)(.*)$/);
      if (!m) return;
      const end = parseFloat(m[1]), suffix = m[2] || '';
      const dec = (m[1].split('.')[1] || '').length;
      if (!isFinite(end) || end === 0) return;
      const t0 = performance.now(), dur = 950;
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - p, 4);
        el.textContent = (end * ease).toFixed(dec) + suffix;
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = raw;
      };
      requestAnimationFrame(tick);
    }), { threshold: .4 });
    nums.forEach(el => io.observe(el));
  }

  /* 页面切换淡出（卡片已有自己的按压跳转，不重复） */
  if (!reduced) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      if (a.closest('.cat-card,.tool-row,.tool-card')) return;
      let url;
      try { url = new URL(a.href, location.href); } catch { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      document.body.classList.add('fx-leaving');
      setTimeout(() => { location.href = a.href; }, 165);
    });
    addEventListener('pageshow', () => document.body.classList.remove('fx-leaving'));
  }
})();

/* 液态玻璃折射滤镜：注入 SVG 位移滤镜，Chromium 的 backdrop-filter:url() 扭曲玻璃后背景 */
(() => {
  if (document.getElementById('yt-liquid')) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  svg.innerHTML =
    '<defs>' +
    '<filter id="yt-liquid" x="-20%" y="-20%" width="140%" height="140%">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="n"/>' +
    '<feGaussianBlur in="n" stdDeviation="2" result="nb"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="nb" scale="14" xChannelSelector="R" yChannelSelector="G"/>' +
    '</filter>' +
    '<filter id="yt-liquid-soft" x="-20%" y="-20%" width="140%" height="140%">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="11" result="n"/>' +
    '<feGaussianBlur in="n" stdDeviation="3" result="nb"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="nb" scale="10" xChannelSelector="R" yChannelSelector="G"/>' +
    '</filter></defs>';
  document.body.appendChild(svg);
})();

/* 点击残留清理：触摸点完失焦，避免 focus/hover 状态粘住图标变浅；返回页面清 leaving */
(() => {
  document.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse') return;
    const el = e.target.closest && e.target.closest('.cat-card,.tool-row,.tool-card,.share-card,.btn,.cat-chip,.cats button,nav a,nav button');
    if (el) setTimeout(() => { if (document.activeElement === el) el.blur(); }, 0);
  }, { passive: true });
  addEventListener('pageshow', () => {
    document.querySelectorAll('.card-leaving').forEach(c => c.classList.remove('card-leaving'));
    document.body.classList.remove('fx-leaving');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
})();

/* 灌水：按钮触发水位慢慢上涨淹没全站，再点排水恢复 */
(() => {
  if (document.querySelector('.flood-btn') || window.self !== window.top) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wavePath = 'M0,16 C60,4 120,28 180,16 C240,4 300,28 360,16 C420,4 480,28 540,16 C600,4 660,28 720,16 L720,30 L0,30 Z';
  const waveSvg = fill => `<svg viewBox="0 0 720 30" preserveAspectRatio="none" aria-hidden="true"><path d="${wavePath}" fill="${fill}"/></svg>`;
  const water = document.createElement('div');
  water.className = 'flood-water'; water.setAttribute('aria-hidden', 'true');
  water.innerHTML = `<div class="flood-wave w2">${waveSvg('rgba(125,211,252,.55)')}</div>` +
    `<div class="flood-wave w1">${waveSvg('rgba(56,189,248,.6)')}</div><div class="flood-body"></div>`;
  const btn = document.createElement('button');
  btn.className = 'flood-btn'; btn.type = 'button';
  btn.setAttribute('aria-label', '灌水淹没网站，再点排水');
  /* 水杯按钮：玻璃杯造型，杯中水随页面水位反向增减 */
  btn.innerHTML = '<span class="flood-cup" aria-hidden="true">' +
    '<span class="cup-water"><span class="cup-wave"></span></span>' +
    '<span class="cup-glass"></span><span class="cup-shine"></span></span>' +
    '<span class="flood-label">灌水</span><span class="flood-pct"></span>';
  document.body.append(water, btn);

  /* WebGL 真水：波面/焦散/光线/气泡，性能降级回退CSS */
  const glCanvas = document.createElement('canvas');
  glCanvas.className = 'flood-gl'; glCanvas.setAttribute('aria-hidden','true');
  document.body.appendChild(glCanvas); /* 全屏固定画布：尺寸恒定，水位由着色器控制，避免涨水时逐帧重分配 */
  /* 按设备像素比渲染（旧版手机0.5倍CSS像素=原生1/4~1/6，马赛克根源）；动态分辨率保流畅 */
  const dpr = Math.min(devicePixelRatio || 1, 3);
  const glMaxScale = innerWidth < 720 ? Math.min(dpr, 2) : Math.min(Math.max(dpr, 1) * 1.25, 2);
  const glMinScale = 0.85;
  let gl = null, glProg = null, glUni = {}, glRaf = 0;
  let glScale = innerWidth < 720 ? Math.min(dpr, 1.5) : glMaxScale;
  let glFrameAcc = 0, glFrameCnt = 0, glLastTs = 0;
  function initGL() {
    if (reduced) return false;
    try { gl = glCanvas.getContext('webgl', {alpha:true, antialias:true, depth:false, stencil:false, powerPreference:'high-performance'}); } catch(e) {}
    if (!gl) return false;
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    const prec = hp && hp.precision > 0 ? 'highp' : 'mediump';
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision ${prec} float;
      uniform vec2 uRes; uniform float uTime; uniform float uLevel;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float caustic(vec2 uv,float t){
        vec2 p=mod(uv*6.28318,6.28318)-250.; vec2 i=p; float c=1.; float inten=.005;
        for(int n=0;n<4;n++){float tt=t*(1.-(3.5/float(n+1)));
          i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
          c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
        c/=4.; c=1.17-pow(c,1.4); return pow(abs(c),5.);} /* 降幂柔化焦散边缘，减锯齿 */
      /* 自然气泡：稀疏随机小泡，透明内腔+细亮边+左上小高光，不再是整齐大白圆片 */
      float bubbleLayer(vec2 p,float scale,float speed,float seed,float t,float grow){
        vec2 bp=vec2(p.x*scale,p.y*scale-t*speed)+seed;
        vec2 cell=floor(bp);
        float h=hash(cell+seed);
        if(h<0.93) return 0.; /* 稀疏：只有约7%的格子有泡 */
        float h2=hash(cell+seed+17.17);
        float h3=hash(cell+seed+43.71);
        float r=mix(.065,.19,h2*h2)*grow; /* 大多很小，少数稍大 */
        vec2 center=vec2((h2-.5)*.42,(h3-.5)*.42);
        center.x+=sin(t*(1.1+h3*1.5)+h*39.)*.032; /* 上升时轻微左右摆 */
        vec2 d=(fract(bp)-.5)-center;
        d.y*=1.07; /* 略扁，接近真实气泡形状 */
        float dist=length(d);
        float rim=smoothstep(r*.60,r*.94,dist)-smoothstep(r*.94,r*1.03,dist);
        vec2 nd=d/max(dist,.0001);
        float arc=.38+.62*max(0.,dot(nd,vec2(-.52,.86))); /* 左上受光边更亮 */
        float body=(1.-smoothstep(r*.72,r,dist))*.07; /* 内腔近乎透明，只微亮 */
        float spec=smoothstep(r*.36,r*.05,length(d-vec2(-r*.38,r*.42))); /* 左上小高光点 */
        float bounce=smoothstep(r*.48,r*.08,length(d-vec2(r*.24,-r*.56))); /* 底部淡淡反光 */
        float fade=mix(.30,1.,h3); /* 每颗明暗随机 */
        return (body+rim*arc*.50+spec*.70+bounce*.16)*fade;
      }
      void main(){
        vec2 uv=gl_FragCoord.xy/uRes; /* 全屏坐标 y:0底 1顶 */
        float aspect=uRes.x/uRes.y;
        float t=uTime;
        /* 物理波面：多频正弦叠加（降高频分量减闪烁锯齿） */
        float wave=sin(uv.x*18.+t*2.2)*.006+sin(uv.x*34.-t*3.1)*.0025+sin(uv.x*8.+t*1.3)*.008+(noise(vec2(uv.x*7.,t*.32))-.5)*.013;
        float surf=uLevel*1.04+wave;
        if(uv.y>surf+0.035) discard;
        float depth=clamp((surf-uv.y)/max(surf,0.02),0.,1.); /* 相对水深 */
        vec3 shallow=vec3(.30,.90,.97), mid=vec3(.02,.66,.93), deep=vec3(.01,.34,.78); /* 水色加深饱和 2026-12-30 主人:太浅 */
        vec3 col=mix(shallow,mid,smoothstep(0.,.45,depth));
        col=mix(col,deep,smoothstep(.4,1.,depth));
        /* 折射扰动坐标（宽高比校正，防拉伸块感） */
        vec2 auv=vec2(uv.x*aspect,uv.y);
        vec2 ruv=auv+vec2(noise(auv*6.+t*.22)-.5,noise(auv*6.-t*.18)-.5)*.035*(0.3+depth);
        float ca=caustic(ruv*1.35,t*.5);
        col+=vec3(.65,.95,1.)*ca*(1.-depth*.75)*.42;
        /* 斜射光束 */
        float rays=pow(max(0.,sin((ruv.x*5.+depth*2.2)+t*.35)),4.)*(1.-depth)*.18;
        col+=vec3(.8,.97,1.)*rays;
        /* 自然气泡双层：细小层+稍大层，上升速度/大小/明暗都随机，越接近水面略变大 */
        float grow=mix(1.16,.84,depth);
        float bub=bubbleLayer(auv,34.,2.6,3.7,t,grow)
                 +bubbleLayer(auv,20.,2.0,11.3,t,grow)*.9;
        col+=vec3(.92,.99,1.)*bub*(1.-depth*.45)*.62;
        /* 水面柔光：宽而淡的辉光代替硬亮线 */
        float line=smoothstep(.045,.0,abs(uv.y-surf));
        col+=vec3(.92,1.,1.)*line*line*.28;
        float alpha=mix(.44,.70,smoothstep(0.,1.,depth)); /* 加深水色:提高不透明度,玻璃仍透出 */
        alpha*=smoothstep(surf+0.035,surf-0.030,uv.y); /* 水线渐变羽化，不硬切 */
        gl_FragColor=vec4(col,alpha*min(1.,uLevel*5.));
      }`;
    function sh(type,src){const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);
      if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))return null;return o;}
    const v=sh(gl.VERTEX_SHADER,vs), f=sh(gl.FRAGMENT_SHADER,fs);
    if(!v||!f) return false;
    glProg=gl.createProgram(); gl.attachShader(glProg,v); gl.attachShader(glProg,f); gl.linkProgram(glProg);
    if(!gl.getProgramParameter(glProg,gl.LINK_STATUS)) return false;
    gl.useProgram(glProg);
    const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(glProg,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    glUni={res:gl.getUniformLocation(glProg,'uRes'),time:gl.getUniformLocation(glProg,'uTime'),level:gl.getUniformLocation(glProg,'uLevel')};
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.classList.remove('flood-gl-on');gl=null;});
    document.body.classList.add('flood-gl-on');
    return true;
  }
  function drawGL(ts){
    if(!gl) return;
    const w=Math.max(2,Math.round(innerWidth*glScale)), h=Math.max(2,Math.round(innerHeight*glScale));
    if(glCanvas.width!==w||glCanvas.height!==h){glCanvas.width=w;glCanvas.height=h;gl.viewport(0,0,w,h);}
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(glUni.res,w,h); gl.uniform1f(glUni.time,ts/1000); gl.uniform1f(glUni.level,level);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  function glLoop(ts){
    /* 动态分辨率：帧慢降档保流畅，帧快升档到上限保清晰 */
    if(glLastTs){const dt=ts-glLastTs; if(dt>0&&dt<250){glFrameAcc+=dt; glFrameCnt++;}}
    glLastTs=ts;
    if(glFrameCnt>=24){
      const avg=glFrameAcc/glFrameCnt; glFrameAcc=0; glFrameCnt=0;
      if(avg>21&&glScale>glMinScale) glScale=Math.max(glMinScale,glScale*0.78);
      else if(avg<16.9&&glScale<glMaxScale) glScale=Math.min(glMaxScale,glScale*1.12);
    }
    drawGL(ts);
    if((level>0.001||target>0)&&!document.hidden) glRaf=requestAnimationFrame(glLoop);
    else {glRaf=0; glLastTs=0; glFrameAcc=0; glFrameCnt=0;}
  }
  function startGL(){ if(!gl&&!initGL())return; if(!glRaf)glRaf=requestAnimationFrame(glLoop); }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&level>0.001)startGL();});
  const label = btn.querySelector('.flood-label'), pct = btn.querySelector('.flood-pct');
  const cupWater = btn.querySelector('.cup-water');
  let level = 0, target = 0, raf = 0, last = 0, bubblesMade = false;
  function makeBubbles() {
    if (bubblesMade) return; bubblesMade = true;
    for (let i = 0; i < 34; i++) {
      const b = document.createElement('span');
      b.className = 'flood-bubble';
      const s = 2 + Math.pow(Math.random(), 2) * 7; /* 大多2-5px小泡，少数到9px */
      b.style.cssText = `left:${(Math.random() * 98).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;` +
        `animation-duration:${(5 + Math.random() * 6).toFixed(1)}s;animation-delay:${(-Math.random() * 9).toFixed(1)}s;` +
        `--rise:${(40 + Math.random() * 55).toFixed(0)}vh;--bo:${(0.25 + Math.random() * 0.45).toFixed(2)};` +
        `--sway:${(Math.random() * 36 - 18).toFixed(0)}px`;
      water.appendChild(b);
    }
  }
  /* 玻璃浸水：算每张卡片被水线切到的位置，淹没段由CSS叠染色/波光/折射模糊 */
  const CARD_SEL = '.cat-card,.tool-row,.tool-card,.feature,.share-card,.metric,.step';
  let subLast = 0, subRaf = 0;
  function updateSubmerged(force) {
    const now = performance.now();
    if (!force && now - subLast < 33) return; /* 30fps足够，水线移动慢 */
    subLast = now;
    const waterY = innerHeight * (1 - 1.05 * level); /* 水面在视口中的Y */
    document.querySelectorAll(CARD_SEL).forEach(card => {
      const r = card.getBoundingClientRect();
      if (!r.height || r.bottom < -80 || r.top > innerHeight + 80) {
        if (card.classList.contains('is-submerged')) card.classList.remove('is-submerged');
        return;
      }
      let sub = r.bottom <= waterY ? 125 : r.top >= waterY ? -25 : (waterY - r.top) / r.height * 100;
      sub = Math.round(sub * 2) / 2;
      if (card._sub !== sub) { card._sub = sub; card.style.setProperty('--sub', sub + '%'); }
      card.classList.toggle('is-submerged', sub < 100);
    });
  }
  function clearSubmerged() {
    document.querySelectorAll('.is-submerged').forEach(c => { c.classList.remove('is-submerged'); c._sub = 125; c.style.setProperty('--sub', '125%'); });
  }
  addEventListener('scroll', () => {
    if (level > 0.005 && !subRaf) subRaf = requestAnimationFrame(() => { subRaf = 0; updateSubmerged(true); });
  }, { passive: true });
  addEventListener('resize', () => { if (level > 0.005) updateSubmerged(true); });
  function render() {
    water.style.height = (level * 106) + 'vh';
    pct.textContent = level > 0.005 ? Math.round(Math.min(level, 1) * 100) + '%' : '';
    cupWater.style.height = ((1 - Math.min(level, 1)) * 78 + 6) + '%'; /* 杯中水倒出，页面水涨起 */
    btn.classList.toggle('pouring', target > level);
    document.body.classList.toggle('flooded', level > 0.55);
    document.body.classList.toggle('flood-on', level > 0.01);
    if (level > 0.01) updateSubmerged(level === target);
    else if (level === 0) clearSubmerged();
  }
  function tick(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    const speed = reduced ? 1.2 : (target > level ? 1 / 14 : 1 / 4.5); /* 灌满约14秒，排空约4.5秒 */
    level += Math.sign(target - level) * Math.min(Math.abs(target - level), speed * dt);
    render();
    if (level !== target) raf = requestAnimationFrame(tick);
    else {
      raf = 0;
      label.textContent = target ? '排水' : '灌水';
      if (!target) pct.textContent = '';
    }
  }
  btn.addEventListener('click', () => {
    target = target ? 0 : 1;
    label.textContent = target ? '排水' : '灌水';
    if (target) { makeBubbles(); startGL(); }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  render();
})();
/* 分享链接带 #flood 打开即灌水 */
if (location.hash === '#flood') setTimeout(() => document.querySelector('.flood-btn')?.click(), 600);

/* AI邀请码互助活动:按 AI 分板块卡片 -> 单个 AI 互助区(hash 路由),后端 /invites?category= */
(() => {
  const zone = document.getElementById('inviteZone');
  if (!zone) return;
  // 弹窗移到 body：祖先的 transform/filter/backdrop-filter 会让 fixed 相对页面定位，
  // 移出后才真正居中于屏幕视口（维护/承诺/回传提醒三弹窗同理）
  ['inviteMaintenance','invitePromise','inviteReturnReminder','inviteXiaoyuanEmpty','inviteXiaodouEmpty'].forEach(id => {
    const m = document.getElementById(id);
    if (m) document.body.appendChild(m);
  });
  const API = 'https://yuntai-share.439853439xi.workers.dev';
  const BOARDS = {
    xiaoyuan: { name: '小元', desc: '小元邀请码互助区：多余的码分享出来，需要的人领取，用完回来标记。' },
    xiaodou: { name: '小豆', desc: '小豆邀请码互助区：多余的码分享出来，需要的人领取，用完回来标记。' },
    muse: { name: 'Muse', desc: 'Muse 邀请码互助区：多余的码分享出来，需要的人领取，用完回来标记。' },
    other: { name: '其他 AI', desc: '其他 AI 产品邀请码互助区：分享时请写清平台名称，领取后用完回来标记。' },
  };
  const listEl = document.getElementById('inviteList');
  const noteEl = document.getElementById('inviteNote');
  const form = document.getElementById('inviteForm');
  const submit = document.getElementById('inviteSubmit');
  const formNote = document.getElementById('inviteFormNote');
  const boardsEl = document.getElementById('inviteBoards');
  const detailEl = document.getElementById('inviteDetail');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const catOf = i => BOARDS[i.category] ? i.category : 'other';
  let items = [], backend = false, board = null;
  let emptyPendingBoard = null; /* 本次进入小元/小豆板块待检查库存，检查后清掉，避免关掉后反复弹 */
  // 活动只认 GitHub 登录：Google 登录的 token 过不了 GitHub 校验，不能当已登录
  const ytProvider = localStorage.getItem('yt_provider');
  const ghToken = ytProvider && ytProvider !== 'github' ? null : localStorage.getItem('yt_token');
  const authH = ghToken ? { Authorization: 'Bearer ' + ghToken } : {};
  const proofH = () => { const pr = localStorage.getItem('yt_proof'); return pr ? { 'X-Invite-Proof': pr } : {}; };
  const saveProof = d => { if (d && d.proof) localStorage.setItem('yt_proof', d.proof); };
  if (sessionStorage.getItem('yt_login_expired')) {
    sessionStorage.removeItem('yt_login_expired');
    const vn0 = document.getElementById('inviteVerifyNote');
    if (vn0) vn0.textContent = '登录已过期，请重新完成第 1 步 GitHub 登录，再验证链接。';
  }
  document.querySelectorAll('.invite-gh-login').forEach(b => {
    b.addEventListener('click', () => sessionStorage.setItem('yt_login_return', location.pathname + location.hash));
    if (ghToken) { b.textContent = '已登录'; b.removeAttribute('href'); }
  });
  let verified = localStorage.getItem('yt_verified') === '1';
  let followClicked = localStorage.getItem('yt_follow_clicked') === '1';
  let claimStatus = null; /* null | pending_return | returned */
  function paintSteps(){
    document.querySelectorAll('.invite-tut-step[data-step]').forEach(li => {
      const k = li.dataset.step;
      li.classList.toggle('done', k==='login' ? !!ghToken : k==='verify' ? verified : k==='follow' ? followClicked : k==='claim' ? !!claimStatus : k==='pass' ? claimStatus==='returned' : false);
      li.classList.toggle('locked', k==='verify' ? !ghToken : k==='follow' ? !(ghToken && verified) : k==='claim' ? !(ghToken && verified && followClicked) : false);
      li.classList.toggle('current', k==='pass' ? claimStatus==='pending_return' : false);
      const num = li.querySelector('.invite-tut-num');
      if (num && !num.dataset.n) num.dataset.n = num.textContent;
      if (num) num.textContent = li.classList.contains('done') ? '✓' : num.dataset.n;
    });
    document.querySelectorAll('.invite-follow-x').forEach(b => {
      b.textContent = followClicked ? '已关注 @tyyteny ✓' : '关注 @tyyteny';
      b.classList.toggle('locked-btn', !(ghToken && verified));
    });
    const claimBtn = listEl.querySelector('[data-claim-pool]');
    if (claimBtn){
      const ready = ghToken && verified && followClicked && !claimStatus;
      claimBtn.disabled = !ready;
      claimBtn.textContent = claimStatus ? '已领取过邀请码' : !ghToken ? '先完成第 1 步登录' : !verified ? '先完成第 2 步验证' : !followClicked ? '先完成第 3 步关注' : '领取一个邀请码';
    }
  }
  document.querySelectorAll('.invite-follow-x').forEach(b => b.addEventListener('click', e => {
    if (!(ghToken && verified)){ e.preventDefault(); document.getElementById('inviteVerifyLink')?.scrollIntoView({behavior:'smooth',block:'center'}); return; }
    followClicked = true; localStorage.setItem('yt_follow_clicked','1'); paintSteps();
    fetch(API + '/invites/follow-click', {method:'POST',headers:{...authH,...proofH()}}).then(r=>r.json()).then(saveProof).catch(()=>{});
  }));
  paintSteps();
  document.getElementById('inviteVerifyBtn')?.addEventListener('click', async () => {
    const raw = document.getElementById('inviteVerifyLink').value.trim();
    const link = (raw.match(/https?:\/\/[^\s]+|(?:www\.|mobile\.)?(?:x|twitter)\.com\/[^\s]+/i) || [raw])[0];
    const vn = document.getElementById('inviteVerifyNote');
    if (!ghToken){ vn.textContent = '请先完成第 1 步 GitHub 登录，再验证链接。'; return; }
    if (!link){ vn.textContent = '请先贴上站长帖子的链接。'; return; }
    vn.textContent = '验证中…';
    try{
      const r = await fetch(API + '/invites/verify-link', {method:'POST',headers:{'Content-Type':'application/json; charset=utf-8',...authH,...proofH()},body:JSON.stringify({link})});
      const d = await r.json().catch(()=>({}));
      if (!r.ok){ vn.textContent = r.status===401 ? '请先完成第 1 步 GitHub 登录，再验证链接。' : (d.error || '验证失败，请贴正确的帖子链接。'); return; }
      saveProof(d); verified = true; localStorage.setItem('yt_verified','1'); vn.textContent = '验证通过 ✓'; paintSteps();
    }catch(_){ vn.textContent = '验证失败，请稍后再试。'; }
  });
  async function refreshMe(){
    try{
      const r = await fetch(API + '/invites/me' + (board ? '?category=' + board : ''), {headers:{...authH,...proofH()}});
      const d = await r.json();
      // 本地有 token 但服务端校验不过 = token 已失效/不是 GitHub 的，清掉假登录态让用户重新登录
      if (ghToken && !d.logged_in){
        localStorage.removeItem('yt_token');
        localStorage.removeItem('yt_email');
        localStorage.removeItem('yt_provider');
        sessionStorage.setItem('yt_login_expired', '1');
        location.reload();
        return;
      }
      if (d.verified && !verified){ verified = true; localStorage.setItem('yt_verified','1'); }
      if (d.follow_clicked && !followClicked){ followClicked = true; localStorage.setItem('yt_follow_clicked','1'); paintSteps(); }
      claimStatus = d.status || null; paintSteps();
      let banner = document.getElementById('invitePending');
      if ((d.pending_categories||[]).length){
        if (!banner){ banner = document.createElement('p'); banner.id='invitePending'; banner.className='invite-flow-text'; (zone.querySelector('.invite-tut-step[data-step="pass"] .invite-tut-body') || zone.querySelector('.invite-flow'))?.appendChild(banner); }
        banner.textContent = '你有板块待回传（' + d.pending_categories.map(c=>BOARDS[c]?.name||c).join('、') + '）。请把多余的邀请码分享回对应池子，完成这一棒；未回传不能在该板块再领。';
        const rm = document.getElementById('inviteReturnReminder');
        if (rm && !rm.dataset.shown){ rm.dataset.shown = '1'; rm.hidden = false; }
      } else if (banner) banner.remove();
    }catch(_){}
  }
  refreshMe();
  function stats(){
    const set = (id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
    // 多次数码按剩余次数计可领取、按已领次数计已传递、按总次数计已分享
    const rem = i => i.used ? 0 : (Number.isFinite(i.remaining) ? i.remaining : (i.claimed ? 0 : 1));
    const usedN = i => Number.isFinite(i.uses) ? i.uses : ((i.used||i.claimed) ? 1 : 0);
    const cap = i => Math.max(1, parseInt(i.maxUses)||1);
    const sum = (arr,f)=>arr.reduce((s,i)=>s+f(i),0);
    set('inviteAvail', sum(items,rem));
    set('inviteShared', sum(items,cap));
    set('inviteClaimed', sum(items,usedN));
    for (const slug of Object.keys(BOARDS)){
      const sub = items.filter(i=>catOf(i)===slug);
      document.querySelectorAll('[data-board-avail="'+slug+'"]').forEach(e=>e.textContent=sum(sub,rem));
      document.querySelectorAll('[data-board-shared="'+slug+'"]').forEach(e=>e.textContent=sum(sub,cap));
    }
    if (board){
      const sub = items.filter(i=>catOf(i)===board);
      set('inviteBoardAvail', sum(sub,rem));
      set('inviteBoardShared', sum(sub,cap));
      set('inviteBoardClaimed', sum(sub,usedN));
    }
  }
  function render(){
    stats();
    if (!board) return;
    const sub = items.filter(i=>catOf(i)===board);
    if (!sub.length){ listEl.innerHTML = '<p class="share-empty">暂无可领取的码。</p>'; return; }
    const avail = sub.filter(i=>!i.used && (Number.isFinite(i.remaining) ? i.remaining>0 : !i.claimed));
    listEl.innerHTML = avail.length ?
      '<button class="btn primary" data-claim-pool="1" type="button">领取一个邀请码</button>' :
      '<p class="share-empty">暂无可领取的码，等社区回传新码后再来。</p>';
    paintSteps();
  }
  function maybeShowEmpty(){
    if (!emptyPendingBoard || board !== emptyPendingBoard || !backend) return;
    // 其他弹窗还开着就排队等它关掉，不叠窗
    const others = ['inviteMaintenance','invitePromise','inviteReturnReminder'].map(id => document.getElementById(id)).filter(m => m && !m.hidden);
    if (others.length) return;
    const target = emptyPendingBoard;
    emptyPendingBoard = null;
    const rem = i => i.used ? 0 : (Number.isFinite(i.remaining) ? i.remaining : (i.claimed ? 0 : 1));
    const avail = items.filter(i=>catOf(i)===target).reduce((sum,i)=>sum+rem(i),0);
    if (avail <= 0){
      const m = document.getElementById(target === 'xiaoyuan' ? 'inviteXiaoyuanEmpty' : 'inviteXiaodouEmpty');
      if (m) m.hidden = false;
    }
  }
  function route(){
    const slug = location.hash.replace('#','');
    const prevBoard = board;
    board = BOARDS[slug] ? slug : null;
    if ((board === 'xiaoyuan' || board === 'xiaodou') && prevBoard !== board) emptyPendingBoard = board;
    if (board !== 'xiaoyuan' && board !== 'xiaodou'){
      emptyPendingBoard = null;
      ['inviteXiaoyuanEmpty','inviteXiaodouEmpty'].forEach(id => { const m = document.getElementById(id); if (m) m.hidden = true; });
    }
    boardsEl.hidden = !!board;
    zone.classList.toggle('invite-in-detail', !!board);
    detailEl.hidden = !board;
    if (board){
      document.getElementById('inviteBoardTitle').textContent = BOARDS[board].name + ' 邀请码互助区';
      document.getElementById('inviteBoardDesc').textContent = BOARDS[board].desc;
      document.getElementById('inviteServiceWrap').hidden = board !== 'other';
      noteEl.textContent = ''; formNote.textContent = ''; const rv=document.getElementById('inviteCodeReveal'); if(rv) rv.hidden = claimStatus!=='pending_return' || !document.getElementById('inviteCodeValue').textContent;
    }
    render(); refreshMe(); maybeShowEmpty();
  }
  async function load(){
    try{
      const r = await fetch(API + '/invites');
      if (!r.ok) throw 0;
      const d = await r.json();
      items = d.items || d || []; backend = true;
      // 维护提示：以后端 maintenance 状态为准，额度恢复后自动不再弹；小元说明写在同一弹窗文案里
      if (d.maintenance){
        const mm = document.getElementById('inviteMaintenance');
        if (mm && !mm.dataset.shown){
          mm.dataset.shown = '1';
          if (d.recover_at){
            const t = new Date(d.recover_at).toLocaleString('zh-CN', { timeZone:'Asia/Shanghai', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hour12:false });
            document.getElementById('inviteMaintenanceText').textContent = '邀请码池子正在维护，暂时不能领取和回传。统计和浏览不受影响，可以先看看各板块还剩多少码。预计 ' + t + '（北京时间）恢复，恢复后本提示自动消失。经查小元贡献邀请码池有很多无效邀请码，现已优化清空乱填的码，目前暂缺小元邀请码。小豆邀请码已全部被领取，目前暂缺小豆邀请码，有多余的欢迎回传到小豆板块。';
          }
          mm.hidden = false;
        }
      }
    }catch(e){
      items = JSON.parse(localStorage.getItem('yt-invites') || '[]');
      noteEl.textContent = '暂时连不上活动后端，请稍后再试。';
    }
    route();
  }
  listEl.addEventListener('click', async e => {
    const claim = e.target.closest('[data-claim-pool]'), used = e.target.closest('[data-used]');
    const id = used?.dataset.used;
    if (!claim && !id) return;
    const it = items.find(i=>String(i.id)===String(id));
    if (claim && !ghToken){ noteEl.textContent = '第 1 步：请先用 GitHub 登录。'; return; }
    if (claim && !verified){ noteEl.textContent = '第 2 步：请先看帖并贴链接验证。'; return; }
    if (claim && !followClicked){ noteEl.textContent = '第 3 步：请先点「关注 @tyyteny」按钮，点过才解锁领取。'; return; }
    if (claim){
      const modal = document.getElementById('invitePromise');
      if (modal && !modal.dataset.confirmed){ modal.hidden = false; return; }
      const btn = listEl.querySelector('[data-claim-pool]');
      if (btn){ btn.disabled = true; btn.textContent = '服务器正在下发邀请码…'; }
      noteEl.textContent = '服务器正在下发邀请码…';
      try{
        const r = await fetch(API + '/invites/claim', {method:'POST',headers:{'Content-Type':'application/json',...authH,...proofH()},body:JSON.stringify({category:board})});
        const d = await r.json().catch(()=>({}));
        if (!r.ok){ noteEl.textContent = (d.error || '领取失败，请稍后再试。') + ' 可点按钮重试。'; if (btn){ btn.disabled = false; btn.textContent = '领取一个邀请码'; } if (modal) delete modal.dataset.confirmed; return; }
        try{ await navigator.clipboard.writeText(d.code); }catch(_){}
        claimStatus = 'pending_return';
        const reveal = document.getElementById('inviteCodeReveal');
        document.getElementById('inviteCodeValue').textContent = d.code;
        reveal.hidden = false;
        noteEl.textContent = '领取成功！尽快使用，不要囤积。用完记得回传新码，一棒接一棒。';
        paintSteps(); refreshMe(); load();
      }catch(_){ noteEl.textContent = '领取失败，网络异常，可点按钮重试。'; const b2 = listEl.querySelector('[data-claim-pool]'); if (b2){ b2.disabled = false; b2.textContent = '领取一个邀请码'; } if (modal) delete modal.dataset.confirmed; }
      return;
    }
    if (used && it){
      it.used = true;
      if (backend) fetch(API + '/invites/used', {method:'POST',headers:{'Content-Type':'application/json',...authH},body:JSON.stringify({id})}).catch(()=>{});
      else localStorage.setItem('yt-invites', JSON.stringify(items));
      render();
    }
  });
  document.getElementById('inviteXiaoyuanEmptyOk')?.addEventListener('click', () => { document.getElementById('inviteXiaoyuanEmpty').hidden = true; });
  document.getElementById('inviteXiaodouEmptyOk')?.addEventListener('click', () => { document.getElementById('inviteXiaodouEmpty').hidden = true; });
  document.getElementById('inviteMaintenanceOk')?.addEventListener('click', () => { document.getElementById('inviteMaintenance').hidden = true; maybeShowEmpty(); });
  document.getElementById('inviteReturnLater')?.addEventListener('click', () => { document.getElementById('inviteReturnReminder').hidden = true; maybeShowEmpty(); });
  document.getElementById('inviteReturnGo')?.addEventListener('click', () => {
    document.getElementById('inviteReturnReminder').hidden = true;
    const pass = zone.querySelector('[data-step="pass"]');
    if (pass && pass.offsetParent) pass.scrollIntoView({behavior:'smooth',block:'center'});
    else document.getElementById('inviteBoards')?.scrollIntoView({behavior:'smooth'});
  });
  document.getElementById('invitePromiseCancel')?.addEventListener('click', () => { document.getElementById('invitePromise').hidden = true; maybeShowEmpty(); });
  document.getElementById('invitePromiseOk')?.addEventListener('click', () => {
    const modal = document.getElementById('invitePromise'); modal.hidden = true; modal.dataset.confirmed = '1';
    listEl.querySelector('[data-claim-pool]')?.click();
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!board) return;
    const svc = document.getElementById('inviteService').value.trim();
    const payload = { category: board,
      service: board === 'other' ? svc : BOARDS[board].name,
      code: document.getElementById('inviteCode').value.trim(),
      desc: '' };
    if (!payload.service || !payload.code){ formNote.textContent = '请填好平台和邀请码。'; return; }
    const CODE_FORMAT = { xiaoyuan: /^[0-9A-Z]{5}$/, xiaodou: /^[0-9A-Z]{6}$/, muse: /^[0-9A-Z]{6}$/ };
    if (CODE_FORMAT[board] && !CODE_FORMAT[board].test(payload.code)){ formNote.textContent = BOARDS[board].name + '邀请码应为' + (board === 'xiaoyuan' ? 5 : 6) + '位数字或大写字母，请检查后再回传。'; return; }
    if (backend){
      try{
        const r = await fetch(API + '/invites', {method:'POST',headers:{'Content-Type':'application/json',...authH,...proofH()},body:JSON.stringify(payload)});
        const d = await r.json().catch(()=>({}));
        if (!r.ok){ formNote.textContent = d.error || '提交失败，请稍后再试。'; return; }
        if (d.item) items.unshift(d.item);
        formNote.textContent = d.message || '回传成功，谢谢你一棒接一棒把邀请码传递下去。'; refreshMe();
      }catch(_){ formNote.textContent = '提交失败，请稍后再试。'; return; }
    } else {
      items.unshift({id: Date.now(), ...payload, used:false});
      localStorage.setItem('yt-invites', JSON.stringify(items));
      formNote.textContent = '已记录到本地预览。后端上线后即可全站共享。';
    }
    form.reset(); submit.disabled = true; render();
  });
  window.addEventListener('hashchange', route);
  route(); load();
})();

/* 手机左右滑切栏 SPA 2027-01-01: 三栏预加载轨道滑动,不刷新不闪白;桌面不启用 */
(() => {
  if (window.self !== window.top || new URLSearchParams(location.search).has('embed')) return;
  const COLS = [
    { key: 'home', href: 'index.html', title: 'YunTai - 免费在线工具集合，不上传数据', nav: 'nav a.home-link', match: p => p === '/' || p.endsWith('/index.html') },
    { key: 'prob', href: 'prob.html', title: 'YunTai Prob 1.0 自研模型 - BTC / ETH 10 分钟方向概率', nav: 'nav a.trial', match: p => p.endsWith('/prob.html') },
    { key: 'share', href: 'share.html', title: 'YT共享 - 免费资源共享区 | YunTai', nav: 'nav a.share-link', match: p => p.endsWith('/share.html') },
  ];
  let idx = COLS.findIndex(c => c.match(location.pathname));
  if (idx < 0) return;
  const mq = matchMedia('(max-width:720px) and (pointer:coarse)');
  if (!mq.matches) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  if (!main || !header) return;
  sessionStorage.removeItem('yt_swipe_dir');

  /* 组装轨道:当前页 DOM 作一栏,另两栏 iframe 预加载,滑动整轨平移 */
  const track = document.createElement('div');
  track.className = 'spa-track';
  const panels = COLS.map((col, i) => {
    const panel = document.createElement('section');
    panel.className = 'spa-panel';
    panel.dataset.col = col.key;
    if (i === idx) {
      const footer = document.querySelector('footer');
      panel.appendChild(main);
      if (footer) panel.appendChild(footer);
    } else {
      const frame = document.createElement('iframe');
      frame.className = 'spa-frame';
      frame.title = col.title;
      frame.dataset.col = col.key;
      panel.appendChild(frame);
    }
    track.appendChild(panel);
    return panel;
  });
  header.after(track);
  document.body.classList.add('spa-on');
  const setTop = () => document.documentElement.style.setProperty('--spa-top', header.offsetHeight + 'px');
  setTop();
  addEventListener('resize', () => { setTop(); setTrack(0, false); });
  mq.addEventListener && mq.addEventListener('change', () => location.reload());

  const gate = document.querySelector('#gateModal');
  let gatePending = document.body.dataset.tool === 'prob' && !localStorage.getItem('yt_token');
  const showGate = () => {
    if (!gate || localStorage.getItem('yt_token')) return;
    gate.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const hideGate = () => {
    if (!gate) return;
    gate.classList.remove('open');
    document.body.style.overflow = '';
    gatePending = false;
  };
  const gateConfirm = document.querySelector('#gateConfirm');
  if (gateConfirm) gateConfirm.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    hideGate(); switchTo(0, true);
  }, true);

  function setTrack(dx, animate) {
    track.classList.toggle('spa-anim', !!animate && !reduced);
    track.style.transform = `translate3d(${-idx * (panels[0].clientWidth || innerWidth) + dx}px,0,0)`;
  }
  function paintNav() {
    COLS.forEach((col, i) => {
      const a = document.querySelector(col.nav);
      if (a) a.classList.toggle('active', i === idx);
      panels[i].toggleAttribute('inert', i !== idx);
      panels[i].setAttribute('aria-hidden', i === idx ? 'false' : 'true');
    });
    document.title = COLS[idx].title;
  }
  function switchTo(next, push) {
    if (!COLS[next]) { setTrack(0, true); return; }
    idx = next;
    setTrack(0, true);
    paintNav();
    if (push) history.pushState({ spa: COLS[idx].key }, '', COLS[idx].href);
    if (COLS[idx].key === 'prob' && gatePending) setTimeout(showGate, reduced ? 0 : 390);
    else if (gate && gate.classList.contains('open') && COLS[idx].key !== 'prob') hideGate();
  }

  /* 预加载另两栏:隐藏各自顶栏/灌水,登录门上交外层全屏弹窗 */
  const loadFrames = () => panels.forEach((panel, i) => {
    const frame = panel.querySelector('iframe');
    if (!frame || frame.src) return;
    frame.addEventListener('load', () => {
      try {
        const doc = frame.contentDocument;
        const style = doc.createElement('style');
        style.textContent = 'header,.flood-btn,.flood-water{display:none!important}main{animation:none!important}';
        doc.head.appendChild(style);
        const innerGate = doc.querySelector('#gateModal');
        if (COLS[i].key === 'prob' && innerGate && innerGate.classList.contains('open')) {
          innerGate.classList.remove('open');
          doc.body.style.overflow = '';
          gatePending = true;
          if (idx === i) showGate();
        }
        attachTouch(frame.contentWindow, doc);
      } catch (_) { /* 同源预期内,失败则该栏仍可点导航整页跳转 */ }
    });
    frame.src = COLS[i].href + '?embed=1';
  });
  if ('requestIdleCallback' in window) requestIdleCallback(loadFrames, { timeout: 1200 });
  else setTimeout(loadFrames, 350);

  /* 顶栏导航也走轨道切换,不刷新 */
  COLS.forEach((col, i) => {
    const a = document.querySelector(col.nav);
    if (!a) return;
    a.addEventListener('click', e => {
      e.preventDefault();
      const frame = panels[i].querySelector('iframe');
      if (frame && frame.contentWindow) {
        try {
          const p = frame.contentWindow.location.pathname;
          if (!col.match(p)) frame.src = col.href + '?embed=1';
        } catch (_) {}
      }
      if (i !== idx) switchTo(i, true);
      else panels[i].scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
  addEventListener('popstate', () => {
    const i = COLS.findIndex(c => c.match(location.pathname));
    if (i >= 0 && i !== idx) switchTo(i, false);
  });

  /* 跟手滑动:当前栏与预加载栏文档都接同一套手势 */
  let sx = 0, sy = 0, dx = 0, st = 0, state = 0;
  let suppressClick = false;
  const blocked = (doc, t) => {
    if (!t || !t.closest) return true;
    if (t.closest('input,textarea,select,[contenteditable],header,footer,.modal.open,.invite-promise:not([hidden]),.share-modal.open,canvas,video,.flood-btn,.share-fab,[data-no-swipe]')) return true;
    if (document.querySelector('.modal.open,.invite-promise:not([hidden]),.share-modal.open')) return true;
    if (doc !== document && doc.querySelector('.modal.open,.invite-promise:not([hidden]),.share-modal.open')) return true;
    let el = t;
    while (el && el !== doc.body) {
      if (el.scrollWidth > el.clientWidth + 4) {
        const ox = doc.defaultView.getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      el = el.parentElement;
    }
    return false;
  };
  function attachTouch(win, doc) {
    if (!win || win.__ytSpaTouch) return;
    win.__ytSpaTouch = true;
    win.addEventListener('touchstart', e => {
      state = 0; dx = 0;
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX < 24 || t.clientX > innerWidth - 24) return;
      if (blocked(doc, e.target)) return;
      sx = t.clientX; sy = t.clientY; st = performance.now(); state = 1;
    }, { passive: true });
    win.addEventListener('touchmove', e => {
      if (!state || state === 3 || e.touches.length !== 1) return;
      const t = e.touches[0];
      const mx = t.clientX - sx, my = t.clientY - sy;
      if (state === 1) {
        if (Math.abs(my) > 14 && Math.abs(my) >= Math.abs(mx)) { state = 3; return; }
        if (Math.abs(mx) < 12 || Math.abs(mx) < Math.abs(my) * 1.4) return;
        state = 2;
        track.classList.remove('spa-anim');
      }
      dx = mx;
      const dir = dx < 0 ? 1 : -1;
      setTrack(COLS[idx + dir] ? dx : dx * .28, false);
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    const end = () => {
      if (state !== 2) { state = 0; return; }
      state = 0;
      const vel = Math.abs(dx) / Math.max(performance.now() - st, 1);
      const dir = dx < 0 ? 1 : -1;
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 350);
      if (COLS[idx + dir] && (Math.abs(dx) > 72 || (Math.abs(dx) > 36 && vel > .45))) switchTo(idx + dir, true);
      else setTrack(0, true);
      dx = 0;
    };
    win.addEventListener('touchend', end, { passive: true });
    win.addEventListener('touchcancel', () => { if (state === 2) setTrack(0, true); state = 0; dx = 0; }, { passive: true });
    doc.addEventListener('click', e => {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }
  attachTouch(window, document);
  setTrack(0, false);
  paintNav();
  if (gatePending) showGate();
})();

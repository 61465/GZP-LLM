/* ============================================================
   GZP · Premium Chat UI
   No build step. Vanilla JS. LocalStorage persistence.
   ============================================================ */

// ---------- i18n ----------
const I18N = {
  ar: {
    'brand.sub': 'نموذج ذكاء عربي',
    'chat.new': 'محادثة جديدة',
    'chat.recent': 'المحادثات الأخيرة',
    'chat.untitled': 'محادثة جديدة',
    'settings.open': 'الإعدادات',
    'settings.title': 'الإعدادات',
    'settings.backend': 'رابط الخادم (Backend URL)',
    'settings.token': 'رمز Bearer (للخصوصي)',
    'settings.language': 'اللغة',
    'settings.theme': 'المظهر',
    'settings.test': 'اختبار الاتصال',
    'settings.clear': 'مسح كل السجل',
    'empty.title': 'مرحباً بك في GZP',
    'empty.sub': 'نموذج ذكاء عربي مجاني · 108 وكيل متخصص · ذاكرة مستمرة',
    'prompt.example': 'اشرح لي مفهوم البلوكشين كأنني في المدرسة الثانوية',
    'composer.placeholder': 'اكتب رسالتك... (Shift+Enter لسطر جديد)',
    'composer.hint': 'GZP قد يخطئ · تحقق من المعلومات الحساسة',
    'panel.rag': 'المصادر المسترجعة',
    'panel.coherence': 'اتساق الشخصية',
    'panel.tools': 'الوكلاء المستخدمون',
    'panel.thinking': 'التفكير المباشر',
    'action.copy': 'نسخ', 'action.regen': 'إعادة توليد', 'action.edit': 'تعديل',
    'action.copied': 'تم النسخ',
    'conn.ok': 'الاتصال يعمل ✓', 'conn.err': 'فشل الاتصال',
    'confirm.clear': 'هل أنت متأكد؟ سيتم حذف جميع المحادثات.',
    'toast.saved': 'تم الحفظ', 'toast.cleared': 'تم مسح السجل'
  },
  en: {
    'brand.sub': 'Arabic AI Model',
    'chat.new': 'New Chat',
    'chat.recent': 'Recent Chats',
    'chat.untitled': 'New Chat',
    'settings.open': 'Settings',
    'settings.title': 'Settings',
    'settings.backend': 'Backend URL',
    'settings.token': 'Bearer Token (for private)',
    'settings.language': 'Language',
    'settings.theme': 'Theme',
    'settings.test': 'Test connection',
    'settings.clear': 'Clear all history',
    'empty.title': 'Welcome to GZP',
    'empty.sub': 'Free Arabic AI · 108 specialized agents · Persistent memory',
    'prompt.example': 'Explain blockchain to me like I\'m in high school',
    'composer.placeholder': 'Type your message... (Shift+Enter for newline)',
    'composer.hint': 'GZP may make mistakes · Verify sensitive info',
    'panel.rag': 'Retrieved sources',
    'panel.coherence': 'Persona coherence',
    'panel.tools': 'Agents invoked',
    'panel.thinking': 'Live thinking',
    'action.copy': 'Copy', 'action.regen': 'Regenerate', 'action.edit': 'Edit',
    'action.copied': 'Copied',
    'conn.ok': 'Connection OK ✓', 'conn.err': 'Connection failed',
    'confirm.clear': 'Are you sure? All chats will be deleted.',
    'toast.saved': 'Saved', 'toast.cleared': 'History cleared'
  }
};

const DEFAULT_BACKEND = '';  // empty = demo mode until backend is configured in Settings

// ---------- Settings Manager ----------
class Settings {
  constructor() {
    const s = JSON.parse(localStorage.getItem('gzp_settings') || '{}');
    this.backend = s.backend || DEFAULT_BACKEND;
    this.token = s.token || '';
    this.lang = s.lang || 'ar';
    this.theme = s.theme || 'dark';
    this.model = s.model || 'lite';
  }
  save() {
    localStorage.setItem('gzp_settings', JSON.stringify({
      backend: this.backend, token: this.token, lang: this.lang,
      theme: this.theme, model: this.model
    }));
  }
}

const settings = new Settings();

function t(key) { return (I18N[settings.lang] || I18N.ar)[key] || key; }

function applyI18n() {
  document.documentElement.lang = settings.lang;
  document.documentElement.dir = settings.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    el.textContent = t(k);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
  });
  document.getElementById('langLabel').textContent = settings.lang === 'ar' ? 'EN' : 'ع';
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', settings.theme);
}

// ---------- Markdown ----------
class MarkdownRenderer {
  static setup() {
    marked.setOptions({
      breaks: true,
      gfm: true,
      headerIds: false,
      mangle: false
    });
  }
  static render(text) {
    if (!text) return '';
    const raw = marked.parse(text);
    const clean = DOMPurify.sanitize(raw, {
      ADD_ATTR: ['target']
    });
    return clean;
  }
  static enhance(container) {
    container.querySelectorAll('pre code').forEach(code => {
      const pre = code.parentElement;
      if (pre.dataset.enhanced) return;
      pre.dataset.enhanced = '1';
      let lang = 'text';
      code.classList.forEach(c => { if (c.startsWith('language-')) lang = c.slice(9); });
      if (lang !== 'text' && Prism.languages[lang]) {
        code.innerHTML = Prism.highlight(code.textContent, Prism.languages[lang], lang);
      }
      const header = document.createElement('div');
      header.className = 'code-header';
      header.innerHTML = `<span class="code-lang">${lang}</span><button class="code-copy">${t('action.copy')}</button>`;
      pre.insertBefore(header, code);
      header.querySelector('.code-copy').onclick = () => {
        navigator.clipboard.writeText(code.textContent);
        toast(t('action.copied'));
      };
    });
    container.querySelectorAll('a[href]').forEach(a => {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
  }
}

// ---------- Voice Input ----------
class VoiceInput {
  constructor(onResult) {
    this.onResult = onResult;
    this.rec = null;
    this.active = false;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      this.rec = new SR();
      this.rec.continuous = false;
      this.rec.interimResults = true;
      this.rec.onresult = e => {
        let final = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          final += e.results[i][0].transcript;
        }
        onResult(final);
      };
      this.rec.onend = () => { this.active = false; this.updateUI(); };
      this.rec.onerror = () => { this.active = false; this.updateUI(); };
    }
  }
  toggle() {
    if (!this.rec) { toast('Voice not supported in this browser'); return; }
    if (this.active) { this.rec.stop(); }
    else {
      this.rec.lang = settings.lang === 'ar' ? 'ar-EG' : 'en-US';
      try { this.rec.start(); this.active = true; this.updateUI(); }
      catch (e) { console.warn(e); }
    }
  }
  updateUI() {
    const btn = document.getElementById('voiceBtn');
    btn.classList.toggle('voice-active', this.active);
  }
}

// ---------- Chat Manager ----------
class ChatManager {
  constructor() {
    this.chats = JSON.parse(localStorage.getItem('gzp_chats') || '[]');
    this.currentId = null;
    this.abortController = null;
    this.streaming = false;
  }

  save() {
    localStorage.setItem('gzp_chats', JSON.stringify(this.chats.slice(0, 50)));
  }

  get current() {
    return this.chats.find(c => c.id === this.currentId);
  }

  newChat() {
    const id = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const chat = { id, title: t('chat.untitled'), messages: [], createdAt: Date.now() };
    this.chats.unshift(chat);
    this.currentId = id;
    this.save();
    this.renderList();
    this.renderMessages();
    this.updateTitle();
  }

  loadChat(id) {
    if (this.streaming) this.stopStream();
    this.currentId = id;
    this.renderList();
    this.renderMessages();
    this.updateTitle();
  }

  deleteChat(id) {
    this.chats = this.chats.filter(c => c.id !== id);
    if (this.currentId === id) {
      this.currentId = this.chats[0]?.id || null;
      if (!this.currentId) this.newChat();
    }
    this.save();
    this.renderList();
    this.renderMessages();
    this.updateTitle();
  }

  renderList() {
    const list = document.getElementById('chatList');
    list.innerHTML = '';
    this.chats.forEach(c => {
      const li = document.createElement('li');
      li.className = 'chat-item' + (c.id === this.currentId ? ' active' : '');
      li.innerHTML = `
        <span class="chat-item-title">${escapeHTML(c.title)}</span>
        <button class="chat-item-del" title="Delete">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
        </button>`;
      li.querySelector('.chat-item-title').onclick = () => this.loadChat(c.id);
      li.querySelector('.chat-item-del').onclick = (e) => {
        e.stopPropagation();
        this.deleteChat(c.id);
      };
      list.appendChild(li);
    });
  }

  updateTitle() {
    document.getElementById('chatTitle').textContent = this.current?.title || t('chat.untitled');
  }

  renderMessages() {
    const wrap = document.getElementById('messages');
    wrap.innerHTML = '';
    const chat = this.current;
    if (!chat || chat.messages.length === 0) {
      wrap.innerHTML = this._emptyHTML();
      this._bindEmpty();
      return;
    }
    chat.messages.forEach((m, idx) => wrap.appendChild(this.renderMessage(m, idx)));
    this.scrollBottom();
  }

  _emptyHTML() {
    return `<div class="empty-state">
      <div class="empty-logo"><img src="assets/logo.svg" width="80" height="80" alt=""></div>
      <h1 class="empty-title">${t('empty.title')}</h1>
      <p class="empty-sub">${t('empty.sub')}</p>
      <div class="prompt-suggestions">
        <button class="prompt-card" data-prompt="${escapeAttr(t('prompt.example'))}">
          <div class="prompt-icon">💡</div>
          <div class="prompt-text">${t('prompt.example')}</div>
        </button>
      </div>
    </div>`;
  }

  _bindEmpty() {
    document.querySelectorAll('.prompt-card').forEach(c => {
      c.onclick = () => {
        const p = c.getAttribute('data-prompt');
        document.getElementById('composerInput').value = p;
        document.getElementById('composerInput').dispatchEvent(new Event('input'));
        this.sendMessage(p);
      };
    });
  }

  renderMessage(m, idx) {
    const el = document.createElement('div');
    el.className = 'msg msg-' + m.role;
    el.dataset.idx = idx;
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    const content = document.createElement('div');
    content.className = 'msg-content';
    if (m.role === 'user') {
      content.textContent = m.content;
    } else {
      content.innerHTML = MarkdownRenderer.render(m.content || '');
      MarkdownRenderer.enhance(content);
    }
    bubble.appendChild(content);

    // Differentiator panels (assistant)
    if (m.role === 'assistant' && m.meta) {
      const panels = this._renderPanels(m.meta);
      if (panels) bubble.appendChild(panels);
    }
    el.appendChild(bubble);

    // Actions
    const actions = document.createElement('div');
    actions.className = 'msg-actions';
    if (m.role === 'assistant') {
      const copyBtn = actionBtn('📋', t('action.copy'), () => {
        navigator.clipboard.writeText(m.content);
        toast(t('action.copied'));
      });
      const regenBtn = actionBtn('🔄', t('action.regen'), () => this.regenerate(idx));
      actions.appendChild(copyBtn);
      actions.appendChild(regenBtn);
    } else {
      const editBtn = actionBtn('✏️', t('action.edit'), () => {
        document.getElementById('composerInput').value = m.content;
        document.getElementById('composerInput').focus();
      });
      actions.appendChild(editBtn);
    }
    el.appendChild(actions);
    return el;
  }

  _renderPanels(meta) {
    const parts = [];
    if (meta.rag_docs?.length) {
      const body = meta.rag_docs.map(d => `
        <div class="rag-doc">
          <span class="rag-doc-score">${(d.score || 0).toFixed(2)}</span>
          <div class="rag-doc-title">${escapeHTML(d.title || d.source || 'doc')}</div>
          <div>${escapeHTML((d.snippet || '').slice(0, 160))}</div>
        </div>`).join('');
      parts.push(panelHTML('🧠', t('panel.rag'), `${meta.rag_docs.length}`, body));
    }
    if (typeof meta.coherence_score === 'number') {
      const pct = Math.round(meta.coherence_score * 100);
      parts.push(panelHTML('🎭', t('panel.coherence'), `${pct}%`,
        `<div>Persona alignment: <strong>${pct}%</strong></div>
         <div class="coherence-bar"><div class="coherence-fill" style="width:${pct}%"></div></div>`));
    }
    if (meta.tool_calls?.length) {
      const body = meta.tool_calls.map(t => `<span class="tool-chip">${escapeHTML(t)}</span>`).join('');
      parts.push(panelHTML('🔧', t('panel.tools'), `${meta.tool_calls.length}`, body));
    }
    if (meta.thinking) {
      const th = meta.thinking;
      const body = `
        ${th.facts?.length ? `<div class="thinking-item"><span class="thinking-label">Facts:</span> ${th.facts.map(f => escapeHTML(f)).join(', ')}</div>` : ''}
        ${th.plan ? `<div class="thinking-item"><span class="thinking-label">Plan:</span> ${escapeHTML(th.plan)}</div>` : ''}
        ${th.progress ? `<div class="thinking-item"><span class="thinking-label">Progress:</span> ${escapeHTML(th.progress)}</div>` : ''}
      `;
      parts.push(panelHTML('💭', t('panel.thinking'), '', body));
    }
    if (!parts.length) return null;
    const wrap = document.createElement('div');
    wrap.className = 'diff-panels';
    wrap.innerHTML = parts.join('');
    wrap.querySelectorAll('.diff-panel-header').forEach(h => {
      h.onclick = () => h.parentElement.classList.toggle('open');
    });
    return wrap;
  }

  scrollBottom() {
    const wrap = document.getElementById('messagesWrap');
    requestAnimationFrame(() => { wrap.scrollTop = wrap.scrollHeight; });
  }

  async sendMessage(text) {
    if (!text || !text.trim() || this.streaming) return;
    if (!this.current) this.newChat();
    const chat = this.current;

    chat.messages.push({ role: 'user', content: text.trim() });
    if (chat.messages.length === 1) {
      chat.title = text.trim().slice(0, 40) + (text.length > 40 ? '…' : '');
      this.updateTitle();
      this.renderList();
    }
    this.save();
    this.renderMessages();

    // Add streaming assistant placeholder
    const assistantMsg = { role: 'assistant', content: '', meta: {} };
    chat.messages.push(assistantMsg);
    const el = this.renderMessage(assistantMsg, chat.messages.length - 1);
    const contentEl = el.querySelector('.msg-content');
    contentEl.classList.add('streaming-cursor');
    document.getElementById('messages').appendChild(el);
    this.scrollBottom();

    await this._streamResponse(text.trim(), assistantMsg, el);
  }

  async _streamResponse(userText, assistantMsg, el) {
    this.streaming = true;
    this.setSendMode(true);
    this.abortController = new AbortController();

    const history = this.current.messages.slice(0, -1).map(m => ({
      role: m.role, content: m.content
    }));

    // No backend configured -> demo mode (canned intelligent replies)
    if (!settings.backend || !settings.backend.trim()) {
      const demoReply = await gzpDemoReply(userText, history);
      assistantMsg.content = demoReply;
      assistantMsg.meta = assistantMsg.meta || {};
      assistantMsg.meta.demo = true;
      const contentEl = el.querySelector('.msg-content');
      contentEl.classList.remove('streaming-cursor');
      this._renderContent(assistantMsg, contentEl);
      this.streaming = false;
      this.setSendMode(false);
      this.save();
      return;
    }

    try {
      const url = settings.backend.replace(/\/$/, '') + '/api/public/chat/stream';
      const headers = { 'Content-Type': 'application/json' };
      if (settings.token) headers['Authorization'] = 'Bearer ' + settings.token;

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: userText,
          session_id: this.current.id,
          history,
          model: settings.model
        }),
        signal: this.abortController.signal
      });

      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);

      const contentEl = el.querySelector('.msg-content');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const s = line.trim();
          if (!s) continue;
          const payload = s.startsWith('data:') ? s.slice(5).trim() : s;
          if (payload === '[DONE]') continue;
          let obj;
          try { obj = JSON.parse(payload); } catch { continue; }
          this._handleFrame(obj, assistantMsg, contentEl, el);
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        // Backend unreachable -> Demo Mode so the UI is still useful.
        try {
          const demoReply = await gzpDemoReply(userText, this.current.messages.slice(0, -1));
          assistantMsg.content = demoReply;
          assistantMsg.meta = assistantMsg.meta || {};
          assistantMsg.meta.demo = true;
        } catch (e2) {
          assistantMsg.content = 'Backend unreachable and demo fallback failed: ' + (err.message || 'error');
        }
        this._renderContent(assistantMsg, el.querySelector('.msg-content'));
      }
    } finally {
      this.streaming = false;
      this.setSendMode(false);
      el.querySelector('.msg-content').classList.remove('streaming-cursor');
      // Re-render with panels
      const idx = parseInt(el.dataset.idx, 10);
      const fresh = this.renderMessage(assistantMsg, idx);
      el.replaceWith(fresh);
      this.save();
      this.refreshRate();
    }
  }

  _handleFrame(obj, msg, contentEl, el) {
    if (obj.token) {
      msg.content += obj.token;
      this._renderContent(msg, contentEl);
      this.scrollBottom();
    }
    if (obj.error) {
      msg.content += '\n\n⚠️ ' + obj.error;
      this._renderContent(msg, contentEl);
    }
    if (obj.rag_docs) msg.meta.rag_docs = obj.rag_docs;
    if (typeof obj.coherence_score === 'number') msg.meta.coherence_score = obj.coherence_score;
    if (obj.tool_call) {
      msg.meta.tool_calls = msg.meta.tool_calls || [];
      msg.meta.tool_calls.push(obj.tool_call);
    }
    if (obj.thinking) msg.meta.thinking = obj.thinking;
    if (obj.done) { /* handled in finally */ }
  }

  _renderContent(msg, contentEl) {
    contentEl.innerHTML = MarkdownRenderer.render(msg.content);
    MarkdownRenderer.enhance(contentEl);
    contentEl.classList.add('streaming-cursor');
  }

  stopStream() {
    if (this.abortController) this.abortController.abort();
  }

  setSendMode(streaming) {
    const btn = document.getElementById('sendBtn');
    btn.classList.toggle('stop', streaming);
    btn.innerHTML = streaming
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
  }

  regenerate(idx) {
    const chat = this.current;
    if (!chat) return;
    // Find last user message before idx
    let userIdx = idx - 1;
    while (userIdx >= 0 && chat.messages[userIdx].role !== 'user') userIdx--;
    if (userIdx < 0) return;
    const userText = chat.messages[userIdx].content;
    // Remove all messages from userIdx onward
    chat.messages = chat.messages.slice(0, userIdx);
    this.save();
    this.sendMessage(userText);
  }

  async refreshRate() {
    if (!this.currentId) return;
    try {
      const url = settings.backend.replace(/\/$/, '') + '/api/public/rate_status/' + encodeURIComponent(this.currentId);
      const res = await fetch(url);
      if (res.ok) {
        const d = await res.json();
        const used = d.used ?? d.count ?? '—';
        const lim = d.limit ?? d.max ?? '—';
        document.getElementById('rateChip').textContent = `${used} / ${lim}`;
      }
    } catch {}
  }
}

// ---------- Helpers ----------
function escapeHTML(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}
function escapeAttr(s) { return escapeHTML(s).replace(/"/g, '&quot;'); }

function actionBtn(icon, label, onClick) {
  const b = document.createElement('button');
  b.className = 'msg-action-btn';
  b.innerHTML = `<span>${icon}</span><span>${label}</span>`;
  b.onclick = onClick;
  return b;
}

function panelHTML(icon, title, meta, body) {
  return `<div class="diff-panel">
    <div class="diff-panel-header">
      <span class="diff-panel-icon">${icon}</span>
      <span class="diff-panel-title">${title}</span>
      ${meta ? `<span style="color:var(--text-3);font-size:11px">${meta}</span>` : ''}
      <svg class="diff-panel-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>
    </div>
    <div class="diff-panel-body">${body}</div>
  </div>`;
}

let _toastT;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_toastT);
  _toastT = setTimeout(() => el.classList.remove('show'), 2000);
}

// ---------- App Boot ----------
const chat = new ChatManager();
let voice;

function bindComposer() {
  const input = document.getElementById('composerInput');
  const send = document.getElementById('sendBtn');
  const count = document.getElementById('charCount');

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 200) + 'px';
    count.textContent = input.value.length;
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  });

  send.onclick = () => {
    if (chat.streaming) chat.stopStream();
    else submit();
  };

  function submit() {
    const v = input.value.trim();
    if (!v) return;
    input.value = '';
    input.style.height = 'auto';
    count.textContent = '0';
    chat.sendMessage(v);
  }
}

function bindSidebar() {
  document.getElementById('newChatBtn').onclick = () => {
    chat.newChat();
    document.getElementById('sidebar').classList.remove('open');
  };
  document.getElementById('sidebarToggle').onclick = () => {
    document.getElementById('sidebar').classList.toggle('open');
  };
  document.getElementById('sidebarClose').onclick = () => {
    document.getElementById('sidebar').classList.remove('open');
  };
}

function bindTopbar() {
  document.getElementById('themeToggle').onclick = () => {
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    settings.save();
    applyTheme();
    syncSegmented();
  };
  document.getElementById('langToggle').onclick = () => {
    settings.lang = settings.lang === 'ar' ? 'en' : 'ar';
    settings.save();
    applyI18n();
    chat.renderMessages();
    syncSegmented();
  };
  document.getElementById('modelSelect').addEventListener('change', e => {
    settings.model = e.target.value;
    settings.save();
    const label = { lite: 'GZP-Lite', ultra: 'GZP-Ultra', cascade: 'Cascade' }[settings.model];
    document.getElementById('modelBadge').textContent = label;
  });
}

function bindSettings() {
  const drawer = document.getElementById('settingsDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const open = () => { drawer.classList.add('open'); backdrop.classList.add('open'); loadFields(); };
  const close = () => { drawer.classList.remove('open'); backdrop.classList.remove('open'); };
  document.getElementById('openSettings').onclick = open;
  document.getElementById('closeSettings').onclick = close;
  backdrop.onclick = close;

  const backendInput = document.getElementById('backendUrl');
  const tokenInput = document.getElementById('bearerToken');

  function loadFields() {
    backendInput.value = settings.backend;
    tokenInput.value = settings.token;
  }
  backendInput.addEventListener('change', () => {
    settings.backend = backendInput.value.trim() || DEFAULT_BACKEND;
    settings.save();
    toast(t('toast.saved'));
  });
  tokenInput.addEventListener('change', () => {
    settings.token = tokenInput.value.trim();
    settings.save();
    toast(t('toast.saved'));
  });

  document.querySelectorAll('.segmented button[data-lang]').forEach(b => {
    b.onclick = () => {
      settings.lang = b.getAttribute('data-lang');
      settings.save();
      applyI18n();
      chat.renderMessages();
      syncSegmented();
    };
  });
  document.querySelectorAll('.segmented button[data-theme]').forEach(b => {
    b.onclick = () => {
      settings.theme = b.getAttribute('data-theme');
      settings.save();
      applyTheme();
      syncSegmented();
    };
  });

  document.getElementById('clearHistory').onclick = () => {
    if (!confirm(t('confirm.clear'))) return;
    localStorage.removeItem('gzp_chats');
    chat.chats = [];
    chat.currentId = null;
    chat.newChat();
    toast(t('toast.cleared'));
  };

  document.getElementById('testConn').onclick = async () => {
    const status = document.getElementById('connStatus');
    status.textContent = '...';
    status.className = 'conn-status';
    try {
      const res = await fetch(settings.backend.replace(/\/$/, '') + '/api/public/info');
      if (res.ok) {
        status.textContent = t('conn.ok');
        status.className = 'conn-status ok';
      } else throw new Error(res.status);
    } catch (e) {
      status.textContent = t('conn.err') + ' (' + (e.message || 'network') + ')';
      status.className = 'conn-status err';
    }
  };
}

function syncSegmented() {
  document.querySelectorAll('.segmented button[data-lang]').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-lang') === settings.lang);
  });
  document.querySelectorAll('.segmented button[data-theme]').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-theme') === settings.theme);
  });
}

function bindVoice() {
  voice = new VoiceInput(text => {
    const input = document.getElementById('composerInput');
    input.value = text;
    input.dispatchEvent(new Event('input'));
  });
  document.getElementById('voiceBtn').onclick = () => voice.toggle();
}

function boot() {
  MarkdownRenderer.setup();
  applyTheme();
  applyI18n();
  syncSegmented();
  document.getElementById('modelSelect').value = settings.model;
  const label = { lite: 'GZP-Lite', ultra: 'GZP-Ultra', cascade: 'Cascade' }[settings.model];
  document.getElementById('modelBadge').textContent = label;

  bindComposer();
  bindSidebar();
  bindTopbar();
  bindSettings();
  bindVoice();

  if (chat.chats.length === 0) chat.newChat();
  else {
    chat.currentId = chat.chats[0].id;
    chat.renderList();
    chat.renderMessages();
    chat.updateTitle();
  }
  chat.refreshRate();
}

document.addEventListener('DOMContentLoaded', boot);


// ═══════════════════════════════════════════════════════════════════════════
// DEMO MODE — used when backend is unreachable or not configured yet.
// Provides intelligent canned replies so visitors get value even before
// the real GZP backend is live. Bilingual + context-aware.
// ═══════════════════════════════════════════════════════════════════════════
async function gzpDemoReply(userText, history) {
  // Small artificial delay so it feels natural
  await new Promise(function (r) { setTimeout(r, 400 + Math.random() * 600); });

  const t = (userText || '').toLowerCase().trim();
  const isArabic = /[؀-ۿ]/.test(userText || '');

  const intents = [
    {
      match: ['من انت', 'من أنت', 'مين انت', 'who are you', 'what are you', 'اسمك ايه', 'ما اسمك'],
      ar: 'أنا **GZP** — نموذج ذكاء عربي مجاني بناه المهندس عبدالرحمن في مصر.\n\nصُممت لأفهم اللغتين العربية والإنجليزية بعمق، وأشتغل على بنية سيادية بدون تسريب بياناتك. مبنية بـ 108 عميل متخصص + ذاكرة دلالية بـ 73,000 وثيقة + شخصية ثابتة عبر المحادثات.\n\n_ملاحظة: أنت الآن في **وضع العرض التجريبي**. الـ backend الحقيقي بيتفعّل قريباً._',
      en: 'I am **GZP** — a free bilingual Arabic AI built by Engineer Abdalrahman in Egypt.\n\nI understand Arabic and English natively, run on sovereign infrastructure (no data leaks), and use 108 specialist agents + 73k-document semantic memory + persistent personality.\n\n_Note: You are in **Demo Mode**. The real backend is coming online soon._'
    },
    {
      match: ['ما الفرق', 'الفرق بينك', 'compared to', 'vs chatgpt', 'vs claude', 'vs gemini', 'why gzp', 'ليه انت'],
      ar: 'الفرق بيني وبين ChatGPT/Claude/Gemini:\n\n• **عربي أصيل** — مش ترجمة، مبنية على تدريب بيانات عربية أصلية\n• **ذاكرة شفافة** — تشوف الوثائق اللي بتم استرجاعها في كل رد (RAG panel)\n• **مؤشر تماسك الشخصية** — درجة 0-100 يظهر مدى اتساق ردودي\n• **مسار الأدوات** — يظهر أي عميل متخصص شغّلته لخدمتك\n• **سيادية** — الـ backend على جهاز عبدالرحمن مش شركة أجنبية\n• **مجانية** بدون إعلانات، بدون بيع بيانات\n\nأنا أقل قدرة من GPT-4 دلوقتي، بس بأتحسّن كل أسبوع تلقائياً من محادثاتكم.',
      en: 'What makes me different from ChatGPT/Claude/Gemini:\n\n• **Arabic-native** — not translated, trained on original Arabic data\n• **Transparent memory** — see which docs I retrieved (RAG panel)\n• **Coherence badge** — 0-100 score showing personality consistency\n• **Tool-use trace** — see which specialist agent I called\n• **Sovereign** — backend runs on Abdalrahman\'s hardware, not a corporation\n• **Free** — no ads, no data selling\n\nI\'m less capable than GPT-4 right now, but I improve every week automatically from user conversations.'
    },
    {
      match: ['سلام', 'مرحبا', 'اهلا', 'ازيك', 'hi', 'hello', 'hey', 'howdy'],
      ar: 'أهلاً بيك!\n\nأنا GZP — نموذج ذكاء عربي مجاني. تقدر تسألني عن أي حاجة: برمجة، تحليل، ترجمة، بحث علمي، أو مجرد دردشة.\n\nإيه اللي عايز تعرفه؟',
      en: 'Hey there!\n\nI\'m GZP — a free Arabic AI. You can ask me anything: coding, analysis, translation, research, or just chat.\n\nWhat would you like to know?'
    },
    {
      match: ['شكرا', 'شكراً', 'thanks', 'thank you', 'thx'],
      ar: 'العفو! لو محتاج أي حاجة تانية أنا هنا.',
      en: 'You\'re welcome! Anything else I can help with, I\'m here.'
    },
    {
      match: ['كيف تعمل', 'كيف تشتغل', 'how do you work', 'architecture', 'المعمارية'],
      ar: '**معماريتي:**\n\n1. **Frontend** — الصفحة اللي بتشوفها دلوقتي على GitHub Pages (مجاني)\n2. **Cloudflare Tunnel** — يربط الصفحة بجهاز عبدالرحمن بأمان\n3. **Backend** — يشتغل في Docker على جهازه 24/7:\n   - FastAPI server\n   - 108 عميل NEXUS\n   - ChromaDB بـ 73k وثيقة\n   - نماذج محلية: gzp_v1 + Qwen 2.5 + Phi-3\n   - Cascade من 16 مزود مجاني كـ backup\n\n**تدريب ذاتي:** كل أسبوع، محادثاتكم تُفلتر وتُستعمل لتحسيني تلقائياً — أنتم صنّاعي.',
      en: '**Architecture:**\n\n1. **Frontend** — this page on GitHub Pages (free)\n2. **Cloudflare Tunnel** — securely bridges the page to Abdalrahman\'s machine\n3. **Backend** — runs in Docker 24/7:\n   - FastAPI server\n   - 108 NEXUS agents\n   - ChromaDB with 73k documents\n   - Local models: gzp_v1 + Qwen 2.5 + Phi-3\n   - 16-provider free-tier cascade as backup\n\n**Self-training:** Every week, your conversations get filtered and used to improve me automatically — you\'re my makers.'
    },
    {
      match: ['متى', 'إمتى', 'when', 'live'],
      ar: 'الـ backend الحقيقي هيتفعّل قريباً — عبدالرحمن بيجهّز Docker + Cloudflare Tunnel دلوقتي. لحد وقتها، الصفحة دي تعرض التصميم والميزات في وضع تجريبي.\n\nلو عايز تتواصل: abdarahman10555@gmail.com',
      en: 'The real backend is coming online soon — Abdalrahman is setting up Docker + Cloudflare Tunnel now. Until then, this page shows the design and features in demo mode.\n\nContact: abdarahman10555@gmail.com'
    },
    {
      match: ['github', 'الكود', 'مصدر', 'source code'],
      ar: 'الكود هنا: https://github.com/61465/GZP-LLM\n\nترخيص MIT — مفتوح المصدر للـ frontend. الـ backend ملكية عبدالرحمن (سيادية).',
      en: 'Code here: https://github.com/61465/GZP-LLM\n\nMIT license — frontend is open source. Backend is Abdalrahman\'s (sovereign).'
    }
  ];

  for (var i = 0; i < intents.length; i++) {
    var intent = intents[i];
    var hit = intent.match.some(function (m) { return t.indexOf(m.toLowerCase()) !== -1; });
    if (hit) return isArabic ? intent.ar : intent.en;
  }

  // Default fallback
  var preview = (userText || '').slice(0, 100);
  if (isArabic) {
    return '🕶️ **وضع تجريبي**\n\nأنا حالياً في وضع العرض — الـ backend الحقيقي لسه بيتم إعداده على جهاز عبدالرحمن.\n\nرسالتك: _"' + preview + (userText.length > 100 ? '…' : '') + '"_\n\nلما الـ backend يتفعّل هترد عليك بذكاء كامل مع:\n• استرجاع من ذاكرة 73k وثيقة\n• استدعاء العميل المتخصص المناسب من 108\n• تدقيق تماسك الشخصية\n\nجرّب اسأل: "من أنت؟" أو "الفرق بينك و ChatGPT؟" أو "كيف تعمل؟"';
  }
  return '🕶️ **Demo Mode**\n\nI\'m currently in preview — the real backend is still being set up on Abdalrahman\'s server.\n\nYour message: _"' + preview + (userText.length > 100 ? '…' : '') + '"_\n\nWhen the backend goes live, I\'ll reply with full intelligence:\n• Retrieval from 73k-doc memory\n• Routing to the right specialist agent from 108\n• Personality coherence check\n\nTry asking: "Who are you?" or "Why GZP vs ChatGPT?" or "How do you work?"';
}

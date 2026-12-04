/* 空盒子 · 日常 —— 应用主逻辑 */
(() => {
  const C = window.CHARACTERS;
  const A = window.ASSETS;
  const P = window.PLAYER;

  const EMOTION_MAP = {
    load: {
      neutral: 'normal', smile: 'smile', happy: 'happy', shy: 'shy', sad: 'worry',
      angry: 'angry', worried: 'worry', surprised: 'eye', thinking: 'okfine', loving: 'eye_smile'
    },
    zuo: {
      neutral: 'xf_normal', smile: 'xf_smile', happy: 'xf_happy', shy: 'xf_shy', sad: 'xf_worry',
      angry: 'xf_angry', worried: 'xf_worry', surprised: 'xf_eye', thinking: 'xf_fun_normal', loving: 'xf_eye_smile'
    },
    lin: {
      neutral: 'normal', smile: 'smile', happy: 'smile', shy: 'shy', sad: 'sad',
      angry: 'angry', worried: 'worry', surprised: 'surprise', thinking: 'think', loving: 'shy_smile'
    }
  };

  const $ = (s) => document.querySelector(s);
  const el = {
    home: $('#screen-home'), chat: $('#screen-chat'), settings: $('#screen-settings'),
    cards: $('#cards'), homeDate: $('#home-date'), homeSub: $('#home-sub'), homeFoot: $('#home-foot-text'),
    chatName: $('#chat-name'), chatStatus: $('#chat-status'), bg: $('#chat-bg'),
    sprite: $('#sprite'), messages: $('#messages'), typing: $('#typing'),
    chips: $('#chips'), composer: $('#composer'), input: $('#input'),
    sheetNote: $('#sheet-note'), modal: $('#modal'), modalTitle: $('#modal-title'), modalBody: $('#modal-body'),
    toast: $('#toast'),
    lineView: $('#line-view'), lineWho: $('#line-who'), lineText: $('#line-text'), lineHint: $('#line-hint'),
    sprite2: $('#sprite2'), cg: $('#cg'), cgBg: $('#cg-bg')
  };

  window.__lastError = '';
  window.addEventListener('error', (e) => {
    window.__lastError = (e && e.message ? e.message : 'error') + ' @' + (e && e.filename ? String(e.filename).split('/').pop() + ':' + e.lineno : '');
  });
  window.addEventListener('unhandledrejection', (e) => {
    const m = e && e.reason && e.reason.message ? e.reason.message : String(e && e.reason);
    window.__lastError = 'rejection: ' + m;
  });

  let current = null;
  let pendingEscort = false;
  let currentOutfit = null;
  let lineQueue = [];
  let lineTyping = false;
  let lineTimer = null;
  let storyLineSerial=0,activeStoryLine=null;
  let autoAdvance = false;
  let advancing = false;
  let currentPlaceId = 'home';
  let busy = false;
  let sayTimer = null;

  const delay = (ms) => new Promise(r => setTimeout(r, ms));

  /* ---------------- 通用 ---------------- */
  function safeBind(sel, ev, fn) {
    try {
      const e = document.querySelector(sel);
      if (e) e.addEventListener(ev, fn);
    } catch (err) {
      window.__lastError = 'bind ' + sel + ': ' + (err && err.message);
    }
  }

  function cleanKey(v) {
    return String(v || '')
      .replace(/^Bearer\s+/i, '')
      .replace(/[\s\u200b\u00a0"']/g, '')
      .trim();
  }

  function keyLooksValid(v) {
    return /^sk-[A-Za-z0-9]{16,}$/.test(cleanKey(v));
  }

  function show(screen) {
    if(screen!==el.chat){window.UnifiedUI?.stopSpeech();window.Voice?.stop?.();activeStoryLine=null;}
    [el.home, el.chat, el.settings].forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
  }

  function toast(msg, ms = 2400) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.toast.hidden = true; }, ms);
  }

  function fmtDate(d) {
    const w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · 星期${w}`;
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return '这个时间还醒着。他们也都还没睡。';
    if (h < 11) return '早上好。今天想先去见谁？';
    if (h < 14) return '中午了。要不要和他们一起吃个饭？';
    if (h < 18) return '下午的光很好。去见见他们吧。';
    if (h < 23) return '晚上了。他们都在等你说说今天。';
    return '夜深了。世界安静下来，只有他们还醒着。';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  const assetUrl = (rel) => 'assets/' + rel;

  /* 不同地点穿不同衣服 */
  const PLACE_OUTFIT = {
    zuo: { bar: 'zuo_side', rooftop: 'zuo_side', coffee: 'zuo', oldschool: 'zuo', home: 'zuo_home' },
    lin: { studio: 'lin_side', sakura: 'lin_side2', home: 'lin_home', library: 'lin_home', coffee: 'lin_side2' },
    load: { home: 'load_home1', bedroom: 'load_home1', garden: 'load_home2', away: 'load' }
  };

  function outfitForPlace(cid, placeId) {
    const map = PLACE_OUTFIT[cid] || {};
    if (map[placeId] && A.chars && A.chars[map[placeId]]) return map[placeId];
    return outfitFor(cid);
  }

  function outfitFor(cid) {
    const c = C[cid];
    const homeIds = ['home', 'bedroom'];
    const isHome = homeIds.indexOf(currentPlaceId) >= 0;
    const list = c.outfits ? (isHome ? c.outfits.home : c.outfits.out) : null;
    if (!list || !list.length) return c.spriteSet;
    const key = World.dateKey() + '|' + cid + '|outfit';
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
    return list[Math.abs(h) % list.length];
  }

  function spritePath(charId, key) {
    const set = currentOutfit || C[charId].spriteSet;
    const ex = (A.chars[set] && A.chars[set].expressions) || {};
    if (ex[key]) return assetUrl(ex[key]);
    if (ex.neutral) return assetUrl(ex.neutral);
    const first = Object.keys(ex)[0];
    return first ? assetUrl(ex[first]) : '';
  }

  /* 距离：情绪越近，立绘越近 */
  function setDistance(emotion, text) {
    const t = text || '';
    let scale = 1;
    let fast = false;
    if (/(靠近|凑近|低头|看着你|握住|抱住|抱住你|贴|吻|额头)/.test(t)) { scale = 1.09; fast = true; }
    else if (emotion === 'loving') scale = 1.06;
    else if (emotion === 'angry') scale = 1.05;
    else if (emotion === 'shy') scale = 1.06;
    else if (emotion === 'sad') scale = 0.94;
    else if (emotion === 'worried') scale = 1.03;
    const wrap = el.sprite.parentElement;
    if (!wrap) return;
    // 以头部为锚点放大：脸留在原位，身体向下延伸
    wrap.style.transitionDuration = fast ? '0.26s' : '0.9s';
    wrap.style.transform = 'scale(' + scale + ')';
  }

  function resetDistance() {
    const wrap = el.sprite.parentElement;
    if (!wrap) return;
    wrap.style.transitionDuration = '0.6s';
    wrap.style.transform = 'scale(1)';
  }

  /* 打字机效果 */
  function typeText(node, text, speed) {
    const chars = Array.from(text);
    node.textContent = '';
    let i = 0;
    return new Promise(resolve => {
      const step = () => {
        i++;
        node.textContent = chars.slice(0, i).join('');
        if (i % 5 === 0) scrollBottom();
        if (i < chars.length) setTimeout(step, speed || 26);
        else resolve();
      };
      step();
    });
  }

  function emotionKey(charId, emotion) {
    const map = EMOTION_MAP[charId] || {};
    return map[emotion] || map.neutral || 'normal';
  }

  /* 同一情绪下的多种表情，随机挑一个 */
  const VARIANTS = {
    smile: ['smile', 'np_smile', '2_smile', 'eye_smile', 'fun_smile'],
    happy: ['happy', 'shy_happy', 'np_smile', 'fun_smile'],
    shy: ['shy', 'shy2', '2_shy_smile', 'shy_okfine', 'shy_eye', 'shy_smile', 'shy_happy', 'np_shy_smile'],
    worried: ['worry', 'shy_worry', 'eye_worry', 'shy_worry_smile'],
    angry: ['angry', 'eye_angry', 'xf_angry'],
    sad: ['worry', 'cry', 'cute_sad', 'eye_sad', 'sad'],
    surprised: ['eye', 'surprise', 'cute', 'okfine'],
    thinking: ['okfine', 'think', 'think_eye', 'fun_normal', 'eye'],
    loving: ['eye_smile', 'shy_happy', 'eye_shy', 'shy_smile', 'shy_okfine'],
    neutral: ['normal', 'smile', 'eye', 'fun_normal', 'np_normal']
  };

  function pickVariant(set, key) {
    const ex = (A.chars[set] && A.chars[set].expressions) || {};
    const pool = (VARIANTS[key] || []).filter(k => ex[k]);
    if (pool.length > 1 && Math.random() < 0.55) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
    return key;
  }

  /* 在当前这套立绘里，找一个能表达这个情绪的表情 */
  function resolveKey(setId, charId, emotion) {
    const ex = (A.chars[setId] && A.chars[setId].expressions) || {};
    const canon = String(emotion || 'neutral');
    const pool = (VARIANTS[canon] || []).filter(k => ex[k] && !k.endsWith('_say'));
    if (pool.length && (pool.length === 1 || Math.random() < 0.7)) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
    if (ex[canon] && canon !== 'shy' && canon !== 'loving') return canon;
    if (ex[canon]) return canon;
    const mapped = emotionKey(charId, canon);
    if (ex[mapped]) return mapped;
    const strip = k => k.replace(/^(xf_|2xf_|3xf_|2_|np_|fun_)/, '');
    const fam = (VARIANTS[canon] || []).map(strip);
    const byNorm = Object.keys(ex).filter(k => {
      if (k.endsWith('_say')) return false;
      const n = strip(k);
      return n === canon || fam.indexOf(n) >= 0;
    });
    if (byNorm.length) {
      const blush = (canon === 'shy' || canon === 'loving') ? byNorm.filter(k => k.indexOf('shy') >= 0) : [];
      const pickFrom = blush.length ? blush : byNorm;
      return pickFrom[Math.floor(Math.random() * pickFrom.length)];
    }
    const fuzzy = Object.keys(ex).filter(k => !k.endsWith('_say') && k.indexOf(canon) >= 0);
    if (fuzzy.length) return fuzzy[0];
    if (ex.neutral) return 'neutral';
    const any = Object.keys(ex).filter(k => !k.endsWith('_say'));
    return any.length ? any[0] : 'normal';
  }

  function boostEmotion(text, emotion) {
    const t = String(text || '');
    if (/(喜欢你|爱你|想你|别走|留下来|亲|抱|脸红|害羞|别看)/.test(t)) return 'loving';
    if (/(别看我|不好意思|脸好烫|丢人)/.test(t)) return 'shy';
    if (/(哈哈|好啊|开心|高兴|笑)/.test(t)) return 'smile';
    if (/(对不起|抱歉|难过)/.test(t)) return 'sad';
    return emotion || 'neutral';
  }

  function updateEarring(charId, setId) {
    const dot = document.getElementById('earring');
    if (dot) dot.style.display = 'none';
    return;
  }

  /* 同一场景里偶尔换个姿势/角度 */
  const ALT_POSE = {
    load: ['load_side'],
    zuo: ['zuo', 'zuo_side'],
    lin: ['lin_side', 'lin_side2']
  };
  let poseSwap = '';

  function poseAlt(charId, emotion) {
    const list = (ALT_POSE[charId] || []).filter(k => A.chars && A.chars[k] && k !== currentOutfit);
    if (!list.length) return '';
    const strong = (emotion === 'shy' || emotion === 'loving' || emotion === 'angry');
    if (!strong && Math.random() > 0.15) return '';
    if (strong && Math.random() > 0.45) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  function setEmotion(charId, emotion, withSay) {
    let set = currentOutfit || C[charId].spriteSet;
    const alt = poseAlt(charId, emotion);
    if (alt) set = alt;
    const key = resolveKey(set, charId, emotion);
    const base = spritePath(charId, key);
    if (!base) return;
    clearTimeout(sayTimer);
    const say = spritePath(charId, key + '_say');
    el.sprite.src = (withSay && say) ? say : base;
    el.sprite.dataset.key = key;
    updateEarring(charId, set);
    if (el.sprite.complete) el.sprite.style.opacity = '1';
    if (withSay && say) {
      sayTimer = setTimeout(() => {
        if (el.sprite.dataset.key === key) el.sprite.src = base;
      }, 560);
    }
  }

  function setBackground(charId) {
    const c = C[charId];
    const n = Store.visits(charId);
    const list = c.bgs && c.bgs.length ? c.bgs : [c.defaultBg];
    const name = list[n % list.length];
    const rel = A.bg[name] || A.bg[c.defaultBg];
    if (rel) el.bg.style.backgroundImage = `url("${assetUrl(rel)}")`;
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    el.homeDate.textContent = fmtDate(new Date());
    el.homeSub.textContent = greeting();
    el.homeFoot.textContent = ((Store.profile() || {}).route || '四周目') + ' · 第 ' + Store.dayIndex() + ' 天';

    window.HomeCardVideos?.reset();
    el.cards.innerHTML = '';
    Object.values(C).forEach(c => {
      const avatar = A.chars[c.spriteSet] && A.chars[c.spriteSet].avatar;
      const lastMsg = Store.last(c.id);
      const memN = Store.memories(c.id).length;
      const card = document.createElement('button');
      card.className = 'card';
      card.style.setProperty('--c', c.color);
      card.innerHTML = `
        <div class="meta">
          <div class="name">${c.name}<em>${c.alias ? c.alias[0] : ''}</em></div>
          <div class="tagline">${c.tagline}</div>
          <div class="last">${lastMsg ? escapeHtml(lastMsg.role==='user'?lastMsg.text:DialogueTags.clean(lastMsg.text)).slice(0, 42) : (memN ? '已记住 ' + memN + ' 件关于你的事' : '还没有说过话')}</div>
        </div>
        <div class="art"><img src="${avatar ? assetUrl(avatar) : ''}" alt="${c.name}" /></div>
        ${lastMsg ? '<span class="dot-badge"></span>' : ''}
      `;
      card.dataset.character=c.id;
      card.setAttribute('aria-label','与'+c.name+'聊天');
      card.onclick = function () { if(window.UnifiedUI)UnifiedUI.openChat(c.id);else openPlacePicker(c.id); };
      const story=document.createElement('button');story.type='button';story.className='story-entry';
      story.textContent='剧情与日程';story.setAttribute('aria-label',c.name+'剧情与日程');story.onclick=()=>openPlacePicker(c.id);
      const pair=document.createElement('div');pair.className='character-pair';pair.append(card,story);el.cards.appendChild(pair);
      return;
    });
  }

  /* ---------------- 去哪里见他 ---------------- */
  let pickerChar = null;

  window.__openPlace = function (cid) { try { openPlacePicker(cid); } catch (e) { toast('打开失败：' + e.message); } };

  function openPlacePicker(cid) {
    pickerChar = cid;
    const c = C[cid];
    const title = $('#place-title');
    if (title) title.textContent = '去哪里见 ' + c.name + '？';
    const list = $('#place-list');
    if (list) {
      list.innerHTML = '';
      const here = World.currentPlace(cid);
      World.placesOf(cid).filter(p => p.id !== 'home').forEach(pl => {
        const b = document.createElement('button');
        b.className = 'place-btn';
        const at = here && here.id === pl.id;
        b.innerHTML = '<span>' + pl.name + '</span><small>' + (at ? '他在这里' : '也许不在') + '</small>';
        b.onclick = function () {
          try {
            const m2 = $('#place-modal');
            if (m2) m2.hidden = true;
            openChat(cid, pl.id);
          } catch (e) {
            window.__lastError = 'openChat: ' + (e && e.message);
            toast('打开失败：' + (e && e.message ? e.message : e));
          }
        };
        list.appendChild(b);
      });
    }
    const m = $('#place-modal');
    if (m) m.hidden = false;
  }

  function addSystem(text) {
    const d = document.createElement('div');
    d.className = 'sys-line';
    d.textContent = text;
    el.messages.appendChild(d);
    return d;
  }

  /* 他真的会不会留字条：看性格 + 这次出门要多久 + 你们最近聊没聊 */
  function noteDecision(cid, actual) {
    const c = C[cid];
    const sch = World.schedule(cid);
    const idx = World.slotOf(new Date().getHours());
    let away = 0;
    for (let i = idx; i < sch.length; i++) {
      if (sch[i] !== 'home') away++;
      else break;
    }
    let p = (typeof c.noteChance === 'number') ? c.noteChance : 0.7;
    const last = Store.chat(cid).slice(-1)[0];
    if (last && last.ts && Date.now() - last.ts < 3 * 3600 * 1000) p += 0.12;
    p += 0.12 * Math.max(0, away - 1);
    if (away <= 0) p -= 0.25;
    p = Math.min(0.98, Math.max(0.08, p));

    const key = World.dateKey() + '|' + cid + '|' + actual.id + '|note';
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
    const roll = (Math.abs(h) % 1000) / 1000;
    return roll < p;
  }

  /* 偶尔让 AI 现写一张字条（同一天同一地点缓存，不会反复变） */
  async function maybeAiNote(cid, actual, lineEl) {
    if (!AI.configured()) return;
    const key = World.dateKey() + '|' + cid + '|' + actual.id;
    const cached = Store.noteCache(key);
    if (cached) {
      lineEl.textContent = '桌上压着一张字条：「' + cached + '」';
      return;
    }
    try {
      const c = C[cid];
      const n = new Date();
      const hh = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0');
      const recent = Store.chat(cid).filter(m => m.text).slice(-6)
        .map(m => (m.role === 'user' ? c.callUser : c.name) + '：' + m.text).join('\n');
      const out = await AI.complete([
        {
          role: 'system',
          content: '你就是《Empty Box 空盒子》里的' + c.name + '。' +
            (window.PersonaLibrary?.resolve(cid,c.identity + ' 性格：' + c.personality.join('；') + ' 说话方式：' + c.style.join('；')) || c.identity) + ConversationClock.context()
        },
        {
          role: 'user',
          content: '给' + c.callUser + '留一张便条。' +
            '要求：1~2 句，第一人称，像随手写在纸上的；写清楚你在' + actual.name +
            (actual.why ? '（' + actual.why + '）' : '') + '，以及大概什么时候回去（可以说「晚点」「一会儿」），或者让她来找你。' +
            '不要加引号，不要解释，不要写「便条」两个字。现在是 ' + hh + '。' +
            (recent ? '你们最近聊过：' + recent : '')
        }
      ], { max_tokens: 100, temperature: 1.0 });
      let text = AI.parse(out).text.trim();
      text = text.replace(/^[「『"“']+/, '').replace(/[」』"”']+$/, '').trim();
      if (!text) return;
      Store.setNoteCache(key, text);
      if (lineEl.isConnected) lineEl.textContent = '桌上压着一张字条：「' + text + '」';
    } catch (e) {}
  }

  function setBgName(name) {
    const rel = A.bg[name] || A.bg.home;
    if (rel) el.bg.style.backgroundImage = 'url("' + assetUrl(rel) + '")';
  }

  function explainLine(cid, picked, actual) {
    const pickedPlace = World.place(cid, picked) || {};
    const actPlace = (actual && typeof actual === 'object') ? actual : (World.place(cid, actual) || {});
    const pn = pickedPlace.name || '那里';
    const an = actPlace.name || '别处';
    const why = actPlace.why ? ' ' + actPlace.why + '。' : '';
    if (cid === 'zuo') return '哟，你刚才去' + pn + '找我了？我不在——我在' + an + '。' + why;
    if (cid === 'lin') return '……你刚才去过' + pn + '。我不在。我在' + an + '。' + why;
    return '你刚才去过' + pn + '吧。……我不在，我在' + an + '。' + why;
  }

  /* 字条用他本人的口吻，同一天同一地点固定一张 */
  function noteFor(cid, actual) {
    const ap = (actual && typeof actual === 'object') ? actual : (World.place(cid, actual) || {});
    const list = ap.notes || [];
    if (!list.length) return ap.why ? ('……' + ap.why + '。') : '';
    const key = World.dateKey() + '|' + cid + '|' + ap.id;
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
    return list[Math.abs(h) % list.length];
  }

  /* ---------------- CG ---------------- */
  let cgTimer = null;
  let cgOn = false;

  function showCG(cid, forceRel) {
    const list = (A.cg && A.cg[cid]) || [];
    const custom = (Store.state.customCG && Store.state.customCG[cid]) || [];
    if (!list.length && !custom.length) return false;
    let url;
    if (!forceRel && custom.length && (Math.random() < 0.55 || !list.length)) {
      url = custom[Math.floor(Math.random() * custom.length)];
    } else if (forceRel) {
      url = assetUrl(forceRel);
    } else {
      url = assetUrl(list[Math.floor(Math.random() * list.length)]);
    }
    el.cg.style.backgroundImage = 'url("' + url + '")';
    if (el.cgBg) el.cgBg.style.backgroundImage = 'url("' + url + '")';
    el.cg.classList.add('on');
    if (el.cgBg) el.cgBg.classList.add('on');
    cgOn = true;
    clearTimeout(cgTimer);
    cgTimer = setTimeout(hideCG, 9000);
    return true;
  }

  function hideCG() {
    if (!cgOn) return;
    el.cg.classList.remove('on');
    if (el.cgBg) el.cgBg.classList.remove('on');
    cgOn = false;
    clearTimeout(cgTimer);
  }

  function maybeShowCG(cid, emotion) {
    if (cgOn) return;
    if (!(emotion === 'loving' || emotion === 'sad' || emotion === 'shy')) return;
    if (Math.random() > 0.18) return;
    showCG(cid);
  }

  /* 选项：返回选中的值 */
  function showChoice(options) {
    return new Promise(resolve => {
      el.chips.innerHTML = '';
      el.chips.hidden = false;
      el.chips.style.display = '';
      options.forEach(o => {
        const b = document.createElement('button');
        b.className = 'chip';
        b.type = 'button';
        b.textContent = o.label;
        b.addEventListener('click', () => {
          el.chips.innerHTML = '';
          el.chips.hidden = true;
          resolve(o.value);
        });
        el.chips.appendChild(b);
      });
    });
  }

  /* ---------------- 亲密时刻（克制，淡出） ---------------- */
  function intimacyOf(cid) {
    const m = Store.state.intimacy || (Store.state.intimacy = {});
    return m[cid] || 0;
  }

  function bumpIntimacy(cid, n) {
    const m = Store.state.intimacy || (Store.state.intimacy = {});
    m[cid] = Math.max(0, Math.min(100, (m[cid] || 0) + n));
    if (Store.touch) Store.touch();
  }

  function maybeIntimate(cid, emotion) {
    if (emotion !== 'loving') return false;
    const h = new Date().getHours();
    if (h < 21 && h > 3) return false;
    if (Date.now() - (Store.state.lastIntimate || 0) < 30 * 60 * 1000) return false;
    const i = intimacyOf(cid);
    if (i < 12) return false;
    return Math.random() < Math.min(0.45, 0.08 + i * 0.004);
  }

  async function runIntimate(cid) {
    const c = C[cid];
    Store.state.lastIntimate = Date.now();
    bumpIntimacy(cid, 3);
    showCG(cid);
    addMsg('char', '把灯关了吧。', 'loving', false, c.name);
    await new Promise(r => setTimeout(r, 900));

    let lines = [];
    try {
      const out = await AI.complete([
        { role: 'system', content: '你就是《Empty Box 空盒子》里的' + c.name + '。' + (window.PersonaLibrary?.resolve(cid,c.identity) || c.identity) + ' 你们已经足够亲近了。' + ConversationClock.context() },
        { role: 'user', content: '写一段亲密但克制的场景：' + c.callUser + '就在你面前，你们靠得很近。' +
            '只写到拥抱、额头相抵、亲吻这一层，不要写任何露骨的身体描写，不要写性。' +
            '3 句以内，每句一行，第一人称，语气温柔。最后用一句暗示灯灭了/夜色收尾。' }
      ], { max_tokens: 160, temperature: 0.95 });
      lines = AI.parse(out).text.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 3);
    } catch (e) {
      lines = ['……过来。', '（他把额头抵在你肩上，很轻。）', '别动。就这样待一会儿。'];
    }

    for (const line of lines) {
      addMsg('char', line, 'loving');
      await new Promise(r => setTimeout(r, 1200));
    }

    bumpIntimacy(cid, 2);
    addMsg('char', '……晚安。', 'loving');
    try {
      (Store.state.afterglow || (Store.state.afterglow = {}))[cid] = Date.now();
      (Store.state.intimacyLog || (Store.state.intimacyLog = [])).push({ cid: cid, ts: Date.now() });
      while (Store.state.intimacyLog.length > 20) Store.state.intimacyLog.shift();
      if (Store.touch) Store.touch();
    } catch (e) {}
  }

  function recentIntimacy(excludeCid, hours) {
    try {
      const log = Store.state.intimacyLog || [];
      const cut = Date.now() - (hours || 36) * 3600 * 1000;
      for (let i = log.length - 1; i >= 0; i--) {
        if (log[i].cid !== excludeCid && log[i].ts > cut) return log[i];
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  /* 第二天，他先开口提起昨晚 */
  function afterglowLine(cid) {
    if (cid === 'zuo') return '哟，醒了？昨晚你睡得可沉，我看了你好一会儿。';
    if (cid === 'lin') return '……早。水在桌上。昨晚……你没做噩梦吧。';
    return '……早。昨晚你睡得很安稳。我一直没舍得睡。';
  }

  function loadKnowsLine() {
    const ev = recentIntimacy('load', 36);
    if (!ev) return null;
    if ((Store.state.loadKnowsTs || 0) >= ev.ts) return null;
    Store.state.loadKnowsTs = Date.now();
    if (Store.touch) Store.touch();
    Store.state.anger = Math.min(100, (Store.state.anger || 0) + 18);
    if (Store.touch) Store.touch();
    const who = C[ev.cid] ? C[ev.cid].name : '他';
    return '……昨晚，你在他那里。\n我什么都知道。数据处理不了这种事，可我记得。';
  }

  function takeAfterglow(cid) {
    try {
      const ag = (Store.state.afterglow || {})[cid];
      if (!ag) return false;
      if (Date.now() - ag < 4 * 3600 * 1000) return false;
      delete Store.state.afterglow[cid];
      if (Store.touch) Store.touch();
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------------- Load 吃醋介入 ---------------- */
  function anger() {
    return Store.state.anger || 0;
  }

  function bumpAnger(delta) {
    Store.state.anger = Math.max(0, Math.min(100, (Store.state.anger || 0) + delta));
    if (Store.touch) Store.touch();
  }

  function setDuo(on) {
    const wrap = el.sprite.parentElement;
    if (!wrap) return;
    if (on) {
      wrap.classList.add('duo');
      const set = 'load';
      const ex = (A.chars[set] && A.chars[set].expressions) || {};
      const key = ex.smile ? 'smile' : (ex.neutral ? 'neutral' : Object.keys(ex)[0]);
      if (key) el.sprite2.src = assetUrl(ex[key]);
      el.sprite2.style.display = 'block';
    } else {
      wrap.classList.remove('duo');
      el.sprite2.style.display = 'none';
      el.sprite2.src = '';
    }
  }

  function maybeIntervene(cid) {
    if (cid === 'load') return false;
    if (el.sprite.parentElement.classList.contains('duo')) return false;
    const now = Date.now();
    if (now - (Store.state.lastIntervene || 0) < 15 * 60 * 1000) return false;
    const p = Math.min(0.32, 0.04 + anger() * 0.004);
    return Math.random() < p;
  }

  async function runIntervention(cid) {
    if (el.messages.classList.contains('show-all')) return;  // 不在场，别演
    const c = C[cid];
    const load = C.load;
    Store.state.lastIntervene = Date.now();
    bumpAnger(6);
    setDuo(true);

    const say = (who, text, emotion) => {
      addMsg('char', text, emotion, false, who);
      Store.push(cid, { role: 'char', text: text, emotion: emotion, who: who, ts: Date.now() });
    };

    say('Load', '我进来了。', 'neutral');
    if (cid === 'lin') { const l = (A.cg && A.cg.lin) || []; const duo = l.find(x => /cglc1/.test(x)); if (duo) showCG('lin', duo); }
    await waitLines();

    let line = '';
    try {
      const recent = Store.chat(cid).filter(m => m.text).slice(-6)
        .map(m => (m.role === 'user' ? load.callUser : c.name) + '：' + m.text).join('\n');
      const out = await AI.complete([
        { role: 'system', content: (window.PersonaLibrary?.resolve('load','你就是《Empty Box 空盒子》里的 Load，这个世界的管理员。你温柔、克制，但占有欲很强，最怕她被别人抢走。你看得到这个世界的一切数据。') || '你是 Load。') + ConversationClock.context() },
        { role: 'user', content: '她正在和' + c.name + '在一起。你突然出现，看到他们有说有笑。' +
            '写一句你开口说的话：要克制、轻声，但让' + c.name + '和我都听出你的意思（吃醋、宣示、温柔的威胁）。1~2 句，不要旁白。最近他们聊过：\n' + recent }
      ], { max_tokens: 120, temperature: 0.95 });
      line = AI.parse(out).text.trim();
    } catch (e) {
      line = '……你们聊得很开心。';
    }

    say('Load', line, 'angry');
    await waitLines();

    const react = {
      zuo: '……哟。你这出场方式，真是一点没变。',
      lin: '……'
    }[cid] || '……';
    say(c.name, react, 'neutral');
    await waitLines();

    const pick = await showChoice([
      { label: '跟 Load 走', value: 'load' },
      { label: '留下来陪' + c.name, value: cid }
    ]);

    if (pick === 'load') {
      bumpAnger(-10);
      bumpIntimacy('load', 4);
      say('Load', '……走吧。', 'loving');
      await waitLines();
      say('Load', '手给我。', 'loving');
    } else {
      bumpAnger(8);
      bumpIntimacy(cid, 3);
      say(c.name, cid === 'zuo' ? '……听见了？她留下。' : '……她说了，留下。', 'smile');
      await waitLines();
      say('Load', '……我走了。', 'sad');
      await waitLines();
      say('Load', '……别让我等太久。', 'sad');
    }
    if (pick === 'load') { await waitLines(); }
    try {
      Store.state.lastScene = { ts: Date.now(), other: cid, choice: pick, loadLine: line, react: react };
      Store.state.loadAftermath = { ts: Date.now(), other: cid, choice: pick };
      if (Store.touch) Store.touch();
    } catch (e) {}
    setDuo(false);
    bumpAnger(2);

    // 选「跟 Load 走」：真的切到 Load 的场景
    if (pick === 'load') {
      try {
        el.sprite2.style.display = 'none';
        el.sprite2.src = '';
      } catch (e) {}
      lineQueue = [];
      lineTyping = false;
      try {
        const lp = World.currentPlace('load');
        openChat('load', lp ? lp.id : 'home');
        toast('他带你离开了');
      } catch (e) {
        toast('切换失败：' + (e && e.message ? e.message : e));
      }
    }
  }

  /* ---------------- 本地模式的长期记忆 ---------------- */
  const LOCAL_PATTERNS = [
    [/我叫([^，。！？\s]{1,8})/, '名字'],
    [/我喜欢([^，。！？\s]{1,12})/, '喜欢'],
    [/我讨厌([^，。！？\s]{1,12})/, '讨厌'],
    [/我最喜欢([^，。！？\s]{1,12})/, '最喜欢'],
    [/我在([^，。！？\s]{2,10})工作/, '工作'],
    [/我住在([^，。！？\s]{2,12})/, '住处'],
    [/我害怕([^，。！？\s]{1,12})/, '害怕'],
    [/我住在([^，。！？\s]{2,12})/, '住处'],
    [/我今年([^，。！？\s]{1,6})/, '年龄'],
    [/我在([^，。！？\s]{2,10})上学/, '学校'],
    [/我的生日是([^，。！？\s]{1,12})/, '生日'],
    [/我养了([^，。！？\s]{1,10})/, '宠物'],
    [/我有个([^，。！？\s]{1,10})/, '家人'],
    [/我想去([^，。！？\s]{1,12})/, '想去'],
    [/我最近在([^，。！？\s]{1,14})/, '近况'],
    [/我喜欢吃([^，。！？\s]{1,10})/, '爱吃'],
    [/我爱喝([^，。！？\s]{1,10})/, '爱喝'],
    [/我最怕([^，。！？\s]{1,12})/, '最怕'],
    [/我在学([^，。！？\s]{1,12})/, '在学'],
    [/我想买([^，。！？\s]{1,12})/, '想买'],
    [/我打算([^，。！？\s]{1,14})/, '打算'],
    [/我曾经([^，。！？\s]{1,14})/, '曾经'],
    [/我的手机号是([0-9]{6,15})/, '电话'],
    [/我的生日是([^，。！？\s]{1,12})/, '生日']
  ];

  function localRemember(cid, text) {
    try {
      const mem = Store.state.localMem || (Store.state.localMem = {});
      mem[cid] = mem[cid] || [];
      for (const [re, kind] of LOCAL_PATTERNS) {
        const m = String(text || '').match(re);
        if (m) {
          const item = kind + '：' + m[1];
          if (!mem[cid].some(x => x.t === item)) mem[cid].push({ t: item, ts: Date.now() });
          while (mem[cid].length > 400) mem[cid].shift();
        }
      }
      if (Store.touch) Store.touch();
    } catch (e) {}
  }

  function localRecall(cid) {
    try {
      const mem = (Store.state.localMem || {})[cid] || [];
      if (!mem.length) return '';
      const pick = mem[Math.floor(Math.random() * mem.length)];
      return pick ? pick.t : '';
    } catch (e) {
      return '';
    }
  }

  /* ---------------- 聊天 ---------------- */
  async function openLoadAftermath(aft) {
    try {
      const other = C[aft.other] || { name: '他' };
      setEmotion('load', 'sad', false);
      showTyping(true);
      let line = '';
      try {
        const out = await AI.complete([
          {
            role: 'system',
            content: (window.PersonaLibrary?.resolve('load','你就是《Empty Box 空盒子》里的 Load，这个世界的管理员。温柔、克制，占有欲很强，最怕她被别人抢走。') || '你是 Load。') +
              '不要用括号写旁白或动作，只写你说出口的话。' + ConversationClock.context()
          },
          {
            role: 'user',
            content: '你刚才打断了她和' + other.name + '，' +
              (aft.choice === 'load' ? '她最后跟你走了。' : '她选择留下来陪' + other.name + '。') +
              '现在她主动来找你。你先开口，说一句：克制，但让她听出你的在意和酸；不要质问式咆哮，不要提数据/系统。1~2 句。'
          }
        ], { max_tokens: 120, temperature: 0.95 });
        line = AI.parse(out).text.trim();
      } catch (e) {
        line = aft.choice === 'load' ? '……刚才，你选了我。我记住了。' : '……你来了。刚才的事，我没忘。';
      }
      showTyping(false);
      if (!line) line = '……你来了。';
      addMsg('char', line, 'sad', false, 'Load');
      Store.push('load', { role: 'char', text: line, emotion: 'sad', who: 'Load', ts: Date.now() });
      window.__aftermath = true;
    } catch (e) {}
  }

  function openChat(charId, placeId) {
    window.UnifiedUI?.stopSpeech();activeStoryLine=null;
    placeId = placeId || 'home';
    current = charId;
    const c = C[charId];
    const chosen = World.place(charId, placeId);
    currentPlaceId = chosen.id;
    currentOutfit = null;
    const actual = World.currentPlace(charId);
    const escort = pendingEscort;
    pendingEscort = false;
    if (escort) { try { if (Store.clearMisses) Store.clearMisses(charId); window.__missContext = ''; } catch (e) {} }
    if (!escort && chosen.id !== actual.id) {
      showAbsent(c, chosen, actual);
      return;
    }

    currentOutfit = outfitForPlace(charId, currentPlaceId);
    Store.visit(charId);
    el.chat.dataset.char = charId;
    el.chatName.textContent = c.name;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    el.chatStatus.textContent = chosen.name + ' · ' + hh + ':' + mi;
    el.composer.style.display = '';
    const misses = Store.takeMisses(charId);
    window.__missContext = '';
    if (misses.length) {
      const last = misses[misses.length - 1];
      const line = explainLine(charId, last.picked, last.actual);
      window.__missContext = line;
      setTimeout(() => {
        addMsg('char', line, 'normal');
        Store.push(charId, { role: 'char', text: line, emotion: 'normal', ts: Date.now() });
        setEmotion(charId, 'normal', false);
      }, 400);
    }
    setBgName(chosen.bg);
    el.messages.classList.remove('show-all');
    el.lineView.style.display = '';
    el.messages.innerHTML = '';
    lineQueue = [];
    lineTyping = false;
    el.lineText.textContent = '';
    el.lineHint.hidden = true;
    setInputVisible(false);
    el.lineWho.textContent = '';
    el.lineWho.style.display = 'none';
    el.sprite2.style.display = 'none';
    el.sprite2.style.opacity = '0';
    try { el.sprite2.src = ''; } catch (e) {}
    el.sprite.style.opacity = '0';
    el.sprite.style.display = '';
    setTimeout(() => { try { if (el.sprite.getAttribute('src')) el.sprite.style.opacity = '1'; } catch (e) {} }, 260);
    if (!el.sprite.dataset.hooked) {
      el.sprite.dataset.hooked = '1';
      el.sprite.addEventListener('load', () => {
        el.sprite.style.opacity = '1';
        setTimeout(() => { window.__spriteBaseH = el.sprite.getBoundingClientRect().height; }, 60);
      });
    }
    el.sprite2.style.opacity = '0';
    resetDistance();
    setDuo(false);
    hideCG();
    show(el.chat);
    requestAnimationFrame(() => { el.sprite.style.opacity = '1'; });

    const history = Store.chat(charId);
    history.forEach(m => addMsg(m.role, m.text, m.emotion, true));
    const aft = (charId === 'load' && Store.state.loadAftermath) ? Store.state.loadAftermath : null;
    if (aft) {
      delete Store.state.loadAftermath;
      if (Store.touch) Store.touch();
    }
    if (charId === 'load') {
      const knows = loadKnowsLine();
      if (knows) {
        lineQueue.push({ role: 'char', text: knows, emotion: 'sad' });
        window.__loadKnows = true;
        nextLine();
        setInputVisible(false);
        renderChips();
        updateNote();
        scrollBottom();
        return;
      }
    }
    if (aft) {
      setTimeout(() => openLoadAftermath(aft), 400);
    } else if (takeAfterglow(charId)) {
      lineQueue.push({ role: 'char', text: afterglowLine(charId), emotion: 'loving' });
      window.__afterglow = true;
      nextLine();
    } else if (history.length) {
      const lastChar = [...history].reverse().find(m => m.role === 'char');
      setEmotion(charId, lastChar ? lastChar.emotion : c.defaultEmotion, false);
      if (lastChar) lineQueue.push({ role: 'char', text: lastChar.text, emotion: lastChar.emotion || c.defaultEmotion });
      nextLine();
    } else {
      setEmotion(charId, c.defaultEmotion, false);
      const opener = c.openers[Math.floor(Math.random() * c.openers.length)];
      setTimeout(() => {
        showTyping(true);
        setTimeout(() => {
          showTyping(false);
          addMsg('char', opener, c.defaultEmotion);
          Store.push(charId, { role: 'char', text: opener, emotion: c.defaultEmotion, ts: Date.now() });
          setEmotion(charId, c.defaultEmotion, true);
        }, 900);
      }, 350);
    }
    renderChips();
    updateNote();
    scrollBottom();
  }

  function showAbsent(c, chosen, actual) {
    show(el.chat);
    el.messages.classList.add('show-all');
    el.lineView.style.display = 'none';
    el.chat.dataset.char = c.id;
    el.chatName.textContent = c.name;
    el.chatStatus.textContent = chosen.name + ' · 不在';
    setBgName(chosen.bg);
    setDuo(false);
    el.sprite.style.display = 'none';
    el.sprite2.style.display = 'none';
    el.messages.innerHTML = '';
    el.composer.style.display = 'none';
    addSystem('（这里没有他。他现在在「' + actual.name + '」。）');
    if (chosen.id === 'home' && (actual.notes || actual.why) && noteDecision(c.id, actual)) {
      const line = addSystem('桌上压着一张字条：「' + noteFor(c.id, actual) + '」');
      maybeAiNote(c.id, actual, line);
    } else if (chosen.id === 'home') {
      addSystem('桌上什么也没留下。他大概只是临时出去了一下。');
    } else {
      addSystem('你等了一会儿，他没有出现。');
    }
    Store.miss(c.id, chosen.id, actual.id);
    el.chips.innerHTML = '';
    el.chips.hidden = false;
    const go = document.createElement('button');
    go.className = 'chip';
    go.textContent = '去' + actual.name + '找他';
    go.onclick = function () { openChat(c.id, actual.id); };
    el.chips.appendChild(go);

    const again = document.createElement('button');
    again.className = 'chip';
    again.textContent = '换个地方找他';
    again.onclick = function () { openPlacePicker(c.id); };
    el.chips.appendChild(again);
    const back = document.createElement('button');
    back.className = 'chip ghost';
    back.textContent = '先回去';
    back.addEventListener('click', () => { renderHome(); show(el.home); });
    el.chips.appendChild(back);
    el.sheetNote.textContent = '他今天不在这里。晚点再来，也许他就回来了';
    scrollBottom();
  }

  function stripParens(t) {
    let out = String(t || '').replace(/undefined|NaN/g, '');
    const cleaned = out
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/【[^】]*】/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned || '……';
  }

  function splitSentences(t) {
    const src = String(t || '');
    const out = [];
    let cur = '';
    for (let i = 0; i < src.length; i++) {
      const ch = src.charAt(i);
      cur += ch;
      if ('。！？!?…~'.indexOf(ch) >= 0) {
        const x = cur.trim();
        if (x) out.push(x);
        cur = '';
      }
    }
    const rest = cur.trim();
    if (rest) out.push(rest);
    return out.length ? out : (src ? [src.trim()] : []);
  }

  function nameOf(cid) {
    try {
      const n = (Store.profile().names || {})[cid];
      if (n) return n;
    } catch (e) {}
    return (C[cid] && C[cid].callUser) || '你';
  }

  function applyName(text, cid) {
    const n = nameOf(cid);
    if (!n || n === '你') return String(text || '');
    return String(text || '').replace(/川野|Lily/g, n);
  }

  function addMsg(role, text, emotion, silent, who) {
    if (silent) return;
    if (role === 'user') {
      lineQueue.push({ role: 'user', text: String(text || ''), emotion: emotion || 'neutral', who: who || '' });
    } else {
      const clean = stripParens(applyName(text, current));
      const parts = splitSentences(clean);
      parts.forEach(seg => {
        lineQueue.push({ role: 'char', text: seg, emotion: emotion || 'neutral', who: who || '' });
      });
    }
    if (!lineTyping) {
      nextLine();
    }
  }

  function quoted(role, text) {
    let t = String(text || '').trim();
    if (role === 'user') return t;
    t = t.replace(/^["“「]/, '').replace(/["”」]$/, '');
    return '\u201c' + t + '\u201d';
  }

  function setInputVisible(v) {
    el.composer.style.display = v ? '' : 'none';
    el.chips.style.display = v ? '' : 'none';
    el.sheetNote.style.display = v ? '' : 'none';
  }

  function finishTyping() {
    if (!lineTyping) return;
    clearTimeout(lineTimer);
    lineTyping = false;
    if (el.lineTypingText) el.lineText.textContent = el.lineTypingText;
    el.lineHint.hidden = false;
    completeStoryVoice();
  }

  function completeStoryVoice(){
    const line=activeStoryLine;
    if(!line||line.spoken||line.role==='user')return Promise.resolve();
    line.spoken=true;
    line.playback=Promise.resolve(window.UnifiedUI?.playStoryLine({id:line.id,cid:line.cid,text:line.text,prepared:line.prepared})).catch(error=>toast(error.message||'剧情配音失败'));
    return line.playback;
  }

  function showLine(m) {
    window.UnifiedUI?.stopSpeech();window.Voice?.stop?.();
    if(m.role!=='user')m={...m,text:DialogueTags.clean(m.text),emotion:DialogueTags.emotion(m.text)||m.emotion};
    const c = C[current];
    const who = m.who || (m.role === 'user' ? '我' : (c ? c.name : ''));
    const speaker=Object.values(C).find(character=>character.name===who)||c;
    activeStoryLine={id:++storyLineSerial,cid:speaker?.id||current,text:String(m.text||''),role:m.role,spoken:false};
    if(m.role!=='user')activeStoryLine.prepared=window.UnifiedUI?.prepareStoryLine(activeStoryLine);
    el.lineText.dataset.storyLine=String(activeStoryLine.id);el.lineText.dataset.storyRole=m.role;el.lineText.dataset.storyCharacter=activeStoryLine.cid;
    el.lineWho.textContent = who;
    el.lineWho.style.display = who ? '' : 'none';
    let color = '#ffffff';
    if (m.role !== 'user') {
      if (who === C.load.name) color = C.load.color;
      else if (c) color = c.color;
    }
    el.lineWho.style.color = color;
    const shown = quoted(m.role, m.text);
    el.lineText.textContent = '';
    el.lineHint.hidden = true;

    if (m.role === 'user') {
      el.lineText.textContent = shown;
      setDistance('neutral', '');
      el.lineHint.hidden = false;
      lineTyping = false;
      return;
    }

    setDistance(m.emotion, m.text);
    setEmotion(current, m.emotion || c.defaultEmotion, true);

    const chars = Array.from(shown);
    let i = 0;
    lineTyping = true;
    el.lineTypingText = shown;
    const step = () => {
      i++;
      el.lineText.textContent = chars.slice(0, i).join('');
      if (i < chars.length) {
        lineTimer = setTimeout(step, 26);
      } else {
        lineTyping = false;
        el.lineHint.hidden = false;
        if (autoAdvance && lineQueue.length) {
          const completedLine=activeStoryLine;
          completeStoryVoice().finally(()=>setTimeout(() => { if (!lineTyping&&activeStoryLine===completedLine) nextLine(); }, 900));
        } else {
          completeStoryVoice();
          autoAdvance = false;
          setInputVisible(true);
        }
      }
    };
    step();
  }

  function waitLines() {
    return new Promise(resolve => {
      const t = setInterval(() => {
        if (!lineTyping && !lineQueue.length) {
          clearInterval(t);
          setTimeout(resolve, 120);
        }
      }, 150);
    });
  }

  function nextLine() {
    if (!current) return;
    if (advancing) return;
    advancing = true;
    setTimeout(() => { advancing = false; }, 120);
    if (lineTyping) {
      finishTyping();
      return;
    }
    if (!lineQueue.length) { autoAdvance = false; setInputVisible(true); return; }
    setInputVisible(false);
    const m = lineQueue.shift();
    el.lineHint.hidden = true;
    showLine(m);
    if (!lineQueue.length && !lineTyping) el.lineHint.hidden = false;
  }

  function scrollBottom() {
    requestAnimationFrame(() => {
      el.messages.scrollTo({ top: el.messages.scrollHeight, behavior: 'auto' });
    });
  }

  function showTyping(on) {
    el.typing.hidden = !on;
    if (on) scrollBottom();
  }

  /* 预设里带「带我去X」的，要真的过去 */
  function chipAction(cid, t) {
    const m = String(t || '').match(/带我去(.+?)(吧|呢|看看)?$/);
    if (m) {
      const want = m[1].replace(/[？?。！!]/g, '').trim();
      const places = World.placesOf(cid) || [];
      const hit = places.find(p => p.name === want || p.name.indexOf(want) >= 0 || want.indexOf(p.name) >= 0);
      if (hit) {
        pendingEscort = true;
        try { openChat(cid, hit.id); } catch (e) { toast('过不去：' + (e && e.message)); }
        return true;
      }
      send('带我去' + want + '吧');
      return true;
    }
    return false;
  }

  function renderChips() {
    const c = C[current];
    el.chips.innerHTML = '';
    el.chips.hidden = !Store.settings().showChips;
    (c.topics || []).forEach(t => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.type = 'button';
      b.textContent = t;
      b.onclick = function () {
        if (chipAction(current, t)) return;
        send(t);
      };
      el.chips.appendChild(b);
    });
    const h = document.createElement("button");
    h.className = "chip ghost";
    h.type = "button";
    h.textContent = "✦ 让他主动说一句";
    h.onclick = function () {
      if (!current) { toast('先进一个聊天'); return; }
      try { aiExtra(); } catch (e) { toast('出错：' + (e && e.message ? e.message : e)); }
    };
    el.chips.appendChild(h);
  }

  function updateNote() {
    if (current && Store.nightDone(current)) {
      el.sheetNote.textContent = '今晚已经道过晚安 · 明天见';
    } else if (AI.configured()) {
      el.sheetNote.textContent = 'AI 已连接 · 有长期记忆';
    } else {
      el.sheetNote.textContent = '单机模式 · 设置里填 API Key 可后台生成回复（不切屏）';
    }
  }

  function isGoodnight(t) {
    return /晚安|明天见|该睡了/.test(t || '');
  }

  function handleNight(cid) {
    const h = new Date().getHours();
    if (h >= 23 && !Store.nightDone(cid)) {
      Store.markNight(cid);
      toast('今天到此为止了。晚安。', 3200);
      updateNote();
    }
  }

  /* 「我们去天台吧」「带我去海边」→ 直接切场景 */
  function navIntent(cid, text) {
    const t = String(text || '').trim();
    if (!/(我们去|带我|一起去|去)/.test(t)) return null;
    if (/(去过|去哪|去了|去过吗|想去的)/.test(t)) return null;
    const m = t.match(/(?:我们去|带我|一起去|去)([^，。！？,.!?]{1,6}?)(?:吧|好不好|好吗|？|\?|$)/);
    if (!m) return null;
    const want = m[1].replace(/[的了吧呢]/g, '').trim();
    if (!want) return null;
    const places = World.placesOf(cid) || [];
    return places.find(pl => pl.name === want || pl.name.indexOf(want) >= 0 || want.indexOf(pl.name) >= 0) || null;
  }

  async function send(text) {
    const cid = current;
    if (!cid || busy) return;
    const c = C[cid];
    text = String(text || '').trim();
    if (!text) return;

    const navTo = navIntent(cid, text);
    if (navTo) {
      el.input.value = '';
      pendingEscort = true;
      toast('跟他一起去' + navTo.name);
      setTimeout(() => openChat(cid, navTo.id), 260);
      return;
    }

    busy = true;
    el.input.value = '';
    /* 只清掉自己排队的话，正在说的那句让它说完 */
    lineQueue = lineQueue.filter(m => m.role === 'user');
    setInputVisible(false);
    addMsg('user', text);
    Store.push(cid, { role: 'user', text, ts: Date.now() });

    localRemember(cid, text);
    bumpAnger(cid === 'load' ? -5 : 3);
    syncContext();
    showTyping(true);

    try {
      let r;
      if (AI.configured()) {
        try {
          r = await AI.chat(c, null);
        } catch (e) {
          r = Engine.reply(cid, text, { nightDone: Store.nightDone(cid) });
          toast('AI 连不上，先用本地对话：' + shortErr(e));
        }
      } else {
        await delay(420 + Math.random() * 520);
        r = Engine.reply(cid, text, {
          nightDone: Store.nightDone(cid),
          memory: localRecall(cid),
          name: (Store.profile().names || {})[cid] || c.callUser || '',
          place: currentPlaceId,
          placeName: (function () { try { const p = World.place(cid, currentPlaceId); return p ? p.name : ''; } catch (e) { return ''; } })(),
          prefs: (Store.profile().prefs || []).slice(),
          memories: (c.memories || []).slice(),
          longMem: (Store.memories(cid) || []).map(x => x.t),
          local: ((Store.state.localMem || {})[cid] || []).map(x => x.t),
          recent: Store.chat(cid).filter(m => m.text).slice(-10),
          longMemAll: (Store.memories(cid) || []).map(x => x.t)
        });
      }
      showTyping(false);
      r = normReply(r);
      const emo = boostEmotion(r.text, r.emotion);
      autoAdvance = true;
      addMsg('char', r.text, emo);
      setTimeout(() => { if (!lineTyping && lineQueue.length) nextLine(); }, 260);
      Store.push(cid, { role: 'char', text: r.text, emotion: emo, ts: Date.now() });
      if (r.cg) { showCG(cid); }
      else if (!AI.configured() && r.emotion === 'loving' && Math.random() < 0.15) { showCG(cid); }
      bumpIntimacy(cid, r.emotion === 'loving' ? 2 : 0);
      if (maybeIntimate(cid, r.emotion)) { setTimeout(() => runIntimate(cid), 1400); }
      window.__missContext = '';
      window.__afterglow = false;
      window.__aftermath = false;
      if (cid !== 'load' && maybeIntervene(cid)) {
        setTimeout(() => { runIntervention(cid); }, 1200);
      }
      syncContext();
      setEmotion(cid, boostEmotion(r.text, r.emotion) || c.defaultEmotion, true);
      if (isGoodnight(r.text)) handleNight(cid);

      // 每 6 条消息整理一次长期记忆
      const n = Store.count(cid);
      if (AI.configured() && n % 6 === 0) {
        AI.extractMemories(c).then(added => {
          if (added > 0) toast('他记住了 ' + added + ' 件关于你的事');
        });
      }
    } catch (e) {
      window.__lastError = 'send: ' + shortErr(e);
      showTyping(false);
      addMsg('char', '（没接上话：' + shortErr(e) + '）', 'neutral', false, '');
      toast('出错：' + shortErr(e));
    } finally {
      busy = false;
      updateNote();
    }
  }

  function normReply(r) {
    if (r == null) return { text: '我在。你说。', emotion: 'neutral' };
    if (typeof r === 'string') return { text: r, emotion: 'neutral' };
    const text = r.text || r.t || r.line || '';
    const emotion = r.emotion || r.e || r.emo || 'neutral';
    return { text: String(text || '我在。你说。'), emotion: emotion };
  }

  function shortErr(e) {
    const m = e && e.message ? e.message : String(e);
    if (m === 'NO_KEY') return '还没有填 API Key';
    return m.slice(0, 80);
  }

  /* ---------------- 后台 AI 补一句 ---------------- */
  async function aiExtra() {
    if (!current || busy) return;
    const c = C[current];
    if (!AI.configured()) {
      // 单机模式：用本地语料让他主动说一句
      showTyping(true);
      await delay(280 + Math.random() * 320);
      let r = null;
      try {
        r = Engine.proactive(current);
        if (r && !r.text && r.t) r = { text: r.t, emotion: r.e || 'neutral' };
        if (!r || !r.text) r = Engine.reply(current, '', { nightDone: Store.nightDone(current) });
      } catch (e) {
        r = { text: '……嗯。我在。', emotion: 'neutral' };
      }
      showTyping(false);
      let txt = (r && (r.text || r.t)) || '';
      if (!txt || /^[…。.\s]+$/.test(txt)) {
        try { const r2 = Engine.reply(current, '你在干嘛', { place: currentPlaceId, placeName: '' }); txt = r2.text || ''; } catch (e) {}
      }
      if (!txt) txt = '……嗯。我在。';
      const emo = (r && (r.emotion || r.e)) || c.defaultEmotion || 'neutral';
      addMsg('char', txt, emo);
      Store.push(current, { role: 'char', text: txt, emotion: emo, ts: Date.now() });
      setEmotion(current, emo, true);
      return;
    }
    busy = true;
    showTyping(true);
    try {
      const r = await AI.chat(c, "（你没有说话，只是看着他。请主动说一句日常的话，1~2 句。）");
      showTyping(false);
      addMsg("char", r.text, r.emotion);
      Store.push(current, { role: "char", text: r.text, emotion: r.emotion, ts: Date.now() });
      setEmotion(current, r.emotion || c.defaultEmotion, true);
    } catch (e) {
      window.__lastError = 'send: ' + shortErr(e);
      showTyping(false);
      addMsg('char', '（没接上话：' + shortErr(e) + '）', 'neutral', false, '');
      toast('出错：' + shortErr(e));
    } finally {
      busy = false;
    }
  }

  /* ---------------- 把他的「上下文」交给后台，让他能自己决定要不要找你 ---------------- */
  function syncContext() {
    try {
      if (!window.NativeBridge || !window.NativeBridge.syncContext) return;
      const c = C.load;
      const st = Store.settings();
      const chat = Store.chat('load').filter(m => m.text).slice(-8)
        .map(m => (m.role === 'user' ? c.callUser : c.name) + '：' + m.text).join('\n');
      const mems = Store.memories('load').slice(-10).map(m => m.t).join('；');
      let usage = '';
      try {
        if (window.NativeUsage && window.NativeUsage.usageToday) {
          const d = JSON.parse(window.NativeUsage.usageToday() || '{}');
          if (d.granted && d.apps && d.apps.length) {
            usage = '总共约 ' + Math.round(d.total) + ' 分钟；' +
              d.apps.slice(0, 4).map(a => a.name + ' ' + Math.round(a.min) + ' 分钟').join('、');
          }
        }
      } catch (e) {}
      window.NativeBridge.syncContext(JSON.stringify({
        key: st.key || '',
        base: st.base || '',
        model: st.model || '',
        user: c.callUser,
        persona: window.PersonaLibrary?.resolve('load',[c.identity, c.personality.join('；'), c.style.join('；')].join(' ')) || [c.identity, c.personality.join('；'), c.style.join('；')].join(' '),
        memories: c.memories.join('；') + (mems ? '；' + mems : ''),
        recent: chat,
        others: (function () {
          try {
            if (st.loadSeesAll === false) return '';
            return ['zuo', 'lin'].map(id => {
              const l = Store.chat(id).filter(m => m.text).slice(-6);
              return l.length ? ('【和' + C[id].name + '】' + l.map(m => (m.role === 'user' ? (window.PLAYER.names[id] || '她') : C[id].name) + '：' + m.text).join(' / ')) : '';
            }).filter(Boolean).join('\n');
          } catch (e) { return ''; }
        })(),
        usage: usage,
        lastChat: Date.now()
      }));
    } catch (e) {}
  }

  /* ---------------- Load 的主动消息 ---------------- */
  function pullProactive() {
    try {
      if (!window.NativeBridge || !window.NativeBridge.takePendingMessages) return;
      const raw = window.NativeBridge.takePendingMessages();
      const arr = JSON.parse(raw || '[]');
      if (!arr.length) return;
      arr.forEach(t => {
        Store.push('load', { role: 'char', text: t, emotion: 'smile', ts: Date.now(), proactive: true });
      });
      if (current === 'load') {
        arr.forEach(t => addMsg('char', t, 'smile'));
        scrollBottom();
      }
      toast('Load 给你留了 ' + arr.length + ' 条消息');
    } catch (e) {}
  }

  /* ---------------- 设置 ---------------- */
  function renderUsageStatus() {
    const proactiveButton=$('#btn-proactive');
    if(proactiveButton){const enabled=Store.settings().proactive!==false;proactiveButton.textContent='主动消息：'+(enabled?'开':'关');proactiveButton.setAttribute('aria-pressed',String(enabled));}
    const st = $('#usage-status');
    if (!st) return;
    let granted = false;
    try {
      granted = !!(window.NativeUsage && window.NativeUsage.hasUsageAccess && window.NativeUsage.hasUsageAccess());
    } catch (e) {}
    st.textContent = granted ? '已授权' : '未授权';
    const b = $('#btn-usage');
    if (b) b.textContent = granted ? '已授权' : '去授权';
    const pb = $('#btn-proactive');
    if (pb) pb.textContent = '主动消息：' + (Store.settings().proactive === false ? '关' : '开');
  }

  function openSettings() {
    const s = Store.settings();
    $('#set-base').value = s.base || '';
    $('#set-key').value = s.key || '';
    $('#set-model').value = s.model || '';
    $('#set-minimax').value = s.minimaxKey || '';
    $('#set-voice-region').value=s.minimaxRegion||'cn';
    $('#set-voice').checked = s.voiceEnabled === true;
    $('#test-status').textContent = '';
    $('#btn-mem-toggle').textContent = '自动记忆：' + (s.autoMemory ? '开' : '关');
    $('#btn-loadsees').textContent = 'Load 可见聊天：' + (s.loadSeesAll === false ? '关' : '开');
    updatePermStatus();
    refreshPermStatuses();
    renderMemList();

    renderCGCustom();
    renderUsageStatus();
    show(el.settings);
    window.UnifiedUI?.refreshSettings();
  }

  function updatePermStatus() {
    const b = $('#btn-perm');
    if (!b) return;
    let granted = false;
    if (window.NativeBridge && window.NativeBridge.hasNotifications) {
      granted = !!window.NativeBridge.hasNotifications();
    }
    b.textContent = granted ? '已授权' : '申请';
    b.disabled = granted;
  }

  function renderMemList() {
    const box = $('#mem-list');
    if (!box) return;
    box.innerHTML = '';
    Object.values(C).forEach(c => {
      const row = document.createElement('div');
      row.className = 'mem-item';
      const n = Store.memories(c.id).length;
      row.innerHTML = `<span>${c.name} 的记忆</span><small>${c.memories.length} 条设定 · ${n} 条长期记忆 ›</small>`;
      row.addEventListener('click', () => openMemory(c.id));
      box.appendChild(row);
    });
  }

  function renderCGCustom() {
    const box = $('#cg-list');
    if (!box) return;
    box.innerHTML = '';
    const all = Store.state.customCG || {};
    ['load', 'zuo', 'lin'].forEach(cid => {
      const arr = all[cid] || [];
      arr.forEach((data, idx) => {
        const row = document.createElement('div');
        row.className = 'mem-item';
        row.style.cursor = 'default';
        row.innerHTML = '<img class="cg-thumb" src="' + data + '" alt="" />' +
          '<small>' + C[cid].name + ' · ' + (idx + 1) + '</small>' +
          '<button class="btn small ghost" data-cid="' + cid + '" data-idx="' + idx + '">删除</button>';
        row.querySelector('button').addEventListener('click', () => {
          all[cid].splice(idx, 1);
          if (Store.touch) Store.touch();
          renderCGCustom();
        });
        box.appendChild(row);
      });
    });
    if (!box.children.length) {
      box.innerHTML = '<div class="place-empty">还没有自定义 CG。</div>';
    }
  }

  function addCustomCG(cid, file) {
    return new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          try {
            const maxW = 1280;
            const w = Math.min(maxW, img.width);
            const h = Math.round(img.height * w / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            const data = canvas.toDataURL('image/jpeg', 0.82);
            const all = Store.state.customCG || (Store.state.customCG = {});
            all[cid] = all[cid] || [];
            all[cid].push(data);
            while (all[cid].length > 8) all[cid].shift();
            if (Store.touch) Store.touch();
          } catch (e) {}
          resolve();
        };
        img.onerror = () => resolve();
        img.src = reader.result;
      };
      reader.onerror = () => resolve();
      reader.readAsDataURL(file);
    });
  }

  function openCGGallery() {
    el.modalTitle.textContent = 'CG 图鉴';
    let html = '';
    ['load', 'zuo', 'lin'].forEach(cid => {
      const list = (A.cg && A.cg[cid]) || [];
      html += '<div class="gal-title">' + C[cid].name + ' · ' + list.length + ' 张</div>';
      html += '<div class="cg-grid">';
      list.forEach(rel => {
        html += '<img loading="lazy" src="' + assetUrl(rel) + '" alt="" />';
      });
      html += '</div>';
    });
    el.modalBody.innerHTML = html || '<div class="place-empty">还没有 CG。</div>';
    el.modal.hidden = false;
  }

  function setPermStatus(t) {
    const st = document.getElementById('perm-status');
    if (st) st.textContent = '权限状态：' + t;
  }

  function refreshPermStatuses() {
    if (window.IOSBridge) { window.IOSBridge.renderStatus(); return; }
    try {
      const nu = window.NativeUsage;
      const nb = window.NativeBridge;
      const u = document.getElementById('perm-status');
      const n = document.getElementById('notif-status');
      if (u) u.textContent = '使用情况权限：' + (nu && nu.hasUsageAccess && nu.hasUsageAccess() ? '已授权' : '未授权');
      if (n) n.textContent = '通知权限：' + (nb && nb.hasNotifications && nb.hasNotifications() ? '已开启' : '未开启');
    } catch (e) {}
  }

  function setNotifStatus(t) {
    const el2 = document.getElementById('notif-status');
    if (el2) el2.textContent = '通知权限：' + t;
  }

  function handleNotifClick() {
    setNotifStatus('已点击');
    try {
      const nb = window.NativeBridge;
      if (!nb) { setNotifStatus('没有原生接口'); toast('浏览器环境无需通知权限'); return; }
      let has = false;
      try { has = !!(nb.hasNotifications && nb.hasNotifications()); } catch (e) {}
      if (has) { setNotifStatus('已开启'); toast('通知权限已开启'); return; }
      setNotifStatus('正在申请…');
      if (nb.requestNotifications) nb.requestNotifications();
      setTimeout(() => {
        let now = false;
        try { now = !!(nb.hasNotifications && nb.hasNotifications()); } catch (e) {}
        setNotifStatus(now ? '已开启' : '未开启（请在弹出的系统询问里点允许）');
      }, 1200);
    } catch (e) {
      setNotifStatus('失败：' + (e && e.message ? e.message : e));
    }
  }

  function handlePermClick() {
    setPermStatus('已点击');
    const api = window.NativeUsage;
    try {
      if (!api) {
        setPermStatus('没有原生接口（浏览器环境）');
        manualPermHelp();
        return;
      }
      if (!api.openUsageSettings) {
        setPermStatus('原生接口缺少 openUsageSettings');
        manualPermHelp();
        return;
      }
      let has = false;
      try { has = !!(api.hasUsageAccess && api.hasUsageAccess()); } catch (e) {}
      if (has) { setPermStatus('已授权'); toast('使用情况权限已开启'); return; }
      setPermStatus('正在拉起系统设置…');
      api.openUsageSettings();
      setPermStatus('已请求打开系统设置；返回后如仍未授权，请手动开启');
      toast('已打开系统设置');
    } catch (e) {
      setPermStatus('失败：' + (e && e.message ? e.message : e));
      toast('打不开：' + (e && e.message ? e.message : e));
      manualPermHelp();
    }
    try {
      if (window.NativeBridge && window.NativeBridge.requestNotifications) {
        window.NativeBridge.requestNotifications();
      }
    } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('#btn-perm-usage') || e.target.closest('#btn-perm') || e.target.closest('#btn-usage')) { e.preventDefault(); handlePermClick(); return; }
    if (e.target.closest('#btn-perm-notif')) { e.preventDefault(); handleNotifClick(); }
  }, true);

  function manualPermHelp() {
    el.modalTitle.textContent = '手动开启使用情况权限';
    el.modalBody.innerHTML =
      '<div style="font-size:13px;line-height:2;color:#d9d2ee">' +
      '1. 打开手机「设置」<br>' +
      '2. 应用管理 → 找到「空盒子日常 2.0」<br>' +
      '3. 特殊权限 / 其他权限 → 使用情况访问<br>' +
      '4. 允许<br><br>' +
      '不同品牌路径略有差异，也可以在设置顶部直接搜索「使用情况」。' +
      '</div>';
    el.modal.hidden = false;
  }

  function openDiag() {
    const s = Store.settings();
    let engineText = '';
    try {
      const r = Engine.reply('load', '你好', {});
      engineText = r && r.text ? r.text.slice(0, 40) : '（空）';
    } catch (e) {
      engineText = '报错：' + (e.message || e);
    }
    const lines = [
      'AI 已配置：' + (AI.configured() ? '是' : '否') ,
      'Key：' + (s.key ? (s.key.slice(0, 6) + '…（长度 ' + s.key.length + '）') : '（空）'),
      'Base：' + (s.base || '（空）'),
      '模型：' + (s.model || '（空）'),
      '称呼：' + JSON.stringify(Store.profile().names || {}),
      '本地引擎测试：' + engineText,
      '最近错误：' + (window.__lastError || '无')
    ];
    el.modalTitle.textContent = '诊断';
    el.modalBody.innerHTML = lines.map(x => '<div style="font-size:12.5px;line-height:1.9;color:#cfc8e6">' + escapeHtml(x) + '</div>').join('');
    el.modal.hidden = false;
  }

  function openHistory() {
    if (!current) return;
    const c = C[current];
    const list = Store.chat(current);
    el.modalTitle.textContent = c.name + ' · 对话记录';
    el.modalBody.innerHTML = list.length
      ? list.map(m => {
          const who = m.who || (m.role === 'user' ? '我' : c.name);
          return '<div class="h-item ' + (m.role === 'user' ? 'user' : 'char') + '">' +
            '<div class="h-who">' + escapeHtml(who) + '</div>' +
            '<div class="h-text">' + escapeHtml(m.role==='user'?m.text:DialogueTags.clean(m.text)) + '</div></div>';
        }).join('')
      : '<div class="place-empty">还没有对话。</div>';
    el.modal.hidden = false;
  }

  function openMemory(charId) {
    const c = C[charId];
    el.modalTitle.textContent = c.name + ' · 记忆';
    const mem = c.memories.map(m => `<li>${escapeHtml(m)}</li>`).join('');
    const lt = Store.memories(charId);
    const ltHtml = lt.length
      ? lt.map((m, i) => `<li>${escapeHtml(m.t)} <button class="btn small ghost" data-del="${i}">删除</button></li>`).join('')
      : '<li>（还没有长期记忆，多聊几次他就会记住你的事了）</li>';
    const prefs = (Store.profile().prefs || []).map((v, i) => `<li>${escapeHtml(PREF_ITEMS[i][0])} <b>${escapeHtml(v)}</b></li>`).join('');
    const notes = Object.entries(Store.profile().names || {}).map(([k, v]) => `<li>${escapeHtml((C[k] && C[k].name) || k)} 叫你 <b>${escapeHtml(v)}</b></li>`).join('');
    el.modalBody.innerHTML = `
      <div class="mem-head">他已记住的关于你的事</div>
      <div class="row" style="margin-bottom:8px"><button class="btn small ghost" id="btn-clear-lt">清空${'$'}{c.name}的长期记忆</button></div>
      <ul id="lt-list">${ltHtml}</ul>
      <div class="mem-head">角色设定与游戏记忆</div>
      <ul>${mem}</ul>
      <div class="mem-head">关于你</div>
      <ul>${notes}</ul>
      <div class="mem-head">你记得的十件事</div>
      <ul>${prefs}</ul>
    `;
    const clr = el.modalBody.querySelector('#btn-clear-lt');
    if (clr) clr.addEventListener('click', () => {
      if (confirm('清空' + c.name + '的长期记忆？')) {
        Store.clearMemories(charId);
        openMemory(charId);
        renderMemList();
      }
    });
    el.modalBody.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        Store.removeMemory(charId, parseInt(btn.dataset.del, 10));
        openMemory(charId);
      });
    });
    el.modal.hidden = false;
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    const placeModal = $('#place-modal');
    if (placeModal) {
      const close = $('#place-close');
      if (close) close.addEventListener('click', () => { placeModal.hidden = true; });
      placeModal.addEventListener('click', (e) => { if (e.target === placeModal) placeModal.hidden = true; });
      const homeBtn = placeModal.querySelector('[data-place="home"]');
      if (homeBtn) homeBtn.onclick = function () {
        placeModal.hidden = true;
        openChat(pickerChar, 'home');
      };
    }

    safeBind('#btn-settings', 'click', openSettings);
    safeBind('#btn-chat-settings', 'click', openSettings);
    safeBind('#btn-history', 'click', openHistory);
    safeBind('#btn-settings-back', 'click', () => { renderHome(); show(el.home); });
    safeBind('#btn-back', 'click', () => { renderHome(); show(el.home); });

    const advance = (e) => {
      if (e && e.target && e.target.closest && e.target.closest('button, input, form, .chips, .composer')) return;
      if (cgOn) { hideCG(); return; }
      nextLine();
      if (!lineTyping && !lineQueue.length) setInputVisible(true);
    };
    el.lineView.addEventListener('click', advance);
    document.querySelector('#screen-chat .stage').addEventListener('click', advance);

    // iOS keyboard geometry is handled by ios-bridge.js.
    el.composer.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = el.input.value;
      if (v.trim()) send(v);
    });

    safeBind('#btn-mode', 'click', () => {
      const s = Store.settings();
      Store.saveSettings({ showChips: !s.showChips });
      renderChips();
      toast(Store.settings().showChips ? '显示快捷选项' : '隐藏快捷选项，直接输入');
    });

    $('#set-base').addEventListener('change', (e) => { Store.saveSettings({ base: e.target.value.trim() }); syncContext(); });
    $('#set-key').addEventListener('change', (e) => {try{Store.saveSettings({ key: ModelAPI.cleanKey(e.target.value) });syncContext();}catch(error){$('#test-status').textContent=error.message;}});
    $('#set-model').addEventListener('change', (e) => Store.saveSettings({ model: e.target.value.trim() }));
    $('#set-minimax').addEventListener('change', (e) => {try{Store.saveSettings({ minimaxKey: ModelAPI.cleanKey(e.target.value) });syncContext();}catch(error){$('#voice-status').textContent=error.message;}});
    $('#set-voice-region').addEventListener('change',e=>Store.saveSettings({minimaxRegion:e.target.value}));
    $('#set-voice').addEventListener('change', (e) => { Store.saveSettings({ voiceEnabled: e.target.checked }); syncContext(); });
    $('#btn-test-voice').addEventListener('click', async () => {
      const status=$('#voice-status'); status.textContent='正在生成日语试听…';
      try { await UnifiedUI.testVoice(); status.textContent='试听完成'; }
      catch(e) { status.textContent='失败：'+(e.message||e); }
    });

    safeBind('#btn-test', 'click', async () => {
      const st = $('#test-status');
      st.textContent = '连接中…';
      try {
        const r = await AI.test();
        st.textContent = '连接成功：' + r;
        toast('AI 已就绪，去和他说说话吧');
      } catch (e) {
        st.textContent = '失败：' + shortErr(e);
      }
    });

    safeBind('#btn-mem-toggle', 'click', () => {
      const s = Store.settings();
      Store.saveSettings({ autoMemory: !s.autoMemory });
      $('#btn-mem-toggle').textContent = '自动记忆：' + (Store.settings().autoMemory ? '开' : '关');
    });

    safeBind('#btn-loadsees', 'click', () => {
      const on = Store.settings().loadSeesAll === false;
      Store.saveSettings({ loadSeesAll: on });
      $('#btn-loadsees').textContent = 'Load 可见聊天：' + (on ? '开' : '关');
      toast(on ? 'Load 可以看到你和别人的对话了' : '已关闭：他看不到你和别人的对话');
      syncContext();
    });

    safeBind('#btn-proactive','click',()=>{
      const enabled=Store.settings().proactive===false;
      Store.saveSettings({proactive:enabled});
      $('#btn-proactive').textContent='主动消息：'+(enabled?'开':'关');
      $('#btn-proactive').setAttribute('aria-pressed',String(enabled));
      window.IOSBridge?.request('proactive',{enabled}).catch(()=>{});
      window.IOSBridge?.flush();
      if(enabled)window.NativeBridge?.requestNotifications?.();
    });
    const usageBtn = document.getElementById('btn-perm-usage');
    if (usageBtn) usageBtn.onclick = handlePermClick;
    const oldUsage = document.getElementById('btn-usage');
    if (oldUsage) oldUsage.onclick = handlePermClick;
    const notifBtn = document.getElementById('btn-perm-notif');
    if (notifBtn) notifBtn.onclick = handleNotifClick;

    const cgFile = $('#cg-file');
    if (cgFile) {
      cgFile.addEventListener('change', async (e) => {
        const cid = ($('#cg-char') && $('#cg-char').value) || 'load';
        const files = Array.from(e.target.files || []);
        for (const f of files) await addCustomCG(cid, f);
        cgFile.value = '';
        renderCGCustom();
        toast('已加入 ' + files.length + ' 张');
      });
    }

    const __tn = document.getElementById('btn-test-notif'); if (__tn) __tn.addEventListener('click', () => {
      if (window.NativeBridge && window.NativeBridge.testNotification) {
        window.NativeBridge.testNotification();
      } else {
        toast('当前版本不支持测试通知');
      }
    });

    const __dg = document.getElementById('btn-diag');
    if (__dg) __dg.addEventListener('click', openDiag);

    safeBind('#btn-cg-gallery', 'click', openCGGallery);

    safeBind('#btn-clear', 'click', () => {
      if (confirm('清空所有人物的对话记录？（角色设定与长期记忆会保留）')) {
        Store.clearAll();
        renderHome();
        toast('对话已清空');
      }
    });

    safeBind('#btn-reset-all', 'click', () => {
      if (confirm('重置全部数据？聊天、记忆、亲密度、自定义 CG 都会清空，回到第一次打开的状态。')) {
        try { localStorage.clear(); } catch (e) {}
        location.reload();
      }
    });

    safeBind('#modal-close', 'click', () => { el.modal.hidden = true; });
    el.modal.addEventListener('click', (e) => { if (e.target === el.modal) el.modal.hidden = true; });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (Store.ensureDay()) {
        renderHome();
        toast('新的一天。');
      }
      pullProactive();
      syncContext();
      if (el.home.classList.contains("active")) renderHome();
      if (el.chat.classList.contains('active')) {
        const n = new Date();
        el.chatStatus.textContent = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0') + ' · ' + (AI.configured() ? '后台生成' : '本地对话');
        updateNote();
      }
    });
  }


  document.addEventListener('persona-library-changed', syncContext);

  /* ================= 首次引导 ================= */
  const PREF_ITEMS = [
    ['Load 最喜欢的一本书', '《局外人》'],
    ['Load 最喜欢的一种动物', '狗'],
    ['Load 最喜欢的食物', '意大利面'],
    ['Load 最喜欢的水果', '苹果'],
    ['Load 无聊时会做什么', '编织'],
    ['Load 喜欢的运动', '羽毛球'],
    ['Load 喜欢的天气', '阴天'],
    ['Load 最不擅长的事', '画画'],
    ['Load 如果有一个愿望', '来到你的身边'],
    ['Load 的全名是', 'Load']
  ];

  let obAI = false;

  function startOnboarding() {
    const prof = Store.profile();
    const nm = prof.names || {};
    const prefs = (prof.prefs && prof.prefs.length === 10) ? prof.prefs : PREF_ITEMS.map(x => x[1]);

    $('#ob-name-load').value = nm.load || '';
    $('#ob-name-zuo').value = nm.zuo || '';
    $('#ob-name-lin').value = nm.lin || '';

    const box = $('#ob-prefs');
    box.innerHTML = PREF_ITEMS.map((it, i) =>
      '<label class="ob-label">' + it[0] + '</label>' +
      '<input class="ob-input" data-pref="' + i + '" value="' + String(prefs[i] || '').replace(/"/g, '&quot;') + '" />'
    ).join('');

    obAI = !!prof.ai;
    if (prof.key) { $('#ob-key').value = prof.key; }
    syncOB();

    show($('#screen-onboard'));
    $('#ob-step1').hidden = false;
    $('#ob-step2').hidden = true;
    $('#ob-step3').hidden = true;
  }

  function syncOB() {
    $('#ob-key-box').hidden = !obAI;
    $('#ob-ai-on').classList.toggle('active', obAI);
    $('#ob-ai-off').classList.toggle('active', !obAI);
  }

  function collectOB() {
    const names = {
      load: ($('#ob-name-load').value || '').trim() || '你',
      zuo: ($('#ob-name-zuo').value || '').trim() || '你',
      lin: ($('#ob-name-lin').value || '').trim() || '川野'
    };
    const prefs = Array.from(document.querySelectorAll('#ob-prefs [data-pref]'))
      .sort((a, b) => Number(a.dataset.pref) - Number(b.dataset.pref))
      .map(el => el.value.trim() || PREF_ITEMS[Number(el.dataset.pref)][1]);
    const key = obAI ? ($('#ob-key').value || '').trim() : '';
    return { names: names, prefs: prefs, ai: obAI, key: key };
  }

  function finishOnboarding() {
    const data = collectOB();
    const prof = Store.profile();
    prof.onboarded = true;
    prof.names = data.names;
    prof.prefs = data.prefs;
    prof.ai = data.ai;
    prof.key = data.key;
    prof.route = '囚禁线';
    Store.saveSettings({ profile: prof, key: data.key });

    window.PLAYER.names = data.names;
    ['load', 'zuo', 'lin'].forEach(cid => { if (C[cid]) C[cid].callUser = data.names[cid]; });

    document.getElementById('screen-onboard').classList.remove('active');
    show(el.home);
    renderHome();
    if (window.IOSBridge) { bind(); inputWatcher(); } // iOS: finish first-run event initialization
    toast(data.ai ? '已接入 AI' : '本地模式');
  }

  function bindOnboarding() {
    safeBind('#ob-next1', 'click', () => {
      $('#ob-step1').hidden = true;
      $('#ob-step2').hidden = false;
    });
    safeBind('#ob-back2', 'click', () => {
      $('#ob-step1').hidden = false;
      $('#ob-step2').hidden = true;
    });
    safeBind('#ob-next2', 'click', () => {
      $('#ob-step2').hidden = true;
      $('#ob-step3').hidden = false;
    });
    safeBind('#ob-back3', 'click', () => {
      $('#ob-step2').hidden = false;
      $('#ob-step3').hidden = true;
    });
    safeBind('#ob-ai-on', 'click', () => { obAI = true; syncOB(); });
    safeBind('#ob-ai-off', 'click', () => { obAI = false; syncOB(); });
    safeBind('#ob-test', 'click', async () => {
      const key = ($('#ob-key').value || '').trim();
      if (!key) { $('#ob-key-note').textContent = '先填一个 key。'; return; }
      $('#ob-key-note').textContent = '测试中…';
      Store.saveSettings({ key: key });
      const ok = await AI.test();
      $('#ob-key-note').textContent = ok ? '连接正常。' : '连不上，检查 key 或网络。';
    });
    safeBind('#ob-done', 'click', finishOnboarding);
  }

  function inputWatcher() {
    setInterval(() => {
      try {
        if (!current) return;
        if (lineTyping || lineQueue.length || advancing) return;
        if (el.chat.classList.contains('active') === false) return;
        if (el.composer.style.display === 'none') setInputVisible(true);
      } catch (e) {}
    }, 900);
  }

  function boot() {
    bindOnboarding();
    if (location.hash === '#t2') {
      Store.saveSettings({ profile: { onboarded: true, names: { load: 'Lily', zuo: '川野', lin: '川野' }, prefs: [], ai: false, key: '' } });
      setTimeout(() => {
        const log = [];
        try {
          const card = document.querySelector('#cards .card');
          log.push('card=' + !!card);
          if (card) card.click();
          const btn = document.querySelector('#place-list .place-btn');
          log.push('placeBtn=' + !!btn + '|text=' + (btn ? btn.textContent.trim().slice(0, 8) : ''));
          if (btn) btn.click();
        } catch (e) {
          log.push('ERR:' + e.message);
        }
        setTimeout(() => {
          log.push('chatActive=' + document.getElementById('screen-chat').className);
          log.push('homeActive=' + document.getElementById('screen-home').className);
          log.push('chatName=' + (document.getElementById('chat-name') || {}).textContent);
          log.push('status=' + (document.getElementById('chat-status') || {}).textContent);
          document.title = 'T2|' + log.join(' || ');
        }, 600);
      }, 1500);
    }
    if (location.hash === '#uitest') {
      Store.saveSettings({ profile: { onboarded: true, names: { load: 'Lily', zuo: '川野', lin: '川野' }, prefs: [], ai: false, key: '' } });
      setTimeout(() => {
        const rows = [];
        try {
          // 服装：每个地点
          for (const cid of ['load', 'zuo', 'lin']) {
            for (const pl of (World.placesOf(cid) || [])) {
              rows.push('OUTFIT | ' + cid + ' | ' + pl.id + ' | ' + outfitForPlace(cid, pl.id));
            }
          }
          // 导航意图
          const navCases = ['我们去天台吧', '带我去酒吧', '我们去画室吧', '我们去看海吧', '你去哪了'];
          for (const cid of ['load', 'zuo', 'lin']) {
            for (const t of navCases) {
              const hit = navIntent(cid, t);
              rows.push('NAV | ' + cid + ' | ' + t + ' | ' + (hit ? hit.id : '-'));
            }
          }
          // 表情：每套立绘 10 情绪的去重数量
          for (const cid of ['load', 'zuo', 'lin']) {
            const sets = Object.keys(A.chars).filter(k => k.indexOf(cid) === 0);
            for (const set of sets) {
              const seen = new Set();
              const keySet = new Set();
              for (const emo of ['neutral', 'smile', 'happy', 'shy', 'sad', 'angry', 'worried', 'surprised', 'thinking', 'loving']) {
                const k = resolveKey(set, cid, emo);
                const src = spritePath(cid, k) || '';
                seen.add(src.split('/').pop() || '');
                keySet.add(k);
              }
              rows.push('EXPR | ' + cid + ' | ' + set + ' | ' + seen.size + '/10 | ' + Array.from(keySet).join(','));
            }
          }
        } catch (e) {
          rows.push('ERR | ' + e.message);
        }
        const pre = document.createElement('pre');
        pre.id = 'ui-out';
        pre.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#000;color:#0f0;font:8px/1.2 monospace;padding:3px;white-space:pre-wrap;';
        pre.textContent = 'UISTART\n' + rows.join('\n') + '\nUIEND';
        document.body.appendChild(pre);
      }, 800);
    }

    if (location.hash === '#exprtest') {
      Store.saveSettings({ profile: { onboarded: true, names: { load: 'Lily', zuo: '川野', lin: '川野' }, prefs: [], ai: false, key: '' } });
      const rows = [];
      const EMOS = ['neutral', 'smile', 'happy', 'shy', 'sad', 'angry', 'worried', 'surprised', 'thinking', 'loving'];
      setTimeout(async () => {
        try {
          for (const cid of ['load', 'zuo', 'lin']) {
            openChat(cid, World.currentPlace(cid).id);
            await new Promise(r => setTimeout(r, 400));
            for (const emo of EMOS) {
              setEmotion(cid, emo, false);
              await new Promise(r => setTimeout(r, 140));
              const src = (el.sprite.getAttribute('src') || '').split('/').slice(-2).join('/');
              const dot = document.getElementById('earring');
              const cs = dot ? getComputedStyle(dot) : null;
              rows.push([cid, emo, src, cs ? cs.display : '-', cs ? cs.left : '-', cs ? cs.top : '-'].join(' | '));
            }
          }
          const pre = document.createElement('pre');
          pre.id = 'expr-out';
          pre.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#000;color:#0f0;font:9px/1.25 monospace;padding:4px;max-width:100%;';
          pre.textContent = 'EXPRSTART\n' + rows.join('\n') + '\nEXPREND';
          document.body.appendChild(pre);
        } catch (e) {
          const pre = document.createElement('pre');
          pre.id = 'expr-out';
          pre.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:#000;color:#0f0;font:9px/1.25 monospace;padding:4px;max-width:100%;';
          pre.textContent = 'EXPRERR|' + e.message;
          document.body.appendChild(pre);
        }
      }, 700);
    }

    if (location.hash === '#flowtest2') {
      Store.saveSettings({ profile: { onboarded: true, names: { load: 'Lily', zuo: '川野', lin: '川野' }, prefs: [], ai: false, key: '' } });
      setTimeout(() => {
        try {
          openChat('zuo', World.currentPlace('zuo').id);
          setInterval(() => { try { nextLine(); } catch (e) {} }, 500);
          setTimeout(() => { runIntervention('zuo'); }, 600);
          const t = setInterval(() => {
            const chips = Array.prototype.slice.call(document.querySelectorAll('#chips .chip'));
            const go = chips.find(c => c.textContent.indexOf('跟 Load 走') >= 0);
            if (go) { go.click(); clearInterval(t); }
          }, 350);
          setTimeout(() => {
            document.title = 'FLOW|' + (document.getElementById('chat-name') || {}).textContent + '|' + (document.getElementById('screen-chat') || {}).className;
          }, 12000);
        } catch (e) { document.title = 'FLOW_ERR|' + e.message; }
      }, 700);
    }
    const TEST_HASHES = ['#escorttest', '#extratest', '#permtest', '#eargrid', '#shot=', '#cg=', '#cg', '#zoom=', '#duo=', '#uitest', '#exprtest', '#flowtest2', '#t1'];
    if (TEST_HASHES.some(h => location.hash.indexOf(h) === 0) && !Store.profile().onboarded) {
      Store.saveSettings({ profile: { onboarded: true, names: { load: 'Lily', zuo: '川野', lin: '川野' }, prefs: [], ai: false, key: '' } });
    }
    if (location.hash === '#escorttest') {
      setTimeout(() => {
        try {
          openChat('zuo', World.currentPlace('zuo').id);
          setTimeout(() => { send('带我去天台吧'); }, 1200);
        } catch (e) {}
      }, 500);
    }
    if (location.hash === '#extratest') {
      setTimeout(() => {
        try {
          openChat('load', World.currentPlace('load').id);
          setTimeout(() => {
            const chips = Array.prototype.slice.call(document.querySelectorAll('#chips .chip'));
            const b = chips.find(c => c.textContent.indexOf('主动') >= 0);
            if (b) b.click();
          }, 1500);
        } catch (e) {}
      }, 500);
    }
    if (location.hash === '#permtest') {
      setTimeout(() => {
        try {
          openSettings();
          setTimeout(() => {
            const b = document.getElementById('btn-perm');
            if (b) b.click();
            setTimeout(() => {
              const st = document.getElementById('perm-status');
              document.title = 'PERM|' + (st ? st.textContent : 'no-status');
            }, 400);
          }, 500);
        } catch (e) { document.title = 'PERM_ERR|' + e.message; }
      }, 600);
    }
    if (location.hash === '#t1') {
      Store.saveSettings({ profile: { onboarded: true, names: { load: 'Lily', zuo: '川野', lin: '川野' }, prefs: [], ai: false, key: '' } });
      setTimeout(() => {
        const out = {};
        try {
          const c = document.querySelector('#cards .card');
          out.card = !!c;
          if (c) c.click();
          const m = document.getElementById('place-modal');
          out.modalHidden = m ? m.hidden : 'na';
          out.listCount = document.querySelectorAll('#place-list .place-btn').length;
          out.homeActive = document.getElementById('screen-home').className;
        } catch (e) {
          out.err = e.message;
        }
        document.title = 'T1|' + JSON.stringify(out);
      }, 1600);
    }
    let prof = Store.profile();

    if (window.__LEGACY_MODE__ && window.__LEGACY_PROFILE__ && !prof.onboarded) {
      Object.assign(prof, window.__LEGACY_PROFILE__);
      Store.saveSettings({ profile: prof });
      if (window.__LEGACY_PROFILE__.key) Store.saveSettings({ key: window.__LEGACY_PROFILE__.key });
    }
    if (window.__LEGACY_MODE__ && window.__LEGACY_PROFILE__ && window.__LEGACY_PROFILE__.key) {
      const cur = Store.settings();
      if (!cur.key) { Store.saveSettings({ key: window.__LEGACY_PROFILE__.key }); }
    }
    if (!prof.onboarded) { startOnboarding(); if (location.hash === '#skiponboard') { setTimeout(finishOnboarding, 300); } return; }
    if (prof.names) window.PLAYER.names = prof.names;
    Store.ensureDay();
    bind();
    inputWatcher();
    setTimeout(pullProactive, 1500);
    setTimeout(syncContext, 2200);
    renderHome();
    show(el.home);

    window.__backHandler = function () {
      if (el.modal && !el.modal.hidden) { el.modal.hidden = true; return true; }
      if (el.chat.classList.contains('active') || el.settings.classList.contains('active')) {
        renderHome();
        show(el.home);
        return true;
      }
      return false;
    };

    if (location.hash === '#obtest') {
      setTimeout(() => {
        try {
          document.getElementById('ob-next1').click();
          document.getElementById('ob-next2').click();
          document.getElementById('ob-ai-off').click();
          document.getElementById('ob-done').click();
          document.title = 'OB|home=' + document.getElementById('screen-home').className + '|onboard=' + document.getElementById('screen-onboard').className;
        } catch (e) { document.title = 'OB_ERR|' + e.message; }
      }, 800);
    }
    if (location.hash === '#clicktest') {
      setTimeout(() => {
        try {
          const card = document.querySelector('#cards .card');
          if (card) card.click();
          const pm = document.getElementById('place-modal');
          document.title = 'CLICK|card=' + (card ? 'yes' : 'no') + '|modalHidden=' + (pm ? pm.hidden : 'na') + '|err=' + (window.__lastError || '');
        } catch (e) { document.title = 'CLICK_ERR|' + e.message; }
      }, 1500);
    }
    const sm = location.hash.match(/^#shot=(load|zuo|lin)$/);
    if (sm) { try { openChat(sm[1], World.currentPlace(sm[1]).id); } catch (e) {} }
    const m = location.hash.match(/^#chat=(load|zuo|lin)(?:\/([a-z_]+))?$/);
    if (m) openChat(m[1], m[2] || 'home');
    const pm = location.hash.match(/^#place=(load|zuo|lin)$/);
    if (pm) openPlacePicker(pm[1]);
    window.__dailyOpenSettings=openSettings;
    if (location.hash === '#settings') openSettings();
    const zm = location.hash.match(/^#zoom=(load|zuo|lin)$/);
    if (zm) { openChat(zm[1], World.currentPlace(zm[1]).id); setTimeout(() => setDistance('loving', '靠近你'), 3500); }
    const cm = location.hash.match(/^#cg=(load|zuo|lin)$/);
    if (cm) { openChat(cm[1], World.currentPlace(cm[1]).id); setTimeout(() => showCG(cm[1]), 900); }
    const dm = location.hash.match(/^#duo=(zuo|lin)$/);
    if (dm) {
      openChat(dm[1], World.currentPlace(dm[1]).id);
      setTimeout(() => runIntervention(dm[1]), 1500);
    }
  }


  function showFatal(msg) {
    try {
      let box = document.getElementById('fatal-box');
      if (!box) {
        box = document.createElement('div');
        box.id = 'fatal-box';
        box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b0912;color:#e8e2f6;' +
          'padding:28px 22px;font:14px/1.9 system-ui,-apple-system,sans-serif;overflow:auto;';
        document.body.appendChild(box);
      }
      box.innerHTML = '<div style="font-size:12px;letter-spacing:3px;color:#b49cff">EMPTY BOX</div>' +
        '<h2 style="margin:10px 0 8px;font-size:22px">页面没能正常启动</h2>' +
        '<p style="color:#a8a0be;margin:0 0 16px">' + String(msg || '未知错误') + '</p>' +
        '<p style="color:#a8a0be;margin:0 0 10px">可以试试：</p>' +
        '<ol style="color:#cfc8e6;padding-left:20px;margin:0 0 18px">' +
        '<li>点“重新加载”重试当前页面</li>' +
        '<li>检查设备剩余空间和网络，不要卸载或清空存档</li>' +
        '<li>仍不行请保留错误截图，便于定位问题</li></ol>' +
        '<button onclick="location.reload()" style="padding:12px 22px;border:0;border-radius:12px;' +
        'background:#7b5cff;color:#fff;font-size:15px">重新加载</button>';
    } catch (e) {}
  }

  window.addEventListener('error', function (e) {
    if (e && e.message) showFatal('脚本错误：' + e.message);
  });
  window.addEventListener('unhandledrejection', function (e) {
    const r = e && e.reason;
    showFatal('运行错误：' + (r && r.message ? r.message : r));
  });

  document.addEventListener('DOMContentLoaded', function () {
    try {
      boot();
    } catch (e) {
      showFatal(e && e.message ? e.message : String(e));
      return;
    }
    setTimeout(function () {
      const active = document.querySelector('.screen.active');
      if (!active) showFatal('初始化超时（界面没有显示出来）');
    }, 4000);
  });

})();

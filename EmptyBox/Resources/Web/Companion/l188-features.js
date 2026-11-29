/* Incremental L 1.8.8 features. Canonical storage and native services stay shared. */
(() => {
  'use strict';
  const F=window.CompanionFeatures;if(!F||window.L188Features)return;
  const $=id=>document.getElementById(id),KEY='eb_l188_v1';
  const names={load:'Load',zj:'左见',lc:'林创'},map={load:'load',zj:'zuo',lc:'lin'};
  const fields=[['bday','生日'],['fruit','喜欢的水果'],['animal','喜欢的动物'],['sport','喜欢的运动'],['weak','不擅长的事'],['weather','喜欢的天气'],['boring','无聊时喜欢'],['food','喜欢的食物'],['wish','愿望'],['love','喜欢的事']];
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}');}catch(_){return {};}};
  const config=(cid=F.state.current||'load')=>read().characters?.[cid]||{};
  function update(change){const data=read();change(data);localStorage.setItem(KEY,JSON.stringify(data));return data;}
  function setConfig(cid,patch){return update(x=>{x.characters||={};x.characters[cid]={...x.characters[cid],...patch};});}
  function parameters(cid){const n=Number(config(cid).level);return n>=1&&n<=10?{max_tokens:80+(n-1)*70,temperature:0.58+(n-1)*0.058}:{max_tokens:650,temperature:0.85};}
  function context(cid,base,history){
    const c=config(cid),profile=fields.filter(([k])=>c.profile?.[k]).map(([k,label])=>label+'：'+c.profile[k]).join('\n');
    const stickers=(read().stickers||[]).map(s=>s.tag).join('、');
    const text=history.filter(x=>x.role==='user').at(-1)?.text||'',lore=(c.lore||[]).filter(x=>x.keywords.some(k=>text.includes(k))).slice(0,2).map(x=>x.text).join('\n');
    return (c.personaFull?.trim()||base)+(c.personaExtra?'\n【补充设定】\n'+c.personaExtra:'')+(profile?'\n【角色档案】\n'+profile:'')+(lore?'\n【关键词记忆】\n'+lore:'')+(stickers?'\n可在句末用 <s:标签> 发送一个表情，标签：'+stickers:'');
  }
  let modalRole='load',previousFocus=null,activeMessage=null,catalog=[],galleryIndex=0;
  const panel=document.createElement('section');panel.id='l188Panel';panel.className='l188-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','l188Title');
  panel.innerHTML='<header><h2 id="l188Title">聊天工具</h2><button id="l188Close" aria-label="关闭聊天工具">×</button></header><div id="l188Content"></div><p id="l188Status" role="status" aria-live="polite"></p>';
  document.body.append(panel);
  function node(tag,text,attrs={}){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n;}
  function button(text,id,fn){const b=node('button',text,{type:'button',id});b.onclick=()=>Promise.resolve().then(fn).catch(error);return b;}
  function error(e){$('l188Status').textContent=e.message||String(e);F.toast(e.message||String(e));}
  function open(title){if(panel.hidden)previousFocus=document.activeElement;panel.hidden=false;$('l188Title').textContent=title;$('l188Content').replaceChildren();$('l188Status').textContent='';$('l188Close').focus();return $('l188Content');}
  function close(){panel.hidden=true;activeMessage=null;previousFocus?.focus?.();}
  $('l188Close').onclick=close;
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();close();return;}
    if(e.key!=='Tab')return;
    const all=[...panel.querySelectorAll('button,input,textarea,select,a[href]')].filter(x=>!x.disabled&&!x.hidden&&x.getClientRects().length),i=all.indexOf(document.activeElement);
    if(!all.length)return;
    if(e.shiftKey&&i<=0){e.preventDefault();all.at(-1).focus();}else if(!e.shiftKey&&i===all.length-1){e.preventDefault();all[0].focus();}
  });
  function input(container,label,id,value='',type='text'){
    const box=node('label',label),field=node(type==='textarea'?'textarea':'input',undefined,{id});
    if(type!=='textarea')field.type=type;field.value=value;box.append(field);container.append(box);return field;
  }
  function menu(){
    modalRole=F.state.current||'load';const box=open(names[modalRole]+' · 聊天工具');
    const select=node('select',undefined,{id:'l188Character','aria-label':'选择角色'});
    for(const[cid,name]of Object.entries(names)){const o=node('option',name,{value:cid});select.append(o);}select.value=modalRole;
    select.onchange=()=>{F.openChat(select.value);menu();};box.append(select);
    const actions=[['搜索聊天','l188Search',search],['读信 / 写信','l188Letters',letters],['人格与档案','l188Persona',persona],['表情包','l188Stickers',stickers],['CG 相册','l188Gallery',()=>gallery(0)],['L 原版曲目','l188Music',music],['备份 / 导入','l188Backup',backup],['语音与识别','l188Voice',voice]];
    for(const[t,id,fn]of actions)box.append(button(t,id,fn));
    box.append(node('p','长按消息可复制、编辑、撤回或重答，已有功能与历史记录保持不变。'));
  }
  const tools=button('更多','l188Tools',menu);tools.setAttribute('aria-label','聊天工具');tools.className='iconbtn';$('memoryBtn').parentElement.append(tools);
  const homeTools=button('聊天工具','l188HomeTools',menu);homeTools.className='sleep-entry';$('screen-home').append(homeTools);
  function search(){
    const box=open('搜索聊天'),field=input(box,'搜索原话','l188Query'),list=node('div',undefined,{id:'l188Results'});box.append(list);
    field.oninput=()=>{
      list.replaceChildren();const q=field.value.trim();if(!q)return;
      const hits=(F.state.chats[modalRole]||[]).map((m,i)=>({m,i})).filter(x=>String(x.m.text||'').includes(q)).slice(-60).reverse();
      if(!hits.length){list.append(node('p','没有匹配的聊天，换个词试试。'));return;}
      for(const{m,i}of hits){const b=button((m.role==='user'?'我':names[modalRole])+' · '+new Date(m.ts||0).toLocaleString()+'\n'+m.text.slice(0,120),'l188Hit'+i,()=>{
        close();F.openChat(modalRole);const row=$('messages').querySelector('[data-message-index="'+i+'"]');row?.scrollIntoView({block:'center'});row?.classList.add('l188-highlight');setTimeout(()=>row?.classList.remove('l188-highlight'),1800);
      });list.append(b);}
    };field.focus();
  }
  function mutate(original,replacement){
    F.state.chats[modalRole]=IOSCompanion.mutateMessage(modalRole,original,replacement);F.renderMessages();
  }
  function actions(index){
    if(F.state.busy)return F.toast('等当前回复完成后再操作');
    modalRole=F.state.current;const original=F.state.chats[modalRole]?.[index];if(!original)return;
    const box=open('消息操作');activeMessage={...original};box.append(node('p',original.text||'[图片]'));
    box.append(button('复制','l188Copy',async()=>{close();await IOSCompanion.request('clipboard',{text:original.text||''});}));
    if(original.role==='user')box.append(button('编辑','l188Edit',()=>edit(original)));
    box.append(button('撤回','l188Delete',()=>{const confirm=open('撤回这条消息？');confirm.append(node('p','只撤回选中的消息，其他角色与后续消息不变。'));confirm.append(button('确认撤回','l188ConfirmDelete',()=>{mutate(original,null);close();}));}));
    if(original.role==='assistant'&&index===F.state.chats[modalRole].length-1)box.append(button('重新回答','l188Regenerate',()=>regenerate(original,index)));
  }
  function edit(original){const box=open('编辑消息'),field=input(box,'内容','l188EditText',original.text,'textarea');box.append(button('保存修改','l188SaveEdit',()=>{
    const text=field.value.trim();if(!text)throw new Error('内容不能为空');if(F.state.busy)throw new Error('当前正在回复，请稍后重试');mutate(original,{...original,text});close();
  }));field.focus();}
  async function regenerate(original,index){
    if(F.state.busy)throw new Error('当前正在回复');const cid=modalRole,before=F.state.chats[cid].slice(0,index);
    if(!before.some(m=>m.role==='user'))throw new Error('没有可以重新回答的用户消息');
    F.state.busy=true;$('send').disabled=true;$('l188Status').textContent='正在重新回答，原回复会保留到成功为止。';
    try{const text=await F.askAI(cid,before);F.state.chats[cid]=IOSCompanion.mutateMessage(cid,original,{...original,text,editedAt:Date.now()});F.renderMessages();close();}
    finally{F.state.busy=false;$('send').disabled=false;}
  }
  function decorateMessages(){
    const history=F.state.chats[F.state.current]||[],stickers=read().stickers||[];
    $('messages').querySelectorAll('[data-message-index]').forEach(row=>{
      const m=history[Number(row.dataset.messageIndex)];if(!m)return;const match=String(m.text||'').match(/<s:([^>]+)>/);
      if(match){const s=stickers.find(s=>s.tag===match[1]);row.querySelectorAll('.line').forEach(n=>{n.textContent=n.textContent.replace(/<s:[^>]+>/g,'');});if(s&&!row.querySelector('.l188-sticker'))row.querySelector('.bubble').append(node('img',undefined,{src:s.url,alt:s.tag,class:'l188-sticker'}));}
    });
  }
  let press=null,startPoint=null;
  $('messages').addEventListener('pointerdown',e=>{const row=e.target.closest('[data-message-index]');if(!row)return;startPoint={x:e.clientX,y:e.clientY};press=setTimeout(()=>actions(Number(row.dataset.messageIndex)),450);});
  for(const name of ['pointerup','pointercancel'])$('messages').addEventListener(name,()=>clearTimeout(press));
  $('messages').addEventListener('pointermove',e=>{if(startPoint&&Math.hypot(e.clientX-startPoint.x,e.clientY-startPoint.y)>8)clearTimeout(press);});
  $('messages').addEventListener('contextmenu',e=>{const row=e.target.closest('[data-message-index]');if(row){e.preventDefault();actions(Number(row.dataset.messageIndex));}});
  // Animation creates rows without indices; attach indices after each completed send.
  new MutationObserver(()=>{if(F.state.busy)return;const rows=[...$('messages').querySelectorAll('.msg')],history=F.state.chats[F.state.current]||[];if(rows.length===history.length)rows.forEach((r,i)=>r.dataset.messageIndex=i);decorateMessages();}).observe($('messages'),{childList:true});
  async function requestText(cid,instruction,max=500){
    if(!F.state.profile.apiKey)throw new Error('请先在现有设置中填写 API Key');
    const history=(F.state.chats[cid]||[]).slice(-10).map(m=>({role:m.role,content:String(m.text||'').slice(0,1600)}));
    const res=await fetch(F.endpoint(F.state.profile.baseUrl),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+F.state.profile.apiKey},body:JSON.stringify({model:F.state.profile.model,messages:[{role:'system',content:context(cid,F.systemPrompt(cid),history)},...history,{role:'user',content:instruction}],temperature:0.85,max_tokens:max})});
    const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error('HTTP '+res.status+'：'+(data.error?.message||'请求失败，请检查连接与账户'));
    const text=String(data.choices?.[0]?.message?.content||'').trim();if(!text)throw new Error('服务没有返回内容');return text.replace(/\[emotion:[^\]]+\]|\[action:[^\]]+\]|<e:[^>]+>|<s:[^>]+>/g,'').trim();
  }
  function letters(){const c=config(modalRole),box=open('来自 '+names[modalRole]+' 的信');box.append(node('p',c.letter?.text||'还没有信，点击写一封。',{id:'l188LetterBody',class:'l188-letter'}));box.append(button('写一封','l188WriteLetter',()=>makeLetter(modalRole,true)));if(c.letter?.ts)box.append(node('small',new Date(c.letter.ts).toLocaleString()));}
  const letterBusy=new Set();
  async function makeLetter(cid,manual=false){
    if(letterBusy.has(cid))throw new Error('正在写信，请稍候');letterBusy.add(cid);if(manual)$('l188Status').textContent='正在写信……';
    try{const text=await requestText(cid,'根据最近真实聊天，写一封250字以内的信，第一人称，不要标题、落款、标签或提问。');setConfig(cid,{letter:{text,ts:Date.now()}});if(manual)letters();return text;}
    finally{letterBusy.delete(cid);}
  }
  function persona(){
    const c=config(modalRole),box=open(names[modalRole]+' · 人格与档案');
    input(box,'完整人格（留空保留现有人格）','l188Full',c.personaFull||'','textarea');input(box,'补充人格','l188Extra',c.personaExtra||'','textarea');
    const level=input(box,'说话分量 1–10','l188Level',c.level||5,'range');level.min='1';level.max='10';level.step='1';const count=node('output',level.value,{id:'l188LevelValue'});level.after(count);level.oninput=()=>count.textContent=level.value;
    input(box,'图片模型（留空保留现有配置）','l188Vision',c.visionModel||'');
    for(const[k,label]of fields)input(box,label,'l188Profile-'+k,c.profile?.[k]||'');
    input(box,'关键词记忆：每行 关键词1,关键词2 | 记忆内容','l188Lore',(c.lore||[]).map(x=>x.keywords.join(',')+' | '+x.text).join('\n'),'textarea');
    if(modalRole==='load')box.append(button('载入 APK 的 L 人格到编辑框','l188Preset',()=>{const p=window.L188Preset;if(!p)throw new Error('随包人格资源缺失，请重新安装');$('l188Full').value=p.persona;$('l188Extra').value=p.memory;F.toast('仅载入编辑框，保存后才生效');}));
    box.append(button('保存','l188SavePersona',()=>{
      const lore=$('l188Lore').value.split('\n').map(x=>x.trim()).filter(Boolean).map(line=>{const at=line.indexOf('|');if(at<1||!line.slice(at+1).trim())throw new Error('关键词记忆格式应为 关键词 | 内容');return {keywords:line.slice(0,at).split(/[,，]/).map(s=>s.trim()).filter(Boolean),text:line.slice(at+1).trim()};});
      setConfig(modalRole,{personaFull:$('l188Full').value.trim(),personaExtra:$('l188Extra').value.trim(),level:Number(level.value),visionModel:$('l188Vision').value.trim(),profile:Object.fromEntries(fields.map(([k])=>[k,$('l188Profile-'+k).value.trim()])),lore});close();
    }));
  }
  function stickers(){
    const box=open('标签表情包');input(box,'情绪标签','l188StickerTag');const file=node('input',undefined,{id:'l188StickerFile',type:'file',accept:'image/*'});box.append(file);
    file.onchange=async()=>{try{const tag=$('l188StickerTag').value.trim(),f=file.files?.[0];if(!f)return;if(!tag||/[<>]/.test(tag))throw new Error('请先填写不含尖括号的标签');const url=await F.compressImage(f,240,0.82);update(x=>{x.stickers||=[];if(x.stickers.length>=24)throw new Error('最多24张，请先删除不用的表情');x.stickers.push({id:crypto.randomUUID(),tag,url});});stickers();}catch(e){error(e);}finally{file.value='';}};
    for(const s of read().stickers||[]){const item=node('div',undefined,{class:'l188-sticker-item'});item.append(node('img',undefined,{src:s.url,alt:s.tag,class:'l188-sticker'}),node('span',s.tag));item.append(button('发送','l188Send-'+s.id,()=>{close();F.openChat(modalRole);F.state.pendingImage=s.url;$('input').value='（表情：'+s.tag+'）';return F.send();}));item.append(button('删除','l188Remove-'+s.id,()=>{const c=open('删除表情？');c.append(button('确认删除','l188ConfirmSticker',()=>{update(x=>x.stickers=x.stickers.filter(x=>x.id!==s.id));stickers();}));}));box.append(item);}
    if(!(read().stickers||[]).length)box.append(node('p','还没有表情，填写标签后选择图片。'));
  }
  async function ensureCatalog(){if(!catalog.length){if(!Array.isArray(window.L188Catalog))throw new Error('随包媒体目录缺失，请重新安装');catalog=window.L188Catalog;}return catalog;}
  function customCG(){return IOSCompanion.readCanonical().customCG?.[map[modalRole]]||[];}
  async function gallery(index){
    const resources=(await ensureCatalog()).filter(x=>x.path.endsWith('.jpg')),all=[...(modalRole==='load'?resources.map(x=>({url:x.ios_path,name:x.path.split('/').at(-1)})):[]),...customCG().map((url,i)=>({url,name:'自定义 '+(i+1),custom:true}))];
    galleryIndex=all.length?(index+all.length)%all.length:0;const box=open('CG 相册 · '+names[modalRole]);
    if(all.length){const item=all[galleryIndex];box.append(node('img',undefined,{id:'l188CGImage',src:item.url,alt:item.name,class:'l188-cg'}),node('p',(galleryIndex+1)+' / '+all.length+' · '+item.name));box.append(button('上一张','l188PrevCG',()=>gallery(galleryIndex-1)),button('下一张','l188NextCG',()=>gallery(galleryIndex+1)));if(item.custom)box.append(button('删除自定义图片','l188DeleteCG',()=>{const c=open('删除这张自定义图片？');c.append(button('确认删除','l188ConfirmCG',()=>{IOSCompanion.updateCanonical(root=>{const cid=map[modalRole];root.customCG[cid]=root.customCG[cid].filter(u=>u!==item.url);});return gallery(0);}));}));}
    else box.append(node('p','此角色还没有自定义图片，可从下面导入。'));
    const file=node('input',undefined,{id:'l188CGFile',type:'file',accept:'image/*'});box.append(file);file.onchange=async()=>{try{if(!file.files?.[0])return;const url=await F.compressImage(file.files[0],1400,0.85);IOSCompanion.updateCanonical(root=>{root.customCG||={};(root.customCG[map[modalRole]]||=[]).push(url);});await gallery(all.length);}catch(e){error(e);}};
  }
  async function music(){const box=open('L 原版曲目'),audio=$('bgm');for(const x of(await ensureCatalog()).filter(x=>x.path.endsWith('.mp3'))){const name=x.path.split('/').at(-1);box.append(button(name,'l188Track-'+name,async()=>{F.stopVoice();audio.pause();audio.src=x.ios_path;audio.loop=true;audio.volume=F.state.profile.bgmVolume||0.35;await audio.play();$('l188Status').textContent='正在播放 '+name;}));}box.append(button('停止','l188MusicStop',()=>audio.pause()));}
  function redact(value){if(Array.isArray(value))return value.map(redact);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k])=>!/(?:key$|secret|authorization|password|credential|^token$)/i.test(k)).map(([k,v])=>[k,redact(v)]));return value;}
  function backupPack(){return {app:'EmptyBox-iOS-L188',version:1,exportedAt:new Date().toISOString(),credentials:'EXCLUDED',data:redact(IOSCompanion.readCanonical())};}
  async function importPack(pack){
    const isL=pack?.app==='EmptyBox-L'&&pack.state&&Array.isArray(pack.state.h),isIOS=pack?.app==='EmptyBox-iOS-L188'&&pack.version===1&&pack.data?.chats;
    if(!isL&&!isIOS)throw new Error('不是支持的备份格式，存档未修改');
    const source=isL?{chats:{load:pack.state.h.filter(m=>m.w==='me'||m.w==='L').map(m=>({role:m.w==='me'?'user':'char',text:String(m.t||''),ts:Number(m.ts)||0,image:m.img,st:m.st}))},memories:{load:(pack.state.memos||[]).filter(m=>typeof m.t==='string').map(m=>({t:m.t,ts:m.ts||0,auto:true}))}}:redact(pack.data);
    for(const[cid,list]of Object.entries(source.chats)){if(!['load','zuo','lin'].includes(cid)||!Array.isArray(list)||list.some(m=>!['user','char','assistant'].includes(m.role)||typeof m.text!=='string'||!Number.isFinite(m.ts)))throw new Error('聊天数据无效，存档未修改');}
    IOSCompanion.updateCanonical(root=>{root.chats||={};root.memories||={};for(const[cid,list]of Object.entries(source.chats)){const unique=new Map();for(const m of [...root.chats[cid]||[],...list]){const v={...m,role:m.role==='assistant'?'char':m.role};unique.set(JSON.stringify([v.role,v.ts,v.text,v.speaker||'']),v);}root.chats[cid]=[...unique.values()].sort((a,b)=>a.ts-b.ts);}for(const[cid,list]of Object.entries(source.memories||{})){if(!Array.isArray(list))continue;const prev=root.memories[cid]||[];root.memories[cid]=[...prev,...list.filter(x=>typeof x.t==='string'&&!prev.some(y=>y.t===x.t))];}if(isIOS){root.customCG||={};for(const[cid,list]of Object.entries(source.customCG||{}))if(Array.isArray(list))root.customCG[cid]=[...new Set([...root.customCG[cid]||[],...list.filter(u=>typeof u==='string'&&u.startsWith('data:image/'))])];root.companion||={};if(source.companion?.[KEY]&&!root.companion[KEY])root.companion[KEY]=source.companion[KEY];}});
    F.state.chats=JSON.parse(localStorage.getItem('eb_chats_v1'));F.state.memory=JSON.parse(localStorage.getItem('eb_memory_v1'));F.renderMessages();return true;
  }
  function backup(){
    const box=open('备份与导入');box.append(node('p','备份不包含密钥，导入按消息合并，不替换现有其他功能和配置。'));
    box.append(button('导出备份','l188Export',()=>IOSCompanion.request('document.share',{name:'EmptyBox-'+new Date().toISOString().slice(0,10)+'.json',text:JSON.stringify(backupPack(),null,2)})));
    const check=input(box,'每日本地备份（应用打开时）','l188AutoBackup','','checkbox');check.checked=read().autoBackup!==false;check.onchange=()=>update(x=>x.autoBackup=check.checked);
    const file=node('input',undefined,{id:'l188Import',type:'file',accept:'.json,application/json'});box.append(file);
    file.onchange=async()=>{try{if(!file.files?.[0])return;if(file.files[0].size>25000000)throw new Error('备份超过25MB');const pack=JSON.parse(await file.files[0].text());const confirm=open('合并导入备份？');confirm.append(node('p','只合并聊天、记忆及缺失的扩展数据，不覆盖密钥和现有配置。'));confirm.append(button('确认导入','l188ConfirmImport',async()=>{await importPack(pack);close();F.toast('已合并导入，原有数据保留');}));}catch(e){error(e);}finally{file.value='';}};
  }
  function voice(){
    const c=config(modalRole),box=open('语音与识别'),select=node('select',undefined,{id:'l188VoiceProvider','aria-label':'语音提供方'});
    for(const[id,label]of [['existing','保留现有 MiniMax 配音'],['system','iOS 中文语音'],['openai','OpenAI 兼容语音'],['eleven','ElevenLabs']])select.append(node('option',label,{value:id}));select.value=c.voiceProvider||'existing';box.append(select);
    const on=input(box,'启用新增语音','l188VoiceOn','','checkbox');on.checked=!!c.voiceOn;
    input(box,'语音 API 地址','l188VoiceBase',c.voiceBase||'https://api.openai.com/v1');input(box,'语音密钥（仅本机，不导出）','l188VoiceKey',c.voiceKey||'','password');input(box,'模型','l188VoiceModel',c.voiceModel||'tts-1');input(box,'Voice ID','l188VoiceID',c.voiceID||'alloy');
    const asr=input(box,'录音使用 iOS 中文识别（系统可能需要联网）','l188ASR','','checkbox');asr.checked=!!c.systemASR;
    const save=()=>setConfig(modalRole,{voiceProvider:select.value,voiceOn:on.checked,voiceBase:$('l188VoiceBase').value.trim(),voiceKey:$('l188VoiceKey').value.trim(),voiceModel:$('l188VoiceModel').value.trim(),voiceID:$('l188VoiceID').value.trim(),systemASR:asr.checked});
    box.append(button('保存','l188SaveVoice',()=>{save();close();}),button('试听','l188TestVoice',async()=>{save();if(!await speak(modalRole,'我在听。'))throw new Error('请先开启新增语音并选择提供方');}),button('停止','l188StopVoice',async()=>{F.stopVoice();await IOSCompanion.request('stop');}));
  }
  async function speak(cid,text){
    const c=config(cid);if(!c.voiceOn||!c.voiceProvider||c.voiceProvider==='existing')return false;
    text=F.plainDialogue(text,cid).replace(/<s:[^>]+>/g,'');if(!text)return true;
    if(c.voiceProvider==='system'){await IOSCompanion.request('speak',{text,mode:'system',rate:1,pitch:1});return true;}
    if(!c.voiceKey)throw new Error('请填写语音密钥');
    const eleven=c.voiceProvider==='eleven';if(eleven&&!c.voiceID)throw new Error('请填写 ElevenLabs Voice ID');
    const url=eleven?'https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(c.voiceID):String(c.voiceBase||'https://api.openai.com/v1').replace(/\/+$/,'')+'/audio/speech';
    const headers=eleven?{'xi-api-key':c.voiceKey,'Content-Type':'application/json'}:{Authorization:'Bearer '+c.voiceKey,'Content-Type':'application/json'};
    const res=await fetch(url,{method:'POST',headers,body:JSON.stringify(eleven?{text,model_id:c.voiceModel||'eleven_multilingual_v2',voice_settings:{stability:0.55,similarity_boost:0.8}}:{input:text,model:c.voiceModel||'tts-1',voice:c.voiceID||'alloy',response_format:'mp3'})});
    if(!res.ok)throw new Error('语音请求失败 HTTP '+res.status);const urlAudio=URL.createObjectURL(await res.blob());try{await F.playUrl(urlAudio,cid);}finally{URL.revokeObjectURL(urlAudio);}return true;
  }
  async function maintenance(){
    if(!IOSCompanion||document.hidden)return;const data=read(),day=new Date().toLocaleDateString('en-CA');
    if(data.autoBackup!==false&&data.lastBackupDay!==day){try{await IOSCompanion.request('backup.save',{name:'EmptyBox-'+day.replace(/[^0-9-]/g,'-')+'.json',text:JSON.stringify(backupPack())});update(x=>x.lastBackupDay=day);}catch(e){F.toast('本地备份失败：'+e.message);}}
    if(!F.state.profile.apiKey)return;
    for(const cid of Object.keys(names)){const c=config(cid),history=F.state.chats[cid]||[];if(history.length>=16&&Date.now()-(c.letter?.ts||0)>=7*86400000&&!letterBusy.has(cid))makeLetter(cid).then(()=>F.toast(names[cid]+' 留了一封信')).catch(()=>{});}
  }
  window.L188Features={config,parameters,context,decorateMessages,menu,search,actions,makeLetter,requestText,importPack,backupPack,speak,maintenance};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)maintenance();});
  setTimeout(()=>maintenance(),2200);
})();

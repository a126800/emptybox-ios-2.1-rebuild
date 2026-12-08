/* Scene view: stable full-device stage, independently keyboard-aware reading/input layers. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id),S=ThreePersonServices,storage=ThreePersonStore,bg=ThreePersonBackgrounds;
 const request=(action,args={})=>IOSBridge.request(action,args);
 const entry=document.createElement('button');entry.type='button';entry.id='three-person-entry';entry.className='persona-home-entry';entry.setAttribute('aria-label','三人修罗场 横屏');entry.innerHTML='<span>三人修罗场</span><small>三人始终同场 · 发言者切换到前景</small><b aria-hidden="true">›</b>';$('persona-square-entry').before(entry);
 const portraitEntry=document.createElement('button');portraitEntry.type='button';portraitEntry.id='three-person-portrait-entry';portraitEntry.className='persona-home-entry';portraitEntry.setAttribute('aria-label','三人修罗场 竖屏');portraitEntry.innerHTML='<span>三人修罗场 · 竖屏</span><small>三人始终同场 · 发言者切换到前景</small><b aria-hidden="true">›</b>';entry.after(portraitEntry);
 const scene=document.createElement('section');scene.id='three-person-scene';scene.hidden=true;scene.setAttribute('aria-label','三人修罗场');
 scene.innerHTML='<div id="tp-background" aria-hidden="true"></div><div class="tp-cast" aria-label="三人共同舞台">'+ThreePersonSession.IDS.map(cid=>'<figure class="tp-character" data-character="'+cid+'"><img src="'+S.CAST[cid].sprite+'" alt="'+S.CAST[cid].name+'立绘"><figcaption>'+S.CAST[cid].name+'<span class="tp-speaking-label"> · 正在说话</span></figcaption></figure>').join('')+'</div><header class="tp-top"><div class="tp-title"><strong id="tp-title">三人修罗场</strong><span id="tp-status" role="status" aria-live="polite">等待开始</span></div><nav aria-label="场景操作"><button id="tp-auto">开始自主对话</button><button id="tp-history">历史</button><button id="tp-backgrounds">背景</button><button id="tp-close">结束</button></nav></header><div class="tp-bottom" id="tp-bottom"><section class="tp-subtitle" aria-label="当前字幕" aria-live="polite"><strong id="tp-name">三人修罗场</strong><div id="tp-line" tabindex="0">主动开始三轮对话，或选择对象说一句话。</div></section><div id="tp-error" role="status" hidden><span id="tp-error-text"></span><button id="tp-retry">重试失败步骤</button><button id="tp-text-mode">继续文字模式</button></div><form id="tp-form"><div class="tp-target-row"><div role="group" aria-label="发言对象" id="tp-targets"><button type="button" data-target="load">Load</button><button type="button" data-target="zuo">左见</button><button type="button" data-target="lin">林创</button><button type="button" data-target="all" aria-pressed="true">三个人</button></div><button type="button" id="tp-keyboard" aria-label="收起键盘">收起键盘</button></div><div class="tp-compose"><textarea id="tp-input" aria-label="对场景中的角色说话" placeholder="想对他们说什么……" rows="1" maxlength="2000" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea><button id="tp-send" type="submit">发送</button></div></form></div>';
 // Share the real chat page's classes and navigation structure, not an independent design.
 const header=scene.querySelector('.tp-top'),closeButton=$('tp-close')||scene.querySelector('#tp-close'),historyButton=scene.querySelector('#tp-history');
 header.classList.add('stage-top');
 const who=document.createElement('div');who.className='who';
 const portraitName=document.createElement('strong');portraitName.id='tp-portrait-name';portraitName.className='who-name';portraitName.textContent='Load';
 const sceneTitle=scene.querySelector('#tp-title');sceneTitle.className='who-status';
 const stateLabel=scene.querySelector('#tp-status');stateLabel.hidden=true;
 who.append(portraitName,sceneTitle,stateLabel);
 const modeButton=document.createElement('button');modeButton.id='tp-mode';modeButton.type='button';modeButton.hidden=true;modeButton.setAttribute('aria-label','切换横竖屏模式');
 const menuButton=document.createElement('button');menuButton.id='tp-menu';menuButton.type='button';menuButton.textContent='⚙';menuButton.setAttribute('aria-label','场景菜单');
 for(const b of [closeButton,historyButton,menuButton])b.className='icon-btn ghost';
 const auto=scene.querySelector('#tp-auto'),backgroundsButton=scene.querySelector('#tp-backgrounds');auto.hidden=true;backgroundsButton.hidden=true;
 header.replaceChildren(closeButton,who,historyButton,menuButton,auto,backgroundsButton,modeButton);
 const subtitle=scene.querySelector('.tp-subtitle');subtitle.classList.add('line-view');scene.querySelector('#tp-name').className='who-tag';scene.querySelector('#tp-line').className='text';
 const hint=document.createElement('span');hint.className='tp-line-hint';hint.textContent='▽';hint.setAttribute('aria-hidden','true');subtitle.append(hint);
 const form=scene.querySelector('#tp-form');scene.querySelector('#tp-targets').classList.add('chips');form.querySelectorAll('[data-target]').forEach(b=>b.classList.add('chip'));
 scene.querySelector('.tp-compose').classList.add('composer');
 const more=document.createElement('button');more.id='tp-more';more.type='button';more.className='composer-mode';more.textContent='…';more.setAttribute('aria-label','修罗场操作');more.onclick=()=>sceneMenu();scene.querySelector('.tp-compose').prepend(more);
 const send=scene.querySelector('#tp-send');send.classList.add('send');send.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11.5 21 4l-7.5 18-2.2-7.3L3 11.5z" fill="currentColor"/></svg>';
 const portraitStatus=document.createElement('button');portraitStatus.id='tp-portrait-status';portraitStatus.type='button';portraitStatus.className='sheet-note';portraitStatus.setAttribute('aria-label','开始或暂停三人对话');portraitStatus.onclick=()=>{if(session?.state==='failed')notice('请先重试失败步骤或继续文字模式');else auto.click();};scene.querySelector('.tp-bottom').append(portraitStatus);
 const chatPanel=document.createElement('div');chatPanel.className='tp-chat-panel';chatPanel.setAttribute('aria-label','修罗场对话面板');scene.append(chatPanel);chatPanel.append(header,scene.querySelector('.tp-bottom'));
 const transcript=document.createElement('div');transcript.id='tp-transcript';transcript.setAttribute('role','log');transcript.setAttribute('aria-label','本场公开对话');transcript.setAttribute('aria-live','polite');scene.querySelector('.tp-bottom').prepend(transcript);
 const targetSelect=document.createElement('select');targetSelect.id='tp-target-select';targetSelect.setAttribute('aria-label','选择发言对象');for(const [id,name] of [['all','三个人'],['load','Load'],['zuo','左见'],['lin','林创']]){const option=document.createElement('option');option.value=id;option.textContent=name;targetSelect.append(option);}scene.querySelector('.tp-compose').prepend(targetSelect);
 document.body.appendChild(scene);
 const modal=document.createElement('dialog');modal.id='tp-panel';modal.setAttribute('aria-labelledby','tp-panel-title');modal.innerHTML='<header><h2 id="tp-panel-title"></h2><button id="tp-panel-close" aria-label="关闭面板">返回场景</button></header><div id="tp-panel-body"></div>';scene.appendChild(modal);
 let session=null,opened=false,opening=false,closing=false,lifecycle=0,backgroundSerial=0,displayed=null,previousScreen=null,draftTimer=null,lastFocus=null,mode='landscape',focusCharacter='load',backgroundName='樱花河岸小路',modeChanging=false,lastKeyboard=null,clockTimer=null,switchTimer=null;
 function focusActor(cid){
  if(!S.CAST[cid])return;
  const changed=focusCharacter!==cid;focusCharacter=cid;
  if(changed&&scene.classList.contains('tp-ready')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){clearTimeout(switchTimer);scene.classList.add('tp-switching');switchTimer=setTimeout(()=>scene.classList.remove('tp-switching'),460);}
  const behind=ThreePersonSession.IDS.filter(id=>id!==cid);
  for(const node of scene.querySelectorAll('.tp-character')){
   const id=node.dataset.character,front=id===cid;
   node.classList.toggle('portrait-active',front);
   node.dataset.stagePosition=front?'front':behind.indexOf(id)===0?'back-left':'back-right';
   node.removeAttribute('aria-hidden');
   node.setAttribute('aria-label',S.CAST[id].name+(front?'，当前前景':'，在场倾听'));
  }
  portraitName.textContent=S.CAST[cid].name;scene.style.setProperty('--tp-name-color',CHARACTERS[cid]?.color||'var(--accent-2)');
 }
 function clock(){const time=ConversationClock.snapshot().time;$('tp-title').textContent=backgroundName+' · '+time;}
 function appearanceMode(){scene.dataset.mode=mode;modeButton.textContent=mode==='portrait'?'横屏':'竖屏';const isPortrait=mode==='portrait';$('tp-close').textContent='‹';$('tp-close').setAttribute('aria-label',isPortrait?'退出修罗场':'结束修罗场');$('tp-history').textContent='☰';$('tp-history').setAttribute('aria-label','修罗场历史');$('tp-send').setAttribute('aria-label','发送');focusActor(focusCharacter);clock();}
 const labels={idle:'等待开始',generating:'正在生成回复',waiting:'文字已到达 · 等待日语配音',playing:'正在说话',paused:'已暂停',failed:'此步骤失败',ended:'本场已结束'};
 function notice(text){$('tp-status').textContent=text;$('tp-portrait-status').textContent=text;if(modal.open){let feedback=$('tp-panel-feedback');if(!feedback){feedback=document.createElement('p');feedback.id='tp-panel-feedback';feedback.setAttribute('role','status');$('tp-panel-body').prepend(feedback);}feedback.textContent=text;}}
 function render(snapshot){
  if(!opened)return;const active=['generating','waiting','playing'].includes(snapshot.state);
  $('tp-auto').textContent=active?'暂停':session?.data.messages.length||snapshot.queue.length?'继续':'开始自主对话';
  $('tp-auto').disabled=snapshot.state==='failed';$('tp-auto').setAttribute('aria-label',active?'暂停自主对话':'开始或继续，最多三轮');
  $('tp-status').textContent=(snapshot.typing?'输入中 · 暂停安排下一人':labels[snapshot.state])+' · 自主 '+Math.floor(snapshot.autoCount/3)+'/10 轮'+(snapshot.voiceOff?' · 文字模式':'');
  if(snapshot.speaker)focusActor(snapshot.speaker);ThreePersonActors.resume();ThreePersonActors.talking(snapshot.speaker,snapshot.line?.messageId);
  $('tp-portrait-status').textContent=(active?'Ⅱ 暂停':'▷ '+(snapshot.queue.length?'继续':'开始三轮对话'))+' · '+(snapshot.failure?'本步失败，可重试':snapshot.typing?'输入中，暂停安排下一人':snapshot.voiceOff?'文字模式':'三人修罗场');
  for(const node of scene.querySelectorAll('.tp-character')){const speaking=node.dataset.character===snapshot.speaker;node.classList.toggle('speaking',speaking);node.setAttribute('aria-label',S.CAST[node.dataset.character].name+(speaking?'，正在说话':node.dataset.stagePosition==='front'?'，当前前景':'，在场倾听'));}
  nextLine.hidden=!snapshot.canAdvance;for(const row of transcript.querySelectorAll('[data-reading=true]')){if(!snapshot.line||row.dataset.messageId!==snapshot.line.messageId){const message=session?.data.messages.find(x=>x.id===row.dataset.messageId);if(message)row.querySelector('p').textContent=message.text;delete row.dataset.reading;if(transcript.dataset.reading!=='true')requestAnimationFrame(()=>{transcript.scrollTop=transcript.scrollHeight;});}}$('tp-error').hidden=!snapshot.failure;$('tp-text-mode').hidden=snapshot.failure?.step!=='speech';$('tp-error-text').textContent=snapshot.failure?.message||'';
  if(snapshot.failure?.step==='speech'&&displayed){$('tp-name').textContent=S.CAST[displayed.characterId].name+' · 配音失败，文字可读';focusActor(displayed.characterId);}
 }
 function showMessage(message){appendTranscript(message);displayed=message;if(message.role==='character')ThreePersonActors.mood(message.characterId,message.emotion||'neutral').catch(e=>notice(e.message));$('tp-name').style.color=message.role==='character'?(CHARACTERS[message.characterId]?.color||'var(--accent-2)'):'var(--ui-muted)';$('tp-name').textContent=message.role==='user'?'你 → '+(S.CAST[message.target]?.name||'三个人'):S.CAST[message.characterId].name;$('tp-line').textContent=message.text;$('tp-line').scrollTop=0;if(message.role==='character'&&(!S.voiceEnabled()||session?.voiceOff))focusActor(message.characterId);}
 const nextLine=document.createElement('button');nextLine.id='tp-next-line';nextLine.type='button';nextLine.hidden=true;nextLine.textContent='下一句';nextLine.onclick=()=>session?.advance();subtitle.append(nextLine);
 function showLine(line){if(!opened)return;$('tp-name').textContent=S.CAST[line.characterId].name+' · '+(line.index+1)+'/'+line.count;$('tp-line').textContent=line.text;$('tp-line').scrollTop=0;const row=[...transcript.children].find(x=>x.dataset.messageId===line.messageId);if(row){row.querySelector('p').textContent=line.text;row.dataset.reading='true';if(transcript.dataset.reading!=='true')requestAnimationFrame(()=>{transcript.scrollTop=transcript.scrollHeight;});}nextLine.hidden=!session?.manualWake;}
 function appendTranscript(message){
  if([...transcript.children].some(node=>node.dataset.messageId===message.id))return;
  const nearBottom=transcript.dataset.reading!=='true';
  const row=document.createElement('article');row.className='tp-message tp-message-'+message.role;row.dataset.messageId=message.id;
  const name=document.createElement('strong'),text=document.createElement('p');
  name.textContent=message.role==='user'?'你 → '+(S.CAST[message.target]?.name||'三个人'):S.CAST[message.characterId]?.name||'角色';
  if(message.role==='character'){row.dataset.character=message.characterId;row.style.setProperty('--tp-message-color',CHARACTERS[message.characterId]?.color||'var(--accent-2)');}
  text.textContent=message.text;row.append(name,text);transcript.append(row);scene.classList.add('tp-has-messages');
  if(nearBottom)requestAnimationFrame(()=>{transcript.scrollTop=transcript.scrollHeight;});
 }
 transcript.addEventListener('scroll',()=>{transcript.dataset.reading=String(transcript.scrollHeight-transcript.scrollTop-transcript.clientHeight>70);},{passive:true});
 function restoreTranscript(messages){transcript.dataset.reading='false';transcript.replaceChildren();scene.classList.remove('tp-has-messages');for(const message of messages)appendTranscript(message);requestAnimationFrame(()=>{transcript.scrollTop=transcript.scrollHeight;});}
 function target(id){session.data.target=id;targetSelect.value=id;scene.querySelectorAll('[data-target]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.target===id)));persistDraft();}
 function persistDraft(){if(!session)return;session.data.draft=$('tp-input').value;try{storage.save(session.data);}catch(error){notice(error.message);}}
 async function applyBackground(id,persist=true){const token=++backgroundSerial,item=await bg.get(id);const image=new Image();image.src=item.url;await image.decode();if(token!==backgroundSerial||!opened)return;const layer=$('tp-background');layer.style.opacity='0';await new Promise(resolve=>setTimeout(resolve,120));if(token!==backgroundSerial||!opened)return;if(persist)storage.background(id);layer.style.backgroundImage='url("'+item.url+'")';layer.style.opacity='1';backgroundName=item.name;clock();}
 async function open(requestedMode='landscape'){
  if(opened||opening||closing)return;session=null;opening=true;const run=++lifecycle;lastKeyboard=null;mode=requestedMode==='portrait'?'portrait':'landscape';focusCharacter='load';appearanceMode();
  try{
   const data=storage.open();previousScreen=document.querySelector('.screen.active');previousScreen?.setAttribute('inert','');HomeCardVideos?.setCovered(true);UnifiedUI.stopSpeech();
   await ThreePersonActors.mount(scene);
   const geometry=await request('scene.orientation',{active:mode==='landscape',scene:true});if(run!==lifecycle)return;
   if(geometry&&typeof geometry==='object')lastKeyboard=geometry;
   opened=true;scene.hidden=false;document.body.classList.add('three-person-open');
   session=new ThreePersonSession.Session({generate:S.generate,speak:S.speak,cancel:S.cancel,stopSpeech:S.stopSpeech,save:storage.save,voiceEnabled:S.voiceEnabled,reading:()=>storage.read().reading,line:showLine,change:render,message:showMessage,notice},data);
   $('tp-input').value=data.draft||'';restoreTranscript(data.messages);target(data.target||'all');if(data.messages.length)showMessage(data.messages[data.messages.length-1]);else{$('tp-name').textContent='三人修罗场';$('tp-line').textContent='主动开始三轮对话，或选择对象说一句话。';}
   clockTimer=setInterval(clock,30000);layout();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(opened)layout();}));try{await applyBackground(storage.read().background||'sakura',false);}catch(error){await applyBackground('sakura');notice('上次背景不可用，已恢复樱花河岸。'+error.message);}
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(opened)scene.classList.add('tp-ready');}));$('tp-portrait-status').focus({preventScroll:true});
  }catch(error){notice(error.message);IOSBridge.toast(error.message);await close(false);}finally{opening=false;}
 }
 async function close(end=true){
  if(closing)return;closing=true;lifecycle++;ThreePersonActors.stop();
  clearTimeout(draftTimer);clearTimeout(switchTimer);scene.classList.remove('tp-ready','tp-switching');clearInterval(clockTimer);clockTimer=null;persistDraft();try{if(session){if(end)session.end();else session.pause('已离开场景');}}catch(error){IOSBridge.toast(error.message);}
  opened=false;opening=false;backgroundSerial++;if(modal.open)modal.close();document.activeElement?.blur();scene.hidden=true;ThreePersonActors.stop();nextLine.hidden=true;document.body.classList.remove('three-person-open');previousScreen?.removeAttribute('inert');
  try{await request('scene.orientation',{active:false,scene:false});}catch(error){IOSBridge.toast('恢复竖屏失败：'+error.message);}HomeCardVideos?.setCovered(false);entry.focus({preventScroll:true});lastKeyboard=null;closing=false;
 }
 function panel(title){session.pause('面板已打开 · 返回后点击继续');document.activeElement?.blur();lastFocus=document.activeElement;$('tp-panel-title').textContent=title;$('tp-panel-body').replaceChildren();if(!modal.open)modal.showModal();return $('tp-panel-body');}
 function closePanel(){S.cancel();modal.close();lastFocus?.focus?.({preventScroll:true});}
 function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>Promise.resolve().then(fn).catch(e=>notice(e.message));return b;}
 function history(){const body=panel('本场与历次历史'),state=storage.read(),sessions=[session.data,...state.archives];let cursor=0;const more=button('加载更早场次',append);function append(){more.remove();for(const data of sessions.slice(cursor,cursor+5)){const h=document.createElement('h3');h.textContent=new Date(data.createdAt).toLocaleString()+(data.id===session.data.id?' · 本场':'');body.append(h);if(!data.messages.length){const p=document.createElement('p');p.textContent='尚未发言';body.append(p);}for(const msg of data.messages){const row=document.createElement('article'),who=document.createElement('strong'),text=document.createElement('p');who.textContent=msg.role==='user'?'你 → '+(S.CAST[msg.target]?.name||'三个人'):S.CAST[msg.characterId]?.name||'未知角色';text.textContent=msg.text;row.append(who,text);body.append(row);}}cursor+=5;if(cursor<sessions.length)body.append(more);}append();}
 async function backgrounds(){
  const body=panel('场景背景');const info=document.createElement('p');info.textContent='仅更换本场画面，不改变设备时间。';body.append(info);
  body.append(button('从系统照片选择器导入',async()=>{const item=await bg.choose();if(item){await applyBackground(item.id);await fill();}}));
  const grid=document.createElement('div');grid.className='tp-background-grid';body.append(grid);
  async function fill(){const items=await bg.list();grid.replaceChildren();for(const item of items){const cell=document.createElement('div'),pick=button(item.name,async()=>{try{await applyBackground(item.id);await fill();}catch(error){notice(error.message);}}),image=document.createElement('img');image.src=item.thumbnail;image.alt='';pick.prepend(image);pick.setAttribute('aria-pressed',String(storage.read().background===item.id));cell.append(pick);if(!item.builtin)cell.append(button('删除',async()=>{if(storage.read().background===item.id)await applyBackground('sakura');await bg.remove(item.id);await fill();}));grid.append(cell);}}
  try{await fill();}catch(error){notice(error.message);const p=document.createElement('p');p.textContent=error.message;body.append(p);}
 }
 function layout(snapshot){
  if(snapshot)lastKeyboard=snapshot;
  if(!opened)return;
  let geometry=snapshot||lastKeyboard;
  const width=Number(geometry?.sceneLayoutWidth||geometry?.layoutWidth);if(width&&Math.abs(width-innerWidth)>4)geometry=null;
  const full=Number(geometry?.sceneLayoutHeight)||Number(geometry?.layoutHeight)||document.documentElement.clientHeight||innerHeight;
  const exactTop=Number(geometry?.sceneKeyboardTop);
  const keyboard=Number.isFinite(exactTop)?full-Math.max(0,Math.min(full,exactTop)):Math.max(0,Math.min(full,Number(geometry?.height)||0));
  scene.style.setProperty('--tp-height',full+'px');scene.style.setProperty('--tp-visible',Math.max(100,full-keyboard)+'px');scene.classList.toggle('tp-keyboard',keyboard>0);
  const done=$('tp-keyboard');if(mode==='landscape')scene.querySelector('.tp-compose').insertBefore(done,$('tp-send'));else scene.querySelector('.tp-target-row').append(done);
  done.textContent=mode==='landscape'?'⌄':'收起键盘';window.scrollTo(0,0);
  if(window.__EMPTYBOX_UI_TEST__)requestAnimationFrame(()=>requestAnimationFrame(()=>{
   const rect=selector=>{const r=scene.querySelector(selector).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom};};
   request('scene.geometry',{mode,geometry,full,keyboard,innerHeight,viewport:{height:visualViewport?.height,top:visualViewport?.offsetTop},scene:scene.getBoundingClientRect().toJSON(),bottom:rect('.tp-bottom'),compose:rect('.tp-compose'),input:rect('#tp-input'),keyboardClass:scene.classList.contains('tp-keyboard'),computedBottom:getComputedStyle($('tp-bottom')).bottom,computedTop:getComputedStyle($('tp-bottom')).top}).catch(()=>{});
  }));
 }
 const previousKeyboard=window.__iosKeyboard;window.__iosKeyboard=value=>{previousKeyboard?.(value);layout(value);};window.addEventListener('resize',()=>layout());
 window.__threePersonOrientationError=message=>{if(opened){IOSBridge.toast('屏幕方向切换失败：'+message);close(false);}};
 async function switchMode(){
  if(!opened||modeChanging)return;modeChanging=true;const old=mode;const wanted=mode==='portrait'?'landscape':'portrait';persistDraft();session.pause('已切换显示模式；点击继续接话');document.activeElement?.blur();if(modal.open)modal.close();
  try{lastKeyboard=null;const geometry=await request('scene.orientation',{active:wanted==='landscape',scene:true});if(geometry&&typeof geometry==='object')lastKeyboard=geometry;mode=wanted;const state=storage.read();state.mode=mode;storage.write(state);appearanceMode();layout();requestAnimationFrame(()=>{transcript.scrollTop=transcript.scrollHeight;});}
  catch(error){mode=old;appearanceMode();notice('方向切换失败：'+error.message);}finally{modeChanging=false;}
 }
 const settingsPanels=ThreePersonPanels.create({panel,button,notice,session:()=>session});
 function sceneMenu(){const body=panel('三人修罗场');const info=document.createElement('p');info.textContent='三人始终在场，发言者平滑切换到前景，另外两人在身后倾听。横竖屏共用聊天与配音，切换后点击继续。';body.append(info);
  body.append(button('表情与服装',settingsPanels.wardrobe),button('分句阅读',settingsPanels.reading),button('独立公共记忆',settingsPanels.memory),button(session.queue.length?'继续对话':'开始三轮自主对话',()=>{closePanel();$('tp-auto').click();}),button('查看历史',()=>{closePanel();history();}),button('切换背景',()=>{closePanel();return backgrounds();}),button(mode==='portrait'?'切换横屏跟随发言者':'切换竖屏跟随发言者',switchMode),button('本场使用文字模式',()=>{closePanel();session.textMode();}),button('结束本场并返回',()=>close()));
 }
 entry.onclick=()=>open('landscape');portraitEntry.onclick=()=>open('portrait');modeButton.onclick=switchMode;menuButton.onclick=sceneMenu;$('tp-auto').onclick=()=>{if(!session)return;document.activeElement?.blur();session.setTyping(false);if(['generating','waiting','playing'].includes(session.state))session.pause();else session.begin();};
 $('tp-close').onclick=()=>close();$('tp-history').onclick=history;$('tp-backgrounds').onclick=()=>backgrounds().catch(e=>notice(e.message));$('tp-panel-close').onclick=closePanel;modal.addEventListener('close',()=>S.cancel());modal.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
 targetSelect.onchange=()=>target(targetSelect.value);$('tp-targets').onclick=e=>{const node=e.target.closest('[data-target]');if(node)target(node.dataset.target);};$('tp-keyboard').addEventListener('pointerdown',event=>event.preventDefault());$('tp-keyboard').onclick=()=>$('tp-input').blur();
 $('tp-input').onfocus=()=>{session?.setTyping(true);request('keyboard.focus',{focused:true}).catch(()=>{});};$('tp-input').onblur=()=>{session?.setTyping(false);request('keyboard.focus',{focused:false}).catch(()=>{});};
 $('tp-input').oninput=()=>{$('tp-input').style.height='auto';$('tp-input').style.height=Math.min(76,$('tp-input').scrollHeight)+'px';clearTimeout(draftTimer);draftTimer=setTimeout(persistDraft,150);};
 $('tp-form').onsubmit=e=>{e.preventDefault();if(!session)return;try{if(session.send($('tp-input').value,session.data.target)){$('tp-input').value='';persistDraft();$('tp-input').blur();}}catch(error){notice(error.message);}};
 $('tp-retry').onclick=()=>session?.retry();$('tp-text-mode').onclick=()=>session?.textMode();
 function backgrounded(){ThreePersonActors.stop();if(opened){persistDraft();session?.pause('已进入后台或被系统打断；返回后点击继续');}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)backgrounded();});window.addEventListener('pagehide',backgrounded);
 window.ThreePersonScene=Object.freeze({open,close,backgrounded,leavePage:()=>{if(opened)close(false);},snapshot:()=>session?{mode,focusCharacter,...session.snapshot(),data:JSON.parse(JSON.stringify(session.data))}:null});
})();

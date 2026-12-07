/* Scene view: stable full-device stage, independently keyboard-aware reading/input layers. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id),S=ThreePersonServices,storage=ThreePersonStore,bg=ThreePersonBackgrounds;
 const request=(action,args={})=>IOSBridge.request(action,args);
 const entry=document.createElement('button');entry.type='button';entry.id='three-person-entry';entry.className='persona-home-entry';entry.innerHTML='<span>三人修罗场</span><small>三人同场 · 旁观接话，也随时加入</small><b aria-hidden="true">›</b>';$('persona-square-entry').before(entry);
 const scene=document.createElement('section');scene.id='three-person-scene';scene.hidden=true;scene.setAttribute('aria-label','三人修罗场');
 scene.innerHTML='<div id="tp-background" aria-hidden="true"></div><div class="tp-cast" aria-label="三人共同舞台">'+ThreePersonSession.IDS.map(cid=>'<figure class="tp-character" data-character="'+cid+'"><img src="'+S.CAST[cid].sprite+'" alt="'+S.CAST[cid].name+'立绘"><figcaption>'+S.CAST[cid].name+'<span class="tp-speaking-label"> · 正在说话</span></figcaption></figure>').join('')+'</div><header class="tp-top"><div class="tp-title"><strong id="tp-title">三人修罗场</strong><span id="tp-status" role="status" aria-live="polite">等待开始</span></div><nav aria-label="场景操作"><button id="tp-auto">开始自主对话</button><button id="tp-history">历史</button><button id="tp-backgrounds">背景</button><button id="tp-close">结束</button></nav></header><div class="tp-bottom" id="tp-bottom"><section class="tp-subtitle" aria-label="当前字幕" aria-live="polite"><strong id="tp-name">三人修罗场</strong><div id="tp-line" tabindex="0">主动开始三轮对话，或选择对象说一句话。</div></section><div id="tp-error" role="status" hidden><span id="tp-error-text"></span><button id="tp-retry">重试失败步骤</button><button id="tp-text-mode">继续文字模式</button></div><form id="tp-form"><div class="tp-target-row"><div role="group" aria-label="发言对象" id="tp-targets"><button type="button" data-target="load">Load</button><button type="button" data-target="zuo">左见</button><button type="button" data-target="lin">林创</button><button type="button" data-target="all" aria-pressed="true">三个人</button></div><button type="button" id="tp-keyboard" aria-label="收起键盘">收起键盘</button></div><div class="tp-compose"><textarea id="tp-input" aria-label="对场景中的角色说话" placeholder="想对他们说什么……" rows="1" maxlength="2000"></textarea><button id="tp-send" type="submit">发送</button></div></form></div>';
 document.body.appendChild(scene);
 const modal=document.createElement('dialog');modal.id='tp-panel';modal.setAttribute('aria-labelledby','tp-panel-title');modal.innerHTML='<header><h2 id="tp-panel-title"></h2><button id="tp-panel-close" aria-label="关闭面板">返回场景</button></header><div id="tp-panel-body"></div>';scene.appendChild(modal);
 let session=null,opened=false,opening=false,backgroundSerial=0,displayed=null,previousScreen=null,draftTimer=null,lastFocus=null,stageFloor=0,lastLayoutWidth=0,lastTextScale=0;
 const labels={idle:'等待开始',generating:'正在生成回复',waiting:'文字已到达 · 等待日语配音',playing:'正在说话',paused:'已暂停',failed:'此步骤失败',ended:'本场已结束'};
 function notice(text){$('tp-status').textContent=text;if(modal.open){let feedback=$('tp-panel-feedback');if(!feedback){feedback=document.createElement('p');feedback.id='tp-panel-feedback';feedback.setAttribute('role','status');$('tp-panel-body').prepend(feedback);}feedback.textContent=text;}}
 function render(snapshot){
  if(!opened)return;const active=['generating','waiting','playing'].includes(snapshot.state);
  $('tp-auto').textContent=active?'暂停':session?.data.messages.length||snapshot.queue.length?'继续':'开始自主对话';
  $('tp-auto').disabled=snapshot.state==='failed';$('tp-auto').setAttribute('aria-label',active?'暂停自主对话':'开始或继续，最多三轮');
  $('tp-status').textContent=(snapshot.typing?'输入中 · 暂停安排下一人':labels[snapshot.state])+' · 自主 '+Math.floor(snapshot.autoCount/3)+'/10 轮'+(snapshot.voiceOff?' · 文字模式':'');
  for(const node of scene.querySelectorAll('.tp-character')){const speaking=node.dataset.character===snapshot.speaker;node.classList.toggle('speaking',speaking);node.setAttribute('aria-label',S.CAST[node.dataset.character].name+(speaking?'，正在说话':''));}
  $('tp-error').hidden=!snapshot.failure;$('tp-text-mode').hidden=snapshot.failure?.step!=='speech';$('tp-error-text').textContent=snapshot.failure?.message||'';
  if(snapshot.failure?.step==='speech'&&displayed){$('tp-name').textContent=S.CAST[displayed.characterId].name+' · 配音失败，文字可读';}
 }
 function showMessage(message){displayed=message;$('tp-name').textContent=message.role==='user'?'你 → '+(S.CAST[message.target]?.name||'三个人'):S.CAST[message.characterId].name;$('tp-line').textContent=message.text;$('tp-line').scrollTop=0;const text=message.text;const largest=Number(getComputedStyle(document.documentElement).getPropertyValue('--text-scale')||1);scene.style.setProperty('--tp-subtitle-cap',Math.min(96,Math.max(54,44*largest))+'px');}
 function target(id){session.data.target=id;scene.querySelectorAll('[data-target]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.target===id)));persistDraft();}
 function persistDraft(){if(!session)return;session.data.draft=$('tp-input').value;try{storage.save(session.data);}catch(error){notice(error.message);}}
 async function applyBackground(id,persist=true){const token=++backgroundSerial,item=await bg.get(id);const image=new Image();image.src=item.url;await image.decode();if(token!==backgroundSerial||!opened)return;const layer=$('tp-background');layer.style.opacity='0';await new Promise(resolve=>setTimeout(resolve,120));if(token!==backgroundSerial||!opened)return;if(persist)storage.background(id);layer.style.backgroundImage='url("'+item.url+'")';layer.style.opacity='1';$('tp-title').textContent=item.name+' · 三人修罗场';}
 async function open(){
  if(opened||opening)return;opening=true;
  try{
   const data=storage.open();previousScreen=document.querySelector('.screen.active');previousScreen?.setAttribute('inert','');HomeCardVideos?.setCovered(true);UnifiedUI.stopSpeech();
   await request('scene.orientation',{active:true});opened=true;scene.hidden=false;document.body.classList.add('three-person-open');
   session=new ThreePersonSession.Session({generate:S.generate,speak:S.speak,cancel:S.cancel,stopSpeech:S.stopSpeech,save:storage.save,voiceEnabled:S.voiceEnabled,change:render,message:showMessage,notice},data);
   $('tp-input').value=data.draft||'';target(data.target||'all');if(data.messages.length)showMessage(data.messages[data.messages.length-1]);else{$('tp-name').textContent='三人修罗场';$('tp-line').textContent='主动开始三轮对话，或选择对象说一句话。';}
   stageFloor=0;layout();try{await applyBackground(storage.read().background||'sakura',false);}catch(error){await applyBackground('sakura');notice('上次背景不可用，已恢复樱花河岸。'+error.message);}
   $('tp-auto').focus({preventScroll:true});
  }catch(error){notice(error.message);IOSBridge.toast(error.message);await close(false);}finally{opening=false;}
 }
 async function close(end=true){
  clearTimeout(draftTimer);persistDraft();try{if(session){if(end)session.end();else session.pause('已离开场景');}}catch(error){IOSBridge.toast(error.message);}
  opened=false;opening=false;backgroundSerial++;if(modal.open)modal.close();document.activeElement?.blur();scene.hidden=true;document.body.classList.remove('three-person-open');previousScreen?.removeAttribute('inert');
  try{await request('scene.orientation',{active:false});}catch(error){IOSBridge.toast('恢复竖屏失败：'+error.message);}HomeCardVideos?.setCovered(false);entry.focus({preventScroll:true});
 }
 function panel(title){session.pause('面板已打开 · 返回后点击继续');document.activeElement?.blur();lastFocus=document.activeElement;$('tp-panel-title').textContent=title;$('tp-panel-body').replaceChildren();modal.showModal();return $('tp-panel-body');}
 function closePanel(){modal.close();lastFocus?.focus?.({preventScroll:true});}
 function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>Promise.resolve(fn()).catch(e=>notice(e.message));return b;}
 function history(){const body=panel('本场与最近四场历史'),state=storage.read();for(const data of [session.data,...state.archives]){const h=document.createElement('h3');h.textContent=new Date(data.createdAt).toLocaleString()+(data.id===session.data.id?' · 本场':'');body.append(h);if(!data.messages.length){const p=document.createElement('p');p.textContent='尚未发言';body.append(p);}for(const msg of data.messages){const row=document.createElement('article'),who=document.createElement('strong'),text=document.createElement('p');who.textContent=msg.role==='user'?'你 → '+(S.CAST[msg.target]?.name||'三个人'):S.CAST[msg.characterId]?.name||'未知角色';text.textContent=msg.text;row.append(who,text);body.append(row);}}}
 async function backgrounds(){
  const body=panel('场景背景');const info=document.createElement('p');info.textContent='仅更换本场画面，不改变设备时间。';body.append(info);
  body.append(button('从系统照片选择器导入',async()=>{const item=await bg.choose();if(item){await applyBackground(item.id);await fill();}}));
  const grid=document.createElement('div');grid.className='tp-background-grid';body.append(grid);
  async function fill(){const items=await bg.list();grid.replaceChildren();for(const item of items){const cell=document.createElement('div'),pick=button(item.name,async()=>{try{await applyBackground(item.id);await fill();}catch(error){notice(error.message);}}),image=document.createElement('img');image.src=item.thumbnail;image.alt='';pick.prepend(image);pick.setAttribute('aria-pressed',String(storage.read().background===item.id));cell.append(pick);if(!item.builtin)cell.append(button('删除',async()=>{if(storage.read().background===item.id)await applyBackground('sakura');await bg.remove(item.id);await fill();}));grid.append(cell);}}
  try{await fill();}catch(error){notice(error.message);const p=document.createElement('p');p.textContent=error.message;body.append(p);}
 }
 function layout(snapshot){
  if(!opened)return;
  const full=Number(snapshot?.layoutHeight)||Number(getComputedStyle(document.documentElement).getPropertyValue('--ios-layout-height').replace('px',''))||innerHeight;
  const keyboard=Number(snapshot?.height)||0,width=Number(snapshot?.layoutWidth)||innerWidth;
  scene.style.setProperty('--tp-height',full+'px');scene.style.setProperty('--tp-visible',Math.max(100,full-keyboard)+'px');scene.classList.toggle('tp-keyboard',keyboard>0);
  // Measure the regular reading/composer footprint only. Keyboard updates must not rescale actors.
  const scale=Number(getComputedStyle(document.documentElement).getPropertyValue('--text-scale')||1);
  if(!keyboard&&(!stageFloor||Math.abs(width-lastLayoutWidth)>2||scale!==lastTextScale)){
   const bottom=$('tp-bottom'),regular=full-bottom.getBoundingClientRect().top;stageFloor=Math.ceil(Math.max(regular+10,148*Number(getComputedStyle(document.documentElement).getPropertyValue('--text-scale')||1)));lastLayoutWidth=width;lastTextScale=scale;
   scene.style.setProperty('--tp-stage-floor',stageFloor+'px');
  }
  window.scrollTo(0,0);
 }
 const previousKeyboard=window.__iosKeyboard;window.__iosKeyboard=value=>{previousKeyboard?.(value);layout(value);};window.addEventListener('resize',()=>layout());
 window.__threePersonOrientationError=message=>{if(opened){IOSBridge.toast('横屏切换失败：'+message);close(false);}};
 entry.onclick=open;$('tp-auto').onclick=()=>{if(!session)return;document.activeElement?.blur();session.setTyping(false);if(['generating','waiting','playing'].includes(session.state))session.pause();else session.begin();};
 $('tp-close').onclick=()=>close();$('tp-history').onclick=history;$('tp-backgrounds').onclick=()=>backgrounds().catch(e=>notice(e.message));$('tp-panel-close').onclick=closePanel;modal.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
 $('tp-targets').onclick=e=>{const node=e.target.closest('[data-target]');if(node)target(node.dataset.target);};$('tp-keyboard').onclick=()=>$('tp-input').blur();
 $('tp-input').onfocus=()=>{session?.setTyping(true);request('keyboard.focus',{focused:true}).catch(()=>{});};$('tp-input').onblur=()=>{session?.setTyping(false);request('keyboard.focus',{focused:false}).catch(()=>{});};
 $('tp-input').oninput=()=>{$('tp-input').style.height='auto';$('tp-input').style.height=Math.min(76,$('tp-input').scrollHeight)+'px';clearTimeout(draftTimer);draftTimer=setTimeout(persistDraft,150);};
 $('tp-form').onsubmit=e=>{e.preventDefault();if(!session)return;try{if(session.send($('tp-input').value,session.data.target)){$('tp-input').value='';persistDraft();$('tp-input').blur();}}catch(error){notice(error.message);}};
 $('tp-retry').onclick=()=>session?.retry();$('tp-text-mode').onclick=()=>session?.textMode();
 function backgrounded(){if(opened){persistDraft();session?.pause('已进入后台或被系统打断；返回后点击继续');}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)backgrounded();});window.addEventListener('pagehide',backgrounded);
 window.ThreePersonScene=Object.freeze({open,close,backgrounded,leavePage:()=>{if(opened)close(false);},snapshot:()=>session?{...session.snapshot(),data:JSON.parse(JSON.stringify(session.data))}:null});
})();

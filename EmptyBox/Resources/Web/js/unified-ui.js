/* Single home/settings owner, reusing existing daily Store and companion services. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id),request=(action,args={})=>IOSBridge.request(action,args);
  const characterIDs={load:'load',zuo:'zj',lin:'lc'},voices={load:'Japanese_IntellectualSenior',zj:'Japanese_SportyStudent',lc:'Japanese_InnocentBoy'};
  const favorites=[['book','书'],['food','食物'],['fruit','水果'],['animal','动物'],['sport','运动'],['weather','天气'],['hobby','无聊时喜欢做'],['wish','愿望']];
  const profile=()=>Store.settings().companionProfile||{};
  let generation=0,lastTest=0;
  function save(){if(IOSBridge.flush()===false)throw new Error('存档尚未成功，请使用提示中的重试，不要退出当前页面');}
  function openRoute(route){save();return request('companion.open',{route}).catch(e=>IOSBridge.toast(e.message));}
  function openChat(cid){return openRoute('chat-'+(characterIDs[cid]||'load'));}
  function cleanKey(value){return ModelAPI.cleanKey(value);}
  const prefs=()=>Store.settings();
  function applyAppearance(){
    const p=prefs(),systemDark=window.matchMedia('(prefers-color-scheme:dark)').matches;
    const dark=(p.appearance||'dark')==='system'?systemDark:p.appearance!=='light';
    document.documentElement.dataset.theme=dark?'dark':'light';
    request('appearance',{dark}).catch(()=>{});
    const native=Number(window.__iosTextScale)||1,manual=Number(p.textScale)||1;
    document.documentElement.style.setProperty('--text-scale',String(Math.max(.9,Math.min(1.8,native*manual))));
  }
  function refreshSettings(){
    const p=profile();
    if($('btn-proactive')){$('btn-proactive').textContent='主动消息：'+(prefs().proactive===false?'关':'开');$('btn-proactive').setAttribute('aria-pressed',String(prefs().proactive!==false));}
    for(const id of ['load','zuo','lin'])$('profile-name-'+id).value=Store.profile().names?.[id]||'';
    $('profile-birthday').value=p.birthday||'';
    for(const key of ['proactiveCalls','sleepReminder','jealousy','spriteFull','background'])$('profile-'+key).checked=key==='proactiveCalls'||key==='sleepReminder'?p[key]!==false:!!p[key];
    for(const [key]of favorites)$('profile-favorite-'+key).value=p.loadFavorites?.[key]||'';
    if($('ui-home-videos'))$('ui-home-videos').checked=prefs().homeVideos!==false;
    if($('home-video-setting-status'))$('home-video-setting-status').textContent=window.HomeCardVideos?.snapshot().error||'';
    $('ui-appearance').value=prefs().appearance||'dark';$('ui-text-size').value=String(prefs().textScale||1);
    $('profile-avatar-preview').src=p.avatar||'icons/icon-192.png';
    for(const cid of Object.keys(voices))$('profile-avatar-'+cid+'-preview').src=p.charAvatars?.[cid]||'Companion/sprites/'+cid+'_normal.webp';
    $('voice-status').textContent='';$('settings-save-status').textContent='';
    if($('ios-voice-mode'))$('ios-voice-mode').value=storyMode();
  }
  function savePreferences(){
    const names={...Store.profile().names};for(const id of ['load','zuo','lin'])names[id]=$('profile-name-'+id).value.trim()||names[id]||'你';
    const birthday=$('profile-birthday').value.trim();
    if(birthday&&!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(birthday))throw new Error('生日请填写为 MM-DD，例如 03-15');
    if(birthday){const [m,d]=birthday.split('-').map(Number);if(new Date(2000,m-1,d).getMonth()!==m-1)throw new Error('生日日期不存在，请检查月份和日期');}
    const cp={...profile(),name:names.load,birthday,loadFavorites:Object.fromEntries(favorites.map(([k])=>[k,$('profile-favorite-'+k).value.trim()]))};
    for(const key of ['proactiveCalls','sleepReminder','jealousy','spriteFull','background'])cp[key]=$('profile-'+key).checked;
    cp.lockEnabled=false;cp.lockApps=[];cp.proactive=prefs().proactive!==false;
    Store.saveSettings({base:$('set-base').value.trim(),key:cleanKey($('set-key').value),model:$('set-model').value.trim(),minimaxKey:cleanKey($('set-minimax').value),minimaxRegion:$('set-voice-region').value,voiceEnabled:$('set-voice').checked,profile:{...Store.profile(),names},companionProfile:cp});
    if(window.PLAYER)PLAYER.names=names;for(const id of Object.keys(names))if(window.CHARACTERS?.[id])CHARACTERS[id].callUser=names[id];
    $('set-key').value=prefs().key;$('set-minimax').value=prefs().minimaxKey;save();
    $('settings-save-status').textContent='已保存，聊天和剧情共用这些设置。';return true;
  }
  function buildSettings(){
    const modelField=$('set-model'),models=document.createElement('div');
    models.innerHTML='<button type="button" class="btn" id="fetch-models">获取可用模型</button><label>选择接口返回的模型<select id="available-models" disabled><option value="">先获取模型列表，或继续手动填写</option></select></label><p id="models-status" class="status" role="status" aria-live="polite"></p>';
    modelField.closest('label').after(models);
    const status=$('models-status'),select=$('available-models'),button=$('fetch-models');let revision=0;
    for(const id of ['set-base','set-key'])$(id).addEventListener('input',()=>{revision++;select.replaceChildren(new Option('接口或 Key 已改变，请重新获取',''));select.disabled=true;status.textContent='';});
    button.onclick=async()=>{
      const current=++revision;button.disabled=true;status.textContent='正在获取该接口允许使用的模型…';
      try{const result=await ModelAPI.discover($('set-base').value,$('set-key').value);if(current!==revision)return;
        select.replaceChildren(new Option('请选择模型，不会覆盖当前模型',''),...result.ids.map(id=>new Option(id,id)));select.disabled=false;
        if(result.ids.includes(modelField.value.trim()))select.value=modelField.value.trim();
        status.textContent='已读取 '+result.ids.length+' 个模型。选择后应用；也可以手动填写。';
      }catch(error){if(current===revision)status.textContent=error.message;}finally{button.disabled=false;}
    };
    select.onchange=()=>{if(!select.value)return;modelField.value=select.value;Store.saveSettings({model:select.value});save();status.textContent='已选择：'+select.value;};
    $('btn-test').addEventListener('click',event=>{try{Store.saveSettings({base:$('set-base').value.trim(),key:cleanKey($('set-key').value),model:modelField.value.trim()});}catch(error){event.stopImmediatePropagation();status.textContent=error.message;}},true);
    const body=$('unified-settings-body'),personal=document.createElement('section');personal.className='group';personal.id='personal-settings';
    const storage=document.createElement('section');storage.className='group';storage.id='local-save-settings';storage.innerHTML='<h3>本机存档</h3><p class="hint">聊天和记忆保存在手机内，不会因模型上下文限制自动删除旧记录。原生存档保留校验与恢复副本，仍需足够的手机可用空间。</p><p id="local-save-status" role="status" aria-live="polite"></p><div class="row"><button type="button" class="btn" id="retry-local-save">立即保存</button><button type="button" class="btn" id="export-local-save">导出存档备份</button></div><p class="hint">备份包含聊天、记忆及模型设置，请保存到自己的文件中。</p>';body.prepend(storage);
    const storageStatus=$('local-save-status');
    function refreshSaveStatus(){const state=window.EmptyBoxPersistence?.snapshot();storageStatus.textContent=state?.error?'尚未保存：'+state.error:state?.pending?'正在保存到本机…':state?.native?'存档位置：本机应用文件 · 已启用恢复副本':'存档位置：网页本地存储';}
    $('retry-local-save').onclick=async()=>{try{Store.flush();await window.EmptyBoxPersistence?.whenSaved();refreshSaveStatus();}catch(error){storageStatus.textContent='保存未完成：'+error.message;}};
    $('export-local-save').onclick=async()=>{const b=$('export-local-save');b.disabled=true;try{Store.flush();await window.EmptyBoxPersistence?.whenSaved();const result=await request('state.export');storageStatus.textContent=result?.shared?'已通过系统分享面板导出存档':'已取消导出，存档未修改';}catch(error){storageStatus.textContent='导出未完成：'+error.message;}finally{b.disabled=false;}};refreshSaveStatus();
    personal.innerHTML='<h3>个人资料与称呼</h3><p class="hint">一份资料用于聊天、群聊和陪伴，原聊天与记忆保留。</p>'+['load','zuo','lin'].map((id,i)=>'<label>'+['Load','左见','林创'][i]+' 对你的称呼<input id="profile-name-'+id+'" maxlength="40" autocomplete="nickname"></label>').join('')+'<label>生日（可选）<input id="profile-birthday" placeholder="MM-DD" maxlength="5" inputmode="numeric"></label><div class="avatar-editor"><img id="profile-avatar-preview" alt="我的头像"><label class="btn">选择头像<input id="profile-avatar" type="file" accept="image/*" hidden></label><button class="btn ghost" id="profile-remove-avatar">移除头像</button></div><details><summary>角色头像与 Load 的喜好</summary>'+Object.keys(voices).map((cid,i)=>'<div class="avatar-editor"><img id="profile-avatar-'+cid+'-preview" alt="'+['Load','左见','林创'][i]+'头像"><label class="btn">更换'+['Load','左见','林创'][i]+'头像<input id="profile-avatar-'+cid+'" type="file" accept="image/*" hidden></label><button class="btn ghost" data-remove-avatar="'+cid+'">移除</button></div>').join('')+favorites.map(([key,label])=>'<label>'+label+'<input id="profile-favorite-'+key+'" maxlength="80"></label>').join('')+'</details>';
    body.insertBefore(personal,body.firstChild);
    const behavior=document.createElement('section');behavior.className='group';behavior.id='behavior-settings';
    behavior.innerHTML='<h3>聊天与陪伴</h3>'+[['proactiveCalls','角色主动来电'],['sleepReminder','23 点后睡眠提醒'],['jealousy','Load 吃醋互动'],['spriteFull','聊天立绘全屏'],['background','后台消息（由 iOS 调度）']].map(([key,label])=>'<label class="toggle-row"><span>'+label+'</span><input id="profile-'+key+'" type="checkbox"></label>').join('')+'<p class="hint">后台唤醒由 iOS 决定，不保证固定间隔。</p>';
    body.insertBefore(behavior,$('voice-settings-group').nextSibling);
    const appearance=document.createElement('section');appearance.className='group';appearance.innerHTML='<h3>显示与阅读</h3><label>外观<select id="ui-appearance"><option value="dark">深色 · 原版氛围</option><option value="light">浅色</option><option value="system">跟随系统</option></select></label><label>文字大小<select id="ui-text-size"><option value="1">标准</option><option value="1.15">较大</option><option value="1.3">更大</option></select></label><p class="hint">同时跟随 iPhone 的文字大小设置，长内容可以滚动查看。</p>';
    body.insertBefore(appearance,behavior.nextSibling);
    const homeVideo=document.createElement('div');homeVideo.innerHTML='<label class="toggle-row"><span>首页人物视频</span><input id="ui-home-videos" type="checkbox" aria-describedby="home-video-setting-hint"></label><p class="hint" id="home-video-setting-hint">开启后回到首页，3 秒后按 Load、左见、林创顺序静音循环；关闭后恢复原静态头像。</p><p class="hint" id="home-video-setting-status" role="status" aria-live="polite"></p>';
    appearance.append(homeVideo);
    $('ui-home-videos').checked=prefs().homeVideos!==false;
    const videoStatus=()=>{const snapshot=window.HomeCardVideos?.snapshot();$('home-video-setting-status').textContent=snapshot?.error||'';};
    $('ui-home-videos').onchange=()=>{Store.saveSettings({homeVideos:$('ui-home-videos').checked});save();document.dispatchEvent(new Event('home-video-setting'));videoStatus();};
    document.addEventListener('home-video-state',videoStatus);

    $('ui-appearance').onchange=()=>{Store.saveSettings({appearance:$('ui-appearance').value});applyAppearance();save();};
    $('ui-text-size').onchange=()=>{Store.saveSettings({textScale:Number($('ui-text-size').value)});applyAppearance();save();};
    const foot=document.createElement('div');foot.className='settings-save';foot.innerHTML='<p id="settings-save-status" role="status" aria-live="polite"></p><button class="btn primary" id="save-unified-settings">保存设置</button>';
    body.append(foot);$('save-unified-settings').onclick=()=>{try{savePreferences();}catch(e){$('settings-save-status').textContent=e.message;}};
    for(const cid of ['self',...Object.keys(voices)]){
      const input=$('profile-avatar'+(cid==='self'?'':'-'+cid));input.onchange=async()=>{try{if(!input.files?.[0])return;const url=await compressImage(input.files[0]);const cp={...profile()};if(cid==='self')cp.avatar=url;else cp.charAvatars={...cp.charAvatars,[cid]:url};Store.saveSettings({companionProfile:cp});save();$('profile-avatar'+(cid==='self'?'':'-'+cid)+'-preview').src=url;}catch(e){IOSBridge.toast(e.message);}finally{input.value='';}};
    }
    $('profile-remove-avatar').onclick=()=>{Store.saveSettings({companionProfile:{...profile(),avatar:''}});save();$('profile-avatar-preview').src='icons/icon-192.png';};
    personal.querySelectorAll('[data-remove-avatar]').forEach(button=>button.onclick=()=>{const cid=button.dataset.removeAvatar;Store.saveSettings({companionProfile:{...profile(),charAvatars:{...profile().charAvatars,[cid]:''}}});save();$('profile-avatar-'+cid+'-preview').src='Companion/sprites/'+cid+'_normal.webp';});
    const bg=document.createElement('div');bg.className='row';bg.innerHTML='<label class="btn">更换聊天背景<input id="unified-chat-bg" type="file" accept="image/*" hidden></label><button class="btn ghost" id="unified-clear-bg">恢复默认聊天背景</button>';behavior.append(bg);
    $('unified-chat-bg').onchange=async e=>{try{if(!e.target.files?.[0])return;const url=await compressImage(e.target.files[0]);Store.saveSettings({companionProfile:{...profile(),chatBg:url}});save();IOSBridge.toast('聊天背景已保存');}catch(error){IOSBridge.toast(error.message);}finally{e.target.value='';}};
    $('unified-clear-bg').onclick=()=>{Store.saveSettings({companionProfile:{...profile(),chatBg:''}});save();IOSBridge.toast('已恢复默认聊天背景');};
    $('btn-stop-voice').onclick=()=>{stopSpeech();$('voice-status').textContent='已停止';};
    const system=document.createElement('label');system.innerHTML='剧情与日程配音<select id="ios-voice-mode"><option value="japanese">日语角色配音（共用上方配置）</option><option value="off">关闭剧情配音</option><option value="system">系统中文朗读</option><option value="deepseek">旧服务商 TTS（未验证）</option></select>';
    $('voice-settings-group').append(system);$('ios-voice-mode').value=storyMode();$('ios-voice-mode').onchange=()=>{const mode=$('ios-voice-mode').value;Store.saveSettings({storyVoiceMode:mode,voiceMode:['system','deepseek'].includes(mode)?mode:'off'});save();stopSpeech();request('stop').catch(()=>{});};
    const storyHint=document.createElement('p');storyHint.className='hint';storyHint.textContent='剧情与日程中的角色台词显示完成后播放，点击快进也会触发；使用同一模型翻译和 MiniMax Key。日语模式需开启上方“启用日语配音”。';system.after(storyHint);
    // Hidden usage controls describe a platform gap, not a usable permission request.
    const usage=$('btn-perm-usage')?.closest('.mem-item');if(usage){usage.classList.add('platform-note');$('btn-perm-usage').disabled=true;$('btn-perm-usage').textContent='iOS 暂不支持';}
    for(const b of document.querySelectorAll('button.icon-btn'))if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.title||b.textContent.trim()||'操作');
    refreshSettings();
  }
  function compressImage(file){return new Promise((resolve,reject)=>{if(file.size>20_000_000){reject(new Error('图片超过20MB，请选择较小的图片'));return;}const reader=new FileReader();reader.onerror=()=>reject(new Error('图片读取失败，请重新选择'));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error('不是可读取的图片'));img.onload=()=>{const canvas=document.createElement('canvas'),scale=Math.min(1,400/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.85));};img.src=reader.result;};reader.readAsDataURL(file);});}
  async function testVoice(){
    const token=++lastTest,b=$('btn-test-voice');b.disabled=true;
    try{savePreferences();const result=await request('minimax.tts',{key:cleanKey($('set-minimax').value),region:$('set-voice-region').value,text:'来てくれたんだ。ずっと待っていた。',voice:voices[$('set-voice-character').value],model:'speech-02-hd',speed:.95});
      if(token!==lastTest)return;await request('voice.play',{data:result.data});
    }finally{b.disabled=false;}
  }
  function stopSpeech(){generation++;lastTest++;storyPipeline.stop();request('voice.stop').catch(()=>{});}
  function storyMode(){return prefs().storyVoiceMode||(prefs().voiceEnabled?'japanese':prefs().voiceMode||'off');}
  async function playStoryLine(line){
    if(!line?.text?.trim())return;
    const mode=storyMode();if(mode==='off')return;
    if(mode==='japanese'){
      if(!prefs().voiceEnabled)return;
      if(!cleanKey(prefs().minimaxKey))throw new Error('剧情日语配音需要在设置填写 MiniMax Key');
      return speak(line.cid,line.text,line.prepared);
    }
    const character=window.CHARACTERS?.[line.cid];if(character)Voice.speak(character,line.text);
  }
  function resolveSpeechVoice(cid,perCharacter=false){const id=characterIDs[cid]||cid;if(!Object.prototype.hasOwnProperty.call(voices,id))throw new Error('配音角色映射无效');const cp=prefs().companionProfile||{};return perCharacter?(cp.voices?.[id]||voices[id]):voices[id];}
  const speechServices={
    translate:async (text,options={})=>{
      const p=prefs();if(!p.key)throw new Error('日文翻译需要模型 Key，请到设置填写');
      const raw=await NativeHttp.post(ModelAPI.url(p.base),JSON.stringify({'Content-Type':'application/json',Authorization:'Bearer '+cleanKey(p.key)}),JSON.stringify({model:p.model,messages:[{role:'system',content:'将台词翻译为自然日语，只输出译文，不解释。'},{role:'user',content:text}],temperature:.3,max_tokens:600}),options);
      const json=JSON.parse(raw);if(json.error)throw new Error('日文翻译失败，请检查模型接口设置');
      const translated=json.choices?.[0]?.message?.content?.trim();if(!translated)throw new Error('翻译没有返回内容，请重试');return translated;
    },
    synthesize:(cid,text,options={})=>{
      const p=prefs(),id=characterIDs[cid]||cid,voice=resolveSpeechVoice(cid,options.perCharacter===true);
      return request('minimax.tts',{key:cleanKey(p.minimaxKey),region:p.minimaxRegion||'cn',text,voice,model:'speech-02-hd',speed:options.perCharacter?(id==='zj'?.88:id==='lc'?.90:.95):.95,...(options.scope?{scope:options.scope}:{})});
    }
  };
  const storyPipeline=SpeechPipeline.create({...speechServices,play:audio=>request('voice.play',{data:audio.data}),limit:24});
  function prepareStoryLine(line){
    const p=prefs();if(!line?.text?.trim()||storyMode()!=='japanese'||!p.voiceEnabled||!cleanKey(p.minimaxKey))return null;
    return storyPipeline.prepare(line.cid,[line.text],JSON.stringify([p.base,p.model,p.key,p.minimaxKey,p.minimaxRegion]));
  }
  async function speak(cid,text,prepared=null){
    if(!prefs().voiceEnabled||!cleanKey(prefs().minimaxKey))return;
    const run=++generation,job=prepared||prepareStoryLine({cid,text});
    if(job&&run===generation)await job.play();
  }

  window.UnifiedUI={speechServices,resolveSpeechVoice,openRoute,openChat,refreshSettings,savePreferences,testVoice,speak,stopSpeech,storyMode,playStoryLine,prepareStoryLine,applyAppearance,compressImage};
  $('activity-grid').addEventListener('click',e=>{const b=e.target.closest('[data-route]');if(b)openRoute(b.dataset.route);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();});
  window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change',applyAppearance);
  window.__iosAppearance=snapshot=>{window.__iosTextScale=snapshot.textScale||1;applyAppearance();};
  buildSettings();applyAppearance();
})();

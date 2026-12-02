const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {webkit,chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),web=path.join(root,'EmptyBox/Resources/Web'),out=path.join(root,'analysis/ui221');fs.mkdirSync(out,{recursive:true});
const mime={'.js':'application/javascript','.css':'text/css','.html':'text/html;charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.jpg':'image/jpeg','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const p=path.resolve(web,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(web+path.sep)){res.writeHead(403).end();return;}fs.readFile(p,(e,b)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});res.end(b);});});
const cases=[];async function test(n,fn){try{const detail=await fn();cases.push({name:n,status:'PASS',detail});console.log('PASS',n);}catch(e){cases.push({name:n,status:'FAIL',error:e.stack});throw e;}}
async function run(name,engine,base){
 const browser=await engine.launch({headless:true,...(name==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{})});
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'zh-CN',isMobile:true,hasTouch:true});const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>{
   window.__calls=[];window.__ttsFail=false;
   if(!localStorage.getItem('emptybox.daily.v3'))localStorage.setItem('emptybox.daily.v3',JSON.stringify({settings:{profile:{onboarded:true,names:{load:'原称呼',zuo:'原左见',lin:'原林创'},prefs:[],ai:false},key:'',base:'https://model.fixture.invalid/v1',model:'deepseek-chat',proactive:false,companionProfile:{minimaxKey:'old-minimax-fixture',voiceEnabled:true,proactive:false,proactiveCalls:false,sleepReminder:false,avatar:'',birthday:'03-15'}},chats:{load:[{role:'user',text:'原聊天保留',ts:1000}],zuo:[],lin:[]},memories:{load:[{t:'原记忆保留',ts:1}]},day:{index:17,key:'fixture',night:{}},customCG:{load:[],zuo:[],lin:[]},unknown:{keep:42}}));
   window.webkit={messageHandlers:{emptybox:{postMessage(m){window.__calls.push(m);let value=true,error=null;
    if(m.action==='minimax.tts'){if(window.__ttsFail)error='MiniMax 鉴权失败（200/1004），请检查服务区域';else value={data:'SUQz',bytes:3,type:'audio/mpeg'};}
    if(m.action==='voice.play')value=true;
    if(m.action==='http')value={status:200,text:JSON.stringify({choices:[{message:{content:'こんにちは。'}}]})};
    if(m.action==='http.request')value={status:200,headers:{'content-type':'application/json'},bodyBase64:btoa(JSON.stringify({choices:[{message:{content:'[emotion:normal]fixture'}}]}))};
    if(m.action==='http.request'&&m.args.method==='GET')value=window.__modelsFail?{status:401,text:JSON.stringify({error:{message:'fixture unauthorized'}})}:{status:200,text:JSON.stringify({data:[{id:'relay-chat-b'},{id:'relay-chat-a'},{id:'relay-chat-a'}]})};
    if(m.action==='local.reply')value={text:'离线桥接夹具',emotion:'neutral'};
    if(m.action==='companion.pending')value=[];
    if(m.action==='notifications.status'||m.action==='notifications.request')value=false;
    setTimeout(()=>window.__iosReply?.({id:m.id,value,error}),1);
   }}}};
 });
 await context.addInitScript({path:path.join(root,'EmptyBox/Resources/ios-bridge.js')});
 try{
 await test(name+':old-voice-config-migrates-without-touching-saves',async()=>{await page.goto(base+'/index.html');await page.waitForFunction(()=>window.UnifiedUI&&document.querySelector('#screen-home.active'));const r=await page.evaluate(()=>({s:Store.settings(),root:Store.state}));assert.equal(r.s.minimaxKey,'old-minimax-fixture');assert.equal(r.s.voiceEnabled,true);assert.equal(r.root.chats.load[0].text,'原聊天保留');assert.equal(r.root.memories.load[0].t,'原记忆保留');assert.equal(r.root.unknown.keep,42);});
 await test(name+':home-videos-wait-three-seconds-and-play-inside-corresponding-cards-in-order',async()=>{
  await page.evaluate(()=>{window.__videoEvents=[];const seenVideos=new WeakSet();document.addEventListener('playing',e=>{if(e.target.matches('.home-card-video')&&!seenVideos.has(e.target)){seenVideos.add(e.target);__videoEvents.push({character:e.target.dataset.character,at:performance.now(),src:e.target.currentSrc,count:document.querySelectorAll('.home-card-video[src]').length,muted:e.target.muted,inline:e.target.playsInline});}},true);window.__videoStart=performance.now();HomeCardVideos.reset();});
  await page.waitForTimeout(2200);assert.equal(await page.locator('.home-card-video[src]').count(),0);
  await page.waitForFunction(()=>__videoEvents.length>=1,null,{timeout:10000});
  let first=await page.evaluate(()=>__videoEvents[0]);assert.ok(first.at-(await page.evaluate(()=>__videoStart))>=2900);assert.equal(first.character,'load');
  await page.waitForTimeout(1100);await page.screenshot({path:path.join(out,name+'-card-video-load.png')});
  await page.waitForFunction(()=>__videoEvents.length>=4,null,{timeout:24000});
  const sequence=await page.evaluate(()=>__videoEvents.slice(0,4));assert.deepEqual(sequence.map(x=>x.character),['load','zuo','lin','load']);assert.ok(sequence.every(x=>x.count===1&&x.muted&&x.inline));
  for(const item of sequence)assert.ok(item.src.endsWith('/'+item.character+'.mp4'));
  assert.equal(await page.locator('#cards .card[data-character=load] video').count(),1);
  await page.evaluate(()=>HomeCardVideos.setCovered(true));assert.equal(await page.locator('.home-card-video[src]').count(),0);
  await page.waitForTimeout(500);assert.equal(await page.locator('.home-card-video').count(),0);await page.evaluate(()=>HomeCardVideos.setCovered(false));
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('.home-card-video')?.currentTime>.1,null,{timeout:7000});assert.equal(await page.locator('.home-card-video[src]').count(),1);await page.emulateMedia({reducedMotion:'no-preference'});
  return {sequence,scope:'Real supplied MP4 decoding in browser; no physical iPhone claim'};
 });
 await test(name+':single-settings-video-toggle-removes-card-buttons-and-persists-off-across-reload',async()=>{
  assert.equal(await page.locator('#cards .card-video-control').count(),0,'No play/pause controls belong on character cards');
  await page.click('#btn-settings');assert.equal(await page.locator('#ui-home-videos').isChecked(),true);
  await page.uncheck('#ui-home-videos');assert.equal(await page.evaluate(()=>Store.settings().homeVideos),false);
  await page.click('#btn-settings-back');await page.waitForTimeout(3300);assert.equal(await page.locator('.home-card-video,.card-video-poster').count(),0);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.UnifiedUI&&document.querySelector('#screen-home.active'));await page.waitForTimeout(3200);assert.equal(await page.locator('.home-card-video,.card-video-poster').count(),0);
  await page.click('#btn-settings');assert.equal(await page.locator('#ui-home-videos').isChecked(),false);
  await page.check('#ui-home-videos');await page.emulateMedia({reducedMotion:'reduce'});await page.click('#btn-settings-back');
  await page.waitForFunction(()=>document.querySelector('.card-video-playing[data-character=load] video')?.currentTime>.2,null,{timeout:8000});
  assert.equal(await page.locator('#cards .card-video-control').count(),0);assert.equal(await page.locator('.home-card-video[src]').count(),1);
  await page.emulateMedia({reducedMotion:'no-preference'});
  return 'Actual persisted settings switch: off unloads all video layers; on autoplays, including Reduce Motion with simplified transitions';
 });
 await test(name+':cold-home-autostarts-without-reset-and-duplicate-resume-does-not-delay',async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.HomeCardVideos&&document.querySelector('#screen-home.active'));
  for(let i=0;i<4;i++){await page.waitForTimeout(500);await page.evaluate(()=>HomeCardVideos.setCovered(false));}
  await page.waitForFunction(()=>document.querySelector('.card-video-playing[data-character=load] video')?.currentTime>.2,null,{timeout:6000});
  assert.equal(await page.locator('#cards .card-video-control').count(),0);
  await page.evaluate(()=>HomeCardVideos.setCovered(true));assert.equal(await page.locator('.home-card-video[src]').count(),0);await page.evaluate(()=>HomeCardVideos.setCovered(false));
 });
 await test(name+':one-home-direct-chat-and-four-task-entries',async()=>{assert.equal(await page.locator('#cards .card').count(),3);assert.equal(await page.locator('#activity-grid [data-route]').count(),4);assert.equal(await page.locator('.companion-entries').count(),0);await page.locator('#cards .card').first().click();await page.waitForTimeout(30);assert.equal(await page.evaluate(()=>__calls.filter(x=>x.action==='companion.open').at(-1).args.route),'chat-load');for(const route of ['group','date','listen','sleep']){await page.locator('[data-route='+route+']').click();await page.waitForTimeout(10);assert.equal(await page.evaluate(()=>__calls.filter(x=>x.action==='companion.open').at(-1).args.route),route);}});
 await test(name+':story-and-schedule-still-reachable',async()=>{await page.locator('.story-entry').first().click();assert.equal(await page.locator('#place-modal').isVisible(),true);await page.click('#place-close');});
 await test(name+':settings-retain-names-avatar-birthday-preferences',async()=>{await page.click('#btn-settings');await page.fill('#profile-name-load','新称呼');await page.fill('#profile-birthday','04-12');await page.fill('#set-key','Bearer fixture-chat');await page.fill('#set-minimax','Bearer fixture-voice');await page.selectOption('#set-voice-region','global');await page.fill('#set-model','fixture-model');await page.check('#profile-jealousy');await page.click('#save-unified-settings');const r=await page.evaluate(()=>Store.state);assert.equal(r.settings.key,'fixture-chat');assert.equal(r.settings.minimaxKey,'fixture-voice');assert.equal(r.settings.minimaxRegion,'global');assert.equal(r.settings.companionProfile.birthday,'04-12');assert.equal(r.settings.profile.names.load,'新称呼');assert.equal(r.settings.companionProfile.jealousy,true);assert.equal(r.unknown.keep,42);});
 await test(name+':avatar-is-real-file-upload-and-background-remains-available',async()=>{await page.setInputFiles('#profile-avatar',path.join(web,'icons/icon-192.png'));await page.waitForFunction(()=>String(Store.settings().companionProfile.avatar||'').startsWith('data:image/'));await page.setInputFiles('#unified-chat-bg',path.join(web,'icons/icon-192.png'));await page.waitForFunction(()=>String(Store.settings().companionProfile.chatBg||'').startsWith('data:image/'));});
 await test(name+':invalid-date-does-not-overwrite-valid-settings',async()=>{await page.fill('#profile-birthday','02-31');await page.click('#save-unified-settings');assert.match(await page.locator('#settings-save-status').textContent(),/日期不存在/);assert.equal(await page.evaluate(()=>Store.settings().companionProfile.birthday),'04-12');await page.fill('#profile-birthday','04-12');});
 await test(name+':three-japanese-voices-and-real-error-state-fixtures',async()=>{for(const cid of ['load','zj','lc']){await page.selectOption('#set-voice-character',cid);await page.click('#btn-test-voice');await page.waitForFunction(()=>!document.getElementById('btn-test-voice').disabled);const r=await page.evaluate(()=>__calls.filter(x=>x.action==='minimax.tts').at(-1));assert.equal(r.args.key,'fixture-voice');assert.equal(r.args.region,'global');assert.ok(r.args.voice.startsWith('Japanese_'));assert.match(r.args.text,/[ぁ-んァ-ン]/);assert.equal(await page.locator('#voice-status').textContent(),'试听完成');}await page.evaluate(()=>__ttsFail=true);await page.click('#btn-test-voice');await page.waitForFunction(()=>!document.getElementById('btn-test-voice').disabled);assert.match(await page.locator('#voice-status').textContent(),/鉴权失败/);await page.evaluate(()=>__ttsFail=false);return 'Explicit native protocol fixtures, not live provider/audio validation';});
 await test(name+':layout-dark-light-large-text-across-phone-widths',async()=>{
  const measurements=[];
  for(const width of [320,390,414]){
   await page.setViewportSize({width,height:896});
   for(const theme of ['dark','light']){
    await page.selectOption('#ui-appearance',theme);await page.selectOption('#ui-text-size','1.3');
    const r=await page.evaluate(()=>{const g=document.getElementById('unified-settings-body');return{client:g.clientWidth,scroll:g.scrollWidth,theme:document.documentElement.dataset.theme,font:getComputedStyle(document.getElementById('set-key')).fontSize};});
    assert.ok(r.scroll<=r.client+2,JSON.stringify({width,...r}));assert.equal(r.theme,theme);assert.ok(parseFloat(r.font)>16);measurements.push({width,...r});
   }
  }
  await page.setViewportSize({width:390,height:844});await page.selectOption('#ui-text-size','1');await page.selectOption('#ui-appearance','dark');await page.locator('#unified-settings-body').evaluate(n=>n.scrollTop=0);await page.screenshot({path:path.join(out,name+'-settings-dark.png')});
  await page.selectOption('#ui-appearance','light');await page.locator('#unified-settings-body').evaluate(n=>n.scrollTop=0);await page.screenshot({path:path.join(out,name+'-settings-light.png')});await page.selectOption('#ui-appearance','dark');
  await page.click('#btn-settings-back');await page.screenshot({path:path.join(out,name+'-home-dark.png')});return measurements;
 });
 await test(name+':companion-direct-route-one-home-and-one-settings',async()=>{await context.addInitScript(()=>window.__UNIFIED_COMPANION_HOST__=true);await page.evaluate(()=>{Store.saveSettings({companionProfile:{...Store.settings().companionProfile,chatBg:''}});IOSBridge.flush();});await page.goto(base+'/Companion/index.html#chat-load');await page.waitForFunction(()=>window.__companionRouteReady);assert.equal(await page.locator('#screen-home').isVisible(),false);assert.equal(await page.locator('#screen-chat').isVisible(),true);assert.equal(await page.locator('#tabbar').isVisible(),false);assert.equal(await page.locator('#screen-moments').count(),0);const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('eb_profile_v1')));assert.equal(p.minimaxKey,'fixture-voice');assert.equal(p.minimaxRegion,'global');await page.click('#settingsBtn');await page.waitForTimeout(30);assert.ok(await page.evaluate(()=>__calls.some(x=>x.action==='companion.close'&&x.args.openSettings)));return 'Actual native presentation/return is tested separately in XCTest UI';});
 await test(name+':companion-keyboard-sprite-stays-put',async()=>{await page.evaluate(()=>{CompanionFeatures.state.profile.spriteFull=false;});await page.fill('#input','键盘布局测试');const before=await page.locator('#sprite').boundingBox();await page.evaluate(()=>__iosKeyboard({layoutHeight:844,height:340}));const after=await page.locator('#sprite').boundingBox();assert.ok(before&&after);assert.ok(after.y>=0);assert.ok(after.height>0);await page.evaluate(()=>__iosKeyboard({layoutHeight:844,height:0}));await page.screenshot({path:path.join(out,name+'-chat.png')});});
 await test(name+':reported-222-proactive-switch-and-removed-permissions',async()=>{
 await page.goto(base+'/index.html');await page.waitForFunction(()=>window.UnifiedUI);await page.click('#btn-settings');
 assert.equal(await page.locator('#btn-perm-usage,#btn-perm-notif').count(),0);assert.ok(!(await page.locator('#unified-settings-body').innerText()).includes('手机权限'));
 await page.evaluate(()=>Store.saveSettings({proactive:true}));await page.click('#btn-proactive');assert.equal(await page.evaluate(()=>Store.settings().proactive),false);
 await page.click('#save-unified-settings');assert.equal(await page.evaluate(()=>Store.settings().proactive),false);await page.reload();await page.waitForFunction(()=>window.UnifiedUI);assert.equal(await page.evaluate(()=>Store.settings().proactive),false);
 await page.click('#btn-settings');assert.match(await page.locator('#btn-proactive').innerText(),/关/);await page.click('#btn-proactive');assert.equal(await page.evaluate(()=>Store.settings().proactive),true);
});
 await test(name+':reported-222-three-casts-full-small-keyboard-visible',async()=>{
 const measurements=[];
 for(const width of [320,414])for(const cid of ['load','zj','lc']){
  await page.setViewportSize({width,height:width===320?568:896});await page.goto(base+'/Companion/index.html#chat-'+cid);await page.waitForFunction(()=>window.__companionRouteReady);
  await page.evaluate(()=>{CompanionFeatures.state.profile.spriteFull=false;document.body.classList.remove('art-full','sprite-full');});
  for(const full of [false,true]){
   if(full)await page.click('#spriteMode');
   for(const keyboard of [0,260]){
    await page.evaluate(height=>__iosKeyboard({layoutHeight:innerHeight,height}),keyboard);
    const r=await page.evaluate(()=>{const rect=id=>{const r=document.querySelector(id).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};return{input:rect('#input'),composer:rect('.composer'),stage:rect('.stage'),conversation:rect('.conversation'),height:innerHeight,visible:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--companion-visible'))};});
    assert.ok(r.input.y>=0&&r.input.bottom<=r.visible+2,JSON.stringify({width,cid,full,keyboard,...r}));assert.ok(r.input.w>=70,JSON.stringify(r));assert.ok(r.stage.h>(full?200:50),JSON.stringify(r));
    if(full&&!keyboard)assert.ok(r.conversation.y>r.stage.y+r.stage.h*.75,JSON.stringify(r));measurements.push({width,cid,full,keyboard,...r});
   }
   await page.evaluate(()=>__iosKeyboard({layoutHeight:innerHeight,height:0}));
   if(full&&cid==='load')await page.screenshot({path:path.join(out,name+'-222-full-'+width+'.png')});
  }
 }
 return measurements;
});
 await test(name+':story-japanese-completed-lines-three-speakers-and-off',async()=>{
 await page.goto(base+'/index.html');await page.waitForFunction(()=>window.UnifiedUI);
 await page.evaluate(()=>{Store.saveSettings({voiceEnabled:true,minimaxKey:'story-voice-fixture',key:'story-model-fixture',base:'https://story.fixture.invalid/',model:'story-model',storyVoiceMode:'japanese',proactive:false});window.__storyVoiceEvents=[];const original=UnifiedUI.playStoryLine;UnifiedUI.playStoryLine=async line=>{__storyVoiceEvents.push(line);return original(line);};});
 const voices={load:'Japanese_IntellectualSenior',zuo:'Japanese_SportyStudent',lin:'Japanese_InnocentBoy'};
 for(const cid of ['load','zuo','lin']){
  await page.evaluate(()=>{window.__storyVoiceEvents=[];window.__calls=[];});
  await page.evaluate(id=>{Store.setChat(id,[]);window.__openPlace(id);const place=World.currentPlace(id);const buttons=[...document.querySelectorAll('#place-modal .place-btn')];(place.id==='home'?buttons[0]:buttons.find(b=>b.textContent.includes('他在这里'))).click();},cid);
  await page.waitForFunction(()=>document.querySelector('#screen-chat.active')&&document.getElementById('line-text').dataset.storyRole==='char'&&document.getElementById('line-text').textContent.length>0);
  await page.locator('#line-view').click();
  await page.waitForFunction(()=>__storyVoiceEvents.length>0&&__calls.some(c=>c.action==='voice.play'));
  const events=await page.evaluate(()=>__storyVoiceEvents);assert.ok(events.length>=1);const last=events.at(-1);assert.ok(last.text.length>0);assert.equal(last.cid,cid);
  const tts=await page.evaluate(()=>__calls.filter(c=>c.action==='minimax.tts').at(-1));assert.equal(tts.args.voice,voices[cid]);
  const translate=await page.evaluate(()=>__calls.filter(c=>c.action==='http').at(-1));assert.equal(translate.args.url,'https://story.fixture.invalid/v1/chat/completions');
  const lineId=last.id;await page.waitForTimeout(100);assert.equal((await page.evaluate(()=>__storyVoiceEvents)).filter(x=>x.id===lineId).length,1);
  await page.evaluate(()=>window.__backHandler());
 }
 await page.evaluate(()=>{Store.saveSettings({storyVoiceMode:'off'});window.__calls=[];});await page.evaluate(()=>UnifiedUI.playStoryLine({id:'off',cid:'load',text:'关闭测试'}));assert.equal(await page.evaluate(()=>__calls.some(c=>c.action==='minimax.tts')),false);
 await page.click('#btn-settings');assert.equal(await page.inputValue('#ios-voice-mode'),'off');await page.selectOption('#ios-voice-mode','japanese');assert.equal(await page.evaluate(()=>Store.settings().storyVoiceMode),'japanese');
 return 'Real story UI -> completed-line trigger -> translation/TTS/playback protocol fixtures. Provider credentials not used.';
});
 await test(name+':story-speech-prepares-before-typewriter-completion-and-reuses-prepared-audio',async()=>{
  await page.goto(base+'/index.html');await page.waitForFunction(()=>window.UnifiedUI);await page.evaluate(()=>{Store.saveSettings({voiceEnabled:true,minimaxKey:'prefetch-voice-fixture',key:'prefetch-model-fixture',storyVoiceMode:'japanese',proactive:false});window.__calls=[];window.__storyPlayed=[];const original=UnifiedUI.playStoryLine;UnifiedUI.playStoryLine=line=>{__storyPlayed.push(line.id);return original(line);};window.__openPlace('load');const place=World.currentPlace('load');const buttons=[...document.querySelectorAll('#place-modal .place-btn')];(place.id==='home'?buttons[0]:buttons.find(b=>b.textContent.includes('他在这里'))).click();});
  await page.waitForFunction(()=>__calls.some(c=>c.action==='minimax.tts'));
  const prepared=await page.evaluate(()=>({tts:__calls.filter(c=>c.action==='minimax.tts').length,playing:__storyPlayed.length,hint:document.getElementById('line-hint').hidden}));assert.equal(prepared.playing,0,'Translation/TTS must prepare before display completion but never speak early');assert.equal(prepared.hint,true);
  await page.locator('#line-view').click();await page.waitForFunction(()=>__calls.some(c=>c.action==='voice.play'));
  assert.equal(await page.evaluate(()=>__calls.filter(c=>c.action==='minimax.tts').length),prepared.tts,'Completion must reuse prepared audio');await page.evaluate(()=>window.__backHandler());return prepared;
 });
 await test(name+':model-relay-path-discovery-select-and-error',async()=>{
 await page.goto(base+'/index.html');await page.waitForFunction(()=>window.UnifiedUI&&window.ModelAPI);await page.click('#btn-settings');
 const urls=await page.evaluate(()=>['https://relay.fixture.invalid','https://relay.fixture.invalid/','https://relay.fixture.invalid/v1','https://relay.fixture.invalid/v1/chat/completions','https://relay.fixture.invalid/chat/completions'].map(base=>({chat:ModelAPI.url(base),models:ModelAPI.url(base,'models')})));
 for(const row of urls){assert.equal(row.chat,'https://relay.fixture.invalid/v1/chat/completions');assert.equal(row.models,'https://relay.fixture.invalid/v1/models');}
 await page.fill('#set-base','https://relay.fixture.invalid/');await page.fill('#set-key','Bearer fixture-relay');await page.fill('#set-model','original-custom-model');await page.click('#fetch-models');await page.waitForFunction(()=>!document.getElementById('fetch-models').disabled);
 assert.equal(await page.locator('#available-models option').count(),3);assert.equal(await page.inputValue('#set-model'),'original-custom-model');
 const call=await page.evaluate(()=>__calls.filter(c=>c.action==='http.request'&&c.args.method==='GET').at(-1));assert.equal(call.args.url,'https://relay.fixture.invalid/v1/models');assert.equal(call.args.headers.Authorization,'Bearer fixture-relay');
 await page.selectOption('#available-models','relay-chat-a');assert.equal(await page.inputValue('#set-model'),'relay-chat-a');assert.equal(await page.evaluate(()=>Store.settings().model),'relay-chat-a');
 await page.click('#btn-test');await page.waitForFunction(()=>document.getElementById('test-status').textContent.includes('连接成功'));assert.equal(await page.evaluate(()=>__calls.filter(c=>c.action==='http').at(-1).args.url),'https://relay.fixture.invalid/v1/chat/completions');
 await page.evaluate(()=>window.__modelsFail=true);await page.click('#fetch-models');await page.waitForFunction(()=>!document.getElementById('fetch-models').disabled);assert.match(await page.locator('#models-status').innerText(),/401/);assert.equal(await page.inputValue('#set-model'),'relay-chat-a');
 await page.fill('#set-base','https://another.fixture.invalid/custom/v2');assert.equal(await page.locator('#available-models').isDisabled(),true);assert.equal(await page.evaluate(()=>ModelAPI.url('https://another.fixture.invalid/custom/v2')),'https://another.fixture.invalid/custom/v2/chat/completions');
 return 'Explicit response fixtures; no real user key or billable generation used';
});
 await test(name+':no-uncaught-errors' ,async()=>assert.deepEqual(errors,[]));
 }catch(e){await page.screenshot({path:path.join(out,name+'-failure.png')}).catch(()=>{});console.error(await page.evaluate(()=>({title:document.title,fatal:document.getElementById('fatal-box')?.textContent,errors:window.__companionErrors,status:document.getElementById('settings-save-status')?.textContent})));throw e;}finally{await context.close();await browser.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const base='http://127.0.0.1:'+server.address().port;if(process.env.TEST_ENGINE!=='chromium')await run('webkit',webkit,base);if(process.env.TEST_ENGINE!=='webkit')await run('chromium',chromium,base);}catch(e){console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,process.env.TEST_ENGINE?'results-'+process.env.TEST_ENGINE+'.json':'results.json'),JSON.stringify({cases,executedAt:new Date().toISOString(),nativeAndProviderResponses:'EXPLICIT FIXTURES',physicalDevice:'NOT EXECUTED'},null,2));server.close();}})();

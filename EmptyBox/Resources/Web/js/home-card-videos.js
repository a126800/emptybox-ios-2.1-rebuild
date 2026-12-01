/* One muted decoder, visible still previews and explicit playback recovery. */
(() => {
  'use strict';
  const order=['load','zuo','lin'],names={load:'Load',zuo:'左见',lin:'林创'};
  const home=document.getElementById('screen-home'),cards=document.getElementById('cards');
  if(!home||!cards)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let player=null,delay=null,watchdog=null,transition=null,index=0,covered=false,epoch=0,activeCard=null,suspended=false;
  const eligible=()=>!covered&&!document.hidden&&home.classList.contains('active');
  const buttonFor=cid=>cards.querySelector('[data-video-character="'+cid+'"]');
  function state(cid,value){
    const button=buttonFor(cid);if(!button)return;
    button.dataset.state=value;
    const text={idle:'播放视频',loading:'正在加载',playing:'暂停视频',blocked:'点击播放',error:'重试视频'}[value]||'播放视频';
    button.textContent=(value==='playing'?'Ⅱ ':'▷ ')+text;
    button.setAttribute('aria-label',text+' · '+names[cid]);button.setAttribute('aria-pressed',String(value==='playing'));
  }
  function release(){
    clearTimeout(watchdog);clearTimeout(transition);watchdog=transition=null;
    if(activeCard){activeCard.classList.remove('card-video-playing');state(activeCard.dataset.character,'idle');activeCard=null;}
    if(player){player.onplaying=player.onended=player.onerror=null;player.pause();player.removeAttribute('src');player.load();player.remove();player=null;}
  }
  function stop(){epoch++;clearTimeout(delay);delay=null;release();}
  function playAt(cid,explicit=false){
    if(!eligible()||(!explicit&&(motion.matches||suspended)))return;
    release();const token=epoch,card=cards.querySelector('.card[data-character="'+cid+'"]');
    if(!card)return;index=(order.indexOf(cid)+1)%order.length;
    const video=document.createElement('video');player=video;activeCard=card;
    video.className='home-card-video';video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='none';
    video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('aria-hidden','true');video.tabIndex=-1;video.disablePictureInPicture=true;
    video.poster='assets/home-video/'+cid+'.jpg';video.dataset.character=cid;
    let settled=false;
    const valid=()=>token===epoch&&player===video;
    const finish=()=>{if(settled||!valid())return;settled=true;release();if(!motion.matches&&!suspended&&eligible())transition=setTimeout(()=>playAt(order[index]),180);};
    const fail=error=>{if(settled||!valid())return;settled=true;release();suspended=true;
      state(cid,error?.name==='NotAllowedError'?'blocked':'error');
      buttonFor(cid)?.setAttribute('title',error?.name==='NotAllowedError'?'自动播放未获允许，点击可直接播放':'视频加载失败，点击重试');};
    video.onplaying=()=>{if(!valid()||!eligible()){stop();return;}card.classList.add('card-video-playing');state(cid,'playing');};
    video.onended=finish;video.onerror=()=>fail(new Error('Video decode failed'));
    state(cid,'loading');card.prepend(video);
    // Only the active source is attached. Explicit calls execute in the tap gesture.
    video.src='assets/home-video/'+cid+'.mp4';watchdog=setTimeout(()=>fail(new Error('Video timeout')),12000);
    video.play().catch(fail);
  }
  function prepare(){
    for(const cid of order){const card=cards.querySelector('.card[data-character="'+cid+'"]'),pair=card?.closest('.character-pair');if(!card||!pair)continue;
      card.classList.add('card-video-present');
      if(!card.querySelector('.card-video-poster')){const poster=document.createElement('img');poster.className='card-video-poster';poster.src='assets/home-video/'+cid+'.jpg';poster.alt='';poster.setAttribute('aria-hidden','true');card.prepend(poster);}
      if(!buttonFor(cid)){const button=document.createElement('button');button.type='button';button.className='card-video-control';button.dataset.videoCharacter=cid;
        button.onclick=event=>{event.stopPropagation();if(player&&activeCard===card){stop();suspended=true;}else{stop();suspended=false;playAt(cid,true);}};
        pair.append(button);state(cid,'idle');}
    }
  }
  function reset(){stop();index=0;suspended=false;prepare();if(eligible()&&!motion.matches)delay=setTimeout(()=>playAt(order[0]),3000);}
  window.HomeCardVideos=Object.freeze({reset,setCovered(value){const next=!!value;if(covered===next)return;covered=next;reset();},snapshot(){return{character:activeCard?.dataset.character||null,covered,hidden:document.hidden,reducedMotion:motion.matches,suspended,paused:player?.paused??true,error:player?.error?.code||null};}});
  new MutationObserver(reset).observe(cards,{childList:true});
  new MutationObserver(reset).observe(home,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',reset);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',reset);motion.addEventListener('change',reset);
  reset();
})();

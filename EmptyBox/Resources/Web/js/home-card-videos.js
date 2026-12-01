/* Home card videos: one decoder, one persisted switch in Settings, no card controls. */
(() => {
  'use strict';
  const order=['load','zuo','lin'],home=document.getElementById('screen-home'),cards=document.getElementById('cards');
  if(!home||!cards)return;
  let player=null,delay=null,watchdog=null,transition=null,index=0,covered=false,epoch=0,activeCard=null,lastError='',retryPending=false;
  const enabled=()=>typeof Store==='undefined'||Store.settings().homeVideos!==false;
  const eligible=()=>enabled()&&!covered&&!document.hidden&&home.classList.contains('active');
  function report(error=''){lastError=error;document.dispatchEvent(new CustomEvent('home-video-state',{detail:{enabled:enabled(),error,playing:!!player&&!player.paused}}));}
  function release(){
    clearTimeout(watchdog);clearTimeout(transition);watchdog=transition=null;
    activeCard?.classList.remove('card-video-playing');activeCard=null;
    if(player){player.onplaying=player.onended=player.onerror=null;player.pause();player.removeAttribute('src');player.load();player.remove();player=null;}
  }
  function stop(){epoch++;clearTimeout(delay);delay=null;retryPending=false;release();}
  function playAt(cid){
    if(!eligible())return;
    release();const token=epoch,card=cards.querySelector('.card[data-character="'+cid+'"]');
    if(!card)return;index=(order.indexOf(cid)+1)%order.length;
    const video=document.createElement('video');player=video;activeCard=card;
    video.className='home-card-video';video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='auto';
    video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('aria-hidden','true');video.tabIndex=-1;video.disablePictureInPicture=true;
    video.poster='assets/home-video/'+cid+'.jpg';video.dataset.character=cid;
    let settled=false;
    const valid=()=>token===epoch&&player===video;
    const finish=()=>{if(settled||!valid())return;settled=true;release();if(eligible())transition=setTimeout(()=>playAt(order[index]),180);};
    const fail=error=>{if(settled||!valid())return;settled=true;release();retryPending=true;
      report(error?.name==='NotAllowedError'?'系统暂未允许自动播放，下一次触屏时自动重试；也可关闭后重新开启。':'视频暂时无法播放，可在此关闭后重新开启重试。');};
    video.onplaying=()=>{if(!valid()||!eligible()){stop();return;}clearTimeout(watchdog);watchdog=null;retryPending=false;card.classList.add('card-video-playing');report();};
    video.onended=finish;video.onerror=()=>fail(new Error('Video decode failed'));
    card.prepend(video);
    // The bundled H.264 video has no audio track. Only the current source is assigned.
    video.src='assets/home-video/'+cid+'.mp4';watchdog=setTimeout(()=>fail(new Error('Video timeout')),12000);
    video.play().catch(fail);
  }
  function prepare(){
    for(const cid of order){const card=cards.querySelector('.card[data-character="'+cid+'"]');if(!card)continue;
      card.classList.toggle('card-video-present',enabled());
      const poster=card.querySelector('.card-video-poster');
      if(!enabled()){poster?.remove();continue;}
      if(!poster){const image=document.createElement('img');image.className='card-video-poster';image.src='assets/home-video/'+cid+'.jpg';image.alt='';image.setAttribute('aria-hidden','true');card.prepend(image);}
    }
  }
  function reset(){stop();index=0;prepare();report(enabled()?lastError:'');if(eligible())delay=setTimeout(()=>playAt(order[0]),3000);}
  window.HomeCardVideos=Object.freeze({reset,setCovered(value){const next=!!value;if(covered===next)return;covered=next;reset();},snapshot(){return{enabled:enabled(),character:activeCard?.dataset.character||null,covered,hidden:document.hidden,paused:player?.paused??true,error:lastError};}});
  new MutationObserver(reset).observe(cards,{childList:true});
  new MutationObserver(reset).observe(home,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',reset);document.addEventListener('home-video-setting',reset);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',reset);
  // Retry a denied autoplay in the next trusted interaction, without adding a card button.
  document.addEventListener('touchend',()=>{if(retryPending&&eligible()){stop();playAt(order[0]);}},{passive:true});
  document.addEventListener('click',()=>{if(retryPending&&eligible()){stop();playAt(order[0]);}},true);
  reset();
})();

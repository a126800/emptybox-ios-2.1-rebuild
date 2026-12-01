/* One muted decoder for the three existing character cards. No eager video sources. */
(() => {
  'use strict';
  const order=['load','zuo','lin'],home=document.getElementById('screen-home'),cards=document.getElementById('cards');
  if(!home||!cards)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let player=null,delay=null,watchdog=null,transition=null,index=0,covered=false,epoch=0,activeCard=null;
  const eligible=()=>!covered&&!document.hidden&&!motion.matches&&home.classList.contains('active');
  function release(){
    clearTimeout(watchdog);clearTimeout(transition);watchdog=transition=null;
    activeCard?.classList.remove('card-video-playing','card-video-present');activeCard=null;
    if(player){player.onplaying=player.onended=player.onerror=null;player.pause();player.removeAttribute('src');player.load();player.remove();player=null;}
  }
  function stop(){epoch++;clearTimeout(delay);delay=null;release();}
  function playNext(token){
    if(token!==epoch||!eligible())return;
    release();
    const cid=order[index],card=cards.querySelector('.card[data-character="'+cid+'"]');
    index=(index+1)%order.length;
    if(!card){delay=setTimeout(()=>playNext(token),1000);return;}
    const video=document.createElement('video');player=video;activeCard=card;card.classList.add('card-video-present');
    video.className='home-card-video';video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='none';
    video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('aria-hidden','true');video.tabIndex=-1;video.disablePictureInPicture=true;
    video.poster='assets/home-video/'+cid+'.jpg';video.dataset.character=cid;
    let advanced=false;
    const next=()=>{if(advanced||token!==epoch)return;advanced=true;clearTimeout(watchdog);video.pause();card.classList.remove('card-video-playing');transition=setTimeout(()=>playNext(token),180);};
    video.onplaying=()=>{if(token!==epoch||!eligible()){stop();return;}card.classList.add('card-video-playing');};
    video.onended=next;video.onerror=next;card.prepend(video);
    // Assign only this source. The next decoder starts after ended and cleanup.
    video.src='assets/home-video/'+cid+'.mp4';watchdog=setTimeout(next,12000);
    video.play().catch(next);
  }
  function reset(){stop();index=0;if(eligible())delay=setTimeout(()=>playNext(epoch),3000);}
  window.HomeCardVideos=Object.freeze({reset,setCovered(value){covered=!!value;reset();}});
  new MutationObserver(reset).observe(cards,{childList:true});
  new MutationObserver(reset).observe(home,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',reset);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',reset);motion.addEventListener('change',reset);
  reset();
})();

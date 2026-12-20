(() => {
  const one = selector => document.querySelector(selector);
  const menu = one('#menu');
  const links = one('#links');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const collapse = () => menu.setAttribute('aria-expanded', 'false');
  menu.onclick = () => menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', event => { if (!menu.contains(event.target)) collapse(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      collapse(); menu.focus();
    }
  });
  const nav = [...links.querySelectorAll('a[href^="#"]:not([data-contact])')];
  const sections = nav.map(link => one(link.hash));
  let queued = false;
  function highlight() {
    const index = sections.findLastIndex(section => section.getBoundingClientRect().top < innerHeight * .37);
    nav.forEach((link,i) => {
      if (i === Math.max(0,index)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    document.body.classList.toggle('at-film', index <= 0);
    queued = false;
  }
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(highlight); }
  }, {passive:true});
  highlight();
  addEventListener("resize",highlight);

  // Trackpads emit several events per gesture. Leave pinch zoom, lists and tall pages native.
  const stops = [...document.querySelectorAll('main > section, footer#contact-info')];
  let still, turning = false;
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
        document.fullscreenElement || document.querySelector('dialog[open]') ||
        e.target.closest('select, input, #links')) return;
    const index = stops.findLastIndex(el => el.getBoundingClientRect().top <= 1);
    if (index < 0) return;
    const {top,bottom} = stops[index].getBoundingClientRect();
    if (!turning && (e.deltaY > 0 ? bottom > innerHeight+1 : top < -1)) return;
    e.preventDefault();
    clearTimeout(still);
    still = setTimeout(()=>turning=false, 420);
    if (turning || (e.deltaMode === 0 && Math.abs(e.deltaY)<3)) return;
    const target = stops[index+Math.sign(e.deltaY)];
    if (!target) return;
    turning = true;
    target.scrollIntoView({block:e.deltaY<0?'end':'start'});
  }, {passive:false});

  const time = s => [Math.floor(s/60), Math.floor(s%60)].map(n => String(n).padStart(2,'0')).join(':');
  const name = (el, value) => { el.title = value; el.setAttribute('aria-label',value); };
  const fx = one('#breakdown');
  const main = one('#film');

  const reel = one('#fx-player');
  const theater = one('#theater');
  const short = new URLSearchParams(location.search).get('film') === 'short';
  const source = short ? 'media/seu-film.mp4' : 'media/seu-campus-152.mp4';
  if (short) {
    one('#play small').textContent = '01:16';
    one('#alternate-film').href = './#premiere';
    one('#alternate-film').textContent = '切换完整宣传片　02:32';
  }
  // Resolve the optional byte-range worker before the gesture, never await it during playback.
  const sw = navigator.serviceWorker;
  const worker = new URL('film-range.js',location.href).href;
  if (!short && sw) sw.register(worker).catch(()=>{});
  const error = one('#theater p');
  function playFilm() {
    reel.pause();
    error.hidden = true;
    if (!theater.open) theater.showModal();
    if (!main.hasAttribute('src') || main.error)
      main.src = !short && sw?.controller?.scriptURL === worker && !main.error
        ? source + '?stream=81a353f0' : source;
    main.play().catch(err => {
      if (err.name !== 'AbortError' && theater.open) error.hidden = false;
    });
  }
  function enterFilm() {
    playFilm();
    const enter = main.requestFullscreen || main.webkitRequestFullscreen || main.webkitEnterFullscreen;
    if (!enter) return;
    try { Promise.resolve(enter.call(main)).catch(()=>{}); }
    catch { /* The dialog still fills the viewport. */ }
  }
  main.onerror = () => {
    if (main.src.endsWith('?stream=81a353f0') && theater.open) {
      const t = main.currentTime;
      playFilm();
      main.currentTime = t;
    } else error.hidden = false;
  };
  const closeFilm = () => {
    main.pause();
    if (theater.open) theater.close();
  };
  for (const event of ['fullscreenchange','webkitfullscreenchange'])
    document.addEventListener(event,()=>{
      if (theater.open && !document.fullscreenElement && !document.webkitFullscreenElement) closeFilm();
    });
  main.addEventListener('webkitendfullscreen',closeFilm);
  theater.onclose = () => main.pause();
  one('#screen').onclick = one('#play').onclick = enterFilm;
  one('#retry').onclick = playFilm;
  one('#leave').onclick = closeFilm;
  const panorama = one('#vr iframe');
  let immersive = false;
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === panorama) immersive = true;
    else if (immersive && !document.fullscreenElement) {
      immersive = false;
      requestAnimationFrame(() => one('#vr').scrollIntoView({behavior:'instant'}));
    }
  });
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== panorama.contentWindow || turning) return;
    if (e.data === 'next-section' || e.data === 'previous-section') {
      const next = one(e.data === 'next-section' ? '#breakdown' : '#premiere');
      next.scrollIntoView();
      turning = true;
      clearTimeout(still);
      still = setTimeout(()=>turning=false, 650);
    }
  });
  const slider = one('.compare-cover input');
  slider.oninput = () => slider.parentElement.style.setProperty('--line',slider.value+'%');
  slider.oninput();

  function bind(video, other) {
    const panel = video.closest('.cinema');
    const get = selector => panel.querySelector(selector);
    const [play, sound, full] = panel.querySelectorAll('.transport button');
    const bar = get('input');
    const poster = get('.big-play');
    const fault = get('.fault');
    let seekTo = null;
    function load() {
      fault.hidden = true;
      if (!video.getAttribute('src') || video.error) {
        video.src = video.dataset.release;
        video.load();
      }
    }
    function run() {
      other.pause();
      load();
      video.play().catch(() => {
        panel.classList.remove('loading'); state();
      });
    }
    function toggle() {
      if (video.paused || video.ended) run(); else video.pause();
    }
    function state() {
      const playing = !video.paused && !video.ended;
      panel.classList.toggle('playing',playing);
      panel.classList.toggle('ended',video.ended);
      panel.classList.toggle('silent',video.muted);
      if (!playing) panel.classList.remove('loading');
      if (video === reel) fx.classList.toggle('running',playing);
      name(play,video.ended?'重新播放':playing?'暂停':'播放');
      name(sound,video.muted?'开启声音':'静音');
      name(full,document.fullscreenElement===panel?'退出全屏':'全屏播放');
    }
    function progress() {
      const length = Number.isFinite(video.duration) ? video.duration : Number(bar.max);
      bar.max = length;
      const value = seekTo ?? video.currentTime;
      bar.value = value;
      bar.style.setProperty('--progress', (100*value/length)+'%');
      get('.elapsed').textContent = time(value);
      get('.length').textContent = time(length);
      bar.setAttribute('aria-valuetext',time(value)+' / '+time(length));
    }
    function buffered() {
      let end = 0;
      for (let i=0; i<video.buffered.length; i++) {
        if (video.buffered.start(i)<=video.currentTime+.15) end=video.buffered.end(i);
      }
      bar.style.setProperty('--buffered',(video.duration ? 100*end/video.duration : 0)+'%');
    }
    video.onprogress = video.onseeked = video.onemptied = buffered;
    play.onclick = poster.onclick = video.onclick = toggle;
    sound.onclick = () => { video.muted = !video.muted; if (video.paused && !video.muted) run(); };
    full.onclick = async () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (video.paused) run();
      try {
        if (panel.requestFullscreen) await panel.requestFullscreen();
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        else video.controls = true;
      } catch { video.controls = true; }
    };
    bar.oninput = () => {
      if (video.readyState) video.currentTime = +bar.value;
      else { seekTo = +bar.value; load(); }
      progress();
    };
    video.onloadedmetadata = () => {
      if (seekTo !== null) { video.currentTime = seekTo; seekTo = null; }
      progress();
    };
    video.onplay = () => { other.pause(); state(); };
    video.onwaiting = () => { if (!video.paused) panel.classList.add('loading'); };
    video.onplaying = () => { panel.classList.remove('loading'); panel.classList.add('started'); state(); };
    video.onpause = video.onvolumechange = video.onended = state;
    // Keep the little hall moving smoothly even on the ten-second shots.
    let frame;
    function follow() {
      if (video.paused || video.ended) return;
      if (seekTo === null && video.duration) {
        bar.value = video.currentTime;
        bar.style.setProperty('--progress', (100 * video.currentTime / video.duration)+'%');
      }
      frame = requestAnimationFrame(follow);
    }
    video.addEventListener('playing', () => { cancelAnimationFrame(frame); follow(); });
    video.ontimeupdate = progress;
    video.onerror = () => {
      if (video.getAttribute('src')) fault.hidden = false;
      state();
    };
    document.addEventListener('fullscreenchange',state);
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !video.webkitDisplayingFullscreen) {
        video.pause();
      }
    }).observe(panel);
    state(); progress(); buffered();
    return {load,run,toggle,change(url,image,title) {
      seekTo = null; video.pause(); panel.classList.remove('started');
      video.poster = image; video.dataset.release = url;
      video.setAttribute('aria-label',title);
      video.src = url; video.load(); run();
    }};
  }

  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    if (!reel.poster && !reel.hasAttribute('src')) reel.poster = reel.dataset.poster;
    observer.disconnect();
  },{rootMargin:'48px 0px'}).observe(reel);

  const clips = bind(reel,main);
  const choices = [...fx.querySelectorAll('button[data-clip]')];
  const pages = [38, 39, 40, 41, 56, 57, 211, 360, 218, 386, 215, 381, 135, 379, 384, 223, 219, 209, 134, 117, 378, 216, 224, 208, 116];
  function selectCase(button,index,play) {
    const start = Math.min(Math.floor(index/6)*6,18);
    one('#shot').value = String(index+1).padStart(2,'0');
    choices.forEach((el,i) => {
      el.hidden = i < start || (start !== 18 && i >= start+6);
      const thumb = el.querySelector('.still');
      if (!el.hidden && thumb) thumb.style.backgroundImage = 'url("'+thumb.dataset.image+'")';
    });
    const secondary = one('#orbit-more');
    secondary.hidden = !button.dataset.more;
    if (!secondary.hidden) {
      secondary.href = button.dataset.more;
      secondary.textContent = '环视'+button.dataset.label+' ↗';
    }
    choices.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
    one('#current').textContent = String(index+1).padStart(2,'0');
    one('#fx-note').textContent = button.dataset.note;
    const title = button.querySelector('b').textContent;
    one('#orbit').href = button.dataset.view;
    one('#orbit').textContent = '环视'+(index===11?'西座':title)+' ↗';
    one('#read-case').href = 'media/research-v7.pdf?v=73#page='+pages[index];
    one('#read-case').textContent = '读报告 · 第 '+pages[index]+' 页 ↗';
    const url = button.dataset.clip;
    const image = url.split('?')[0].replace('.mp4','.jpg');
    if (play) {
      clips.change(url,image,title);
      const link = new URL(location.href);
      link.searchParams.set('clip',String(index+1).padStart(2,'0'));
      link.hash='breakdown';
      history.replaceState(history.state,'',link);
    }
    else {
      reel.dataset.release = url;
      reel.dataset.poster = image;
      reel.setAttribute('aria-label',title);
    }
  }
  const initial = new URLSearchParams(location.search).get('clip');
  if (location.hash === '#breakdown' && /^(0[1-9]|1[0-9]|2[0-5])$/.test(initial))
    selectCase(choices[Number(initial)-1], Number(initial)-1, false);
  function playIndex(index){
    selectCase(choices[index],index,true);
    const box = reel.getBoundingClientRect();
    if (box.bottom>innerHeight || box.top<0) reel.scrollIntoView({block:'center'});
  }
  one('#shot').addEventListener('change',event=>playIndex(Number(event.target.value)-1));
  one('#back-shot').onclick=()=>playIndex((Number(one('#shot').value)+choices.length-2)%choices.length);
  one('#next-shot').onclick=()=>playIndex(Number(one('#shot').value)%choices.length);
  choices.forEach((button,index) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') clips.toggle();
    else playIndex(index);
    if (reel.getBoundingClientRect().top < links.parentElement.offsetHeight)
      reel.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }));
  new IntersectionObserver(([entry],observer) => {
    if (entry.isIntersecting) { fx.classList.add('reveal'); observer.disconnect(); }
  },{threshold:.05}).observe(fx);
  document.querySelectorAll('[data-contact]').forEach(a => a.addEventListener('click',() => {
    main.pause(); reel.pause();
  }));
})();

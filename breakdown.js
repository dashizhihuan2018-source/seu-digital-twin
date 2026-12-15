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
    document.body.classList.toggle('at-film', one('#breakdown').getBoundingClientRect().top > one('.mast').offsetHeight + 1);
    queued = false;
  }
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(highlight); }
  }, {passive:true});
  highlight();
  addEventListener("resize",highlight);

  const time = s => [Math.floor(s/60), Math.floor(s%60)].map(n => String(n).padStart(2,'0')).join(':');
  const name = (el, value) => { el.title = value; el.setAttribute('aria-label',value); };
  const fx = one('#breakdown');
  const main = one('#film');

  const reel = one('#fx-player');
  const ambient = one('#ambient');
  const brush = ambient.getContext('2d',{alpha:false});
  // Soft edge extension with one decoder and no extra media requests.
  function sample() {
    if (!brush || main.readyState < 2 || document.fullscreenElement || Math.abs(innerWidth/innerHeight-16/9)<.01) return;
    brush.drawImage(main, 0, 0, ambient.width, ambient.height);
  }
  let frames;
  main.addEventListener('playing', () => {
    sample(); clearInterval(frames);
    if (!reduced.matches) frames = setInterval(sample, 160);
  });
  for (const event of ['pause','waiting','ended','error','emptied'])
    main.addEventListener(event, () => clearInterval(frames));
  main.addEventListener('seeked',sample);
  addEventListener('resize',sample);
  let hide;
  function wake() {
    clearTimeout(hide);
    document.body.classList.remove('watching');
    if (!main.paused && !main.ended) hide = setTimeout(() => {
      if (!main.paused && !main.ended && main.readyState >= 3) document.body.classList.add('watching');
    },2600);
  }
  for (const event of ['playing','pause','ended','error','waiting']) main.addEventListener(event,wake);
  for (const event of ['pointermove','pointerdown','keydown','focusin','scroll']) addEventListener(event,wake,{passive:true});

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
        if (video === main) showCover();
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
      if (video === main && video.src.endsWith('?stream=81a353f0')) {
        const resume = !video.paused || panel.classList.contains('playing');
        seekTo = video.currentTime;
        video.src = video.dataset.release;
        if (resume) run();
        return;
      }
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

  if (main.dataset.release === main.dataset.short) {
    one('#timeline').max = '76.5';
    one('.film-title .kicker').textContent = 'CAMPUS FILM　/　短片';
    main.setAttribute('aria-label','东大数字孪生 · 76.5 秒短片，内嵌中文字幕');
    const alternate = one('#alternate-film');
    alternate.href = './#premiere';
    alternate.textContent = '观看完整宣传片 · 02:32 ↗';
  }
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    if (!reel.poster && !reel.hasAttribute('src')) reel.poster = reel.dataset.poster;
    observer.disconnect();
  },{rootMargin:'48px 0px'}).observe(reel);
  const feature = bind(main,reel);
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
    one('#read-case').href = 'media/research-v7.pdf?v=71#page='+pages[index];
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
  one('#replay').onclick = e => {
    e.preventDefault(); history.replaceState(null,'','#premiere');
    one('#premiere').scrollIntoView(); main.currentTime = 0; feature.run();
  };
  one('#skip').onclick = e => {
    e.preventDefault(); main.pause();
    history.pushState(null,'','#breakdown');
    fx.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  };
  document.querySelectorAll('[data-contact]').forEach(a => a.addEventListener('click',() => {
    main.pause(); reel.pause();
  }));
  // Avoid racing the first video bytes with the full-size still. Retain the
  // original poster for manual playback, blocked autoplay and slow starts.
  const showCover = () => {
    if (main.poster) return;
    main.poster = main.dataset.poster;
    one('#main-screen').style.setProperty('--cover-image', 'url("' + main.poster + '")');
    main.removeEventListener('progress', whenBuffered);
  };
  function whenBuffered() {
    if (main.buffered.length && main.buffered.end(0) - main.currentTime >= 8) showCover();
  }
  main.addEventListener('error', showCover);
  main.addEventListener('pause', showCover);
  if (!['', '#top', '#premiere'].includes(location.hash) && !main.hasAttribute('src')) {
    new IntersectionObserver(([entry], observer) => {
      if (entry.intersectionRatio >= .25) { showCover(); feature.load(); observer.disconnect(); }
    },{threshold:.25}).observe(main);
  } else if (!reduced.matches && main.getBoundingClientRect().bottom > innerHeight*.42 &&
             !document.querySelector('dialog[open]')) {
    // Let the browser start as soon as it can play, independent of poster decoding.
    main.addEventListener('progress', whenBuffered);
    whenBuffered();
    // A manual click, navigation or scroll always takes priority.
    const begin = () => {
      if (main.paused && !main.currentTime && !reduced.matches &&
          main.getBoundingClientRect().bottom > innerHeight*.42 &&
          !document.querySelector('dialog[open]') && reel.paused) feature.run();
    };
    if (main.hasAttribute('src')) begin();
    else main.addEventListener('loadstart',begin,{once:true});
    // Only the fallback image has a timer. Playback never waits for it.
    setTimeout(() => { if (main.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || main.paused || (!main.readyState && !main.buffered.length)) showCover(); }, 1800);
  } else {
    showCover();
  }
})();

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
  const nav = [...links.querySelectorAll('a:not([data-contact])')];
  const sections = nav.map(link => one(link.hash));
  let queued = false;
  function highlight() {
    const index = sections.findLastIndex(section => section.getBoundingClientRect().top < innerHeight * .37);
    nav.forEach((link,i) => {
      if (i === Math.max(0,index)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    queued = false;
  }
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(highlight); }
  }, {passive:true});
  highlight();

  const time = s => [Math.floor(s/60), Math.floor(s%60)].map(n => String(n).padStart(2,'0')).join(':');
  const name = (el, value) => { el.title = value; el.setAttribute('aria-label',value); };
  const fx = one('#breakdown');
  const main = one('#film');
  if (new URLSearchParams(location.search).get('film') === 'short') main.dataset.release = main.dataset.short;
  const reel = one('#fx-player');
  let intro;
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
      clearTimeout(intro);
      other.pause();
      load();
      video.play().catch(() => { panel.classList.remove('loading'); state(); });
    }
    function toggle() {
      clearTimeout(intro);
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
      clearTimeout(intro);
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
    video.ontimeupdate = progress;
    video.onerror = () => { if (video.getAttribute('src')) fault.hidden = false; state(); };
    document.addEventListener('fullscreenchange',state);
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !video.webkitDisplayingFullscreen) {
        if (video===main) clearTimeout(intro);
        video.pause();
      }
    }).observe(panel);
    state(); progress();
    return {load,run,toggle,change(url,image,title) {
      seekTo = null; video.pause(); panel.classList.remove('started');
      video.poster = image; video.dataset.release = url;
      video.setAttribute('aria-label',title);
      video.src = url; video.load(); run();
    }};
  }

  const feature = bind(main,reel);
  const clips = bind(reel,main);
  const choices = [...fx.querySelectorAll('button[data-clip]')];
  choices.forEach((button,index) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') clips.toggle();
    else {
      choices.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
      one('#current').textContent = String(index+1).padStart(2,'0');
      one('#fx-note').textContent = button.dataset.note;
      const title = button.querySelector('b').textContent;
      one('#orbit').href = button.dataset.view;
      one('#orbit').textContent = '环视'+title+' ↗';
      clips.change(button.dataset.clip,button.dataset.clip.replace('.mp4','.jpg'),title);
    }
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
    e.preventDefault(); clearTimeout(intro); main.pause();
    history.pushState(null,'','#breakdown');
    fx.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  };
  document.querySelectorAll('[data-contact]').forEach(a => a.addEventListener('click',() => {
    clearTimeout(intro); main.pause(); reel.pause();
  }));
  if (['','#top','#premiere'].includes(location.hash) && !reduced.matches) {
    feature.load();
    intro = setTimeout(() => {
      if (main.getBoundingClientRect().bottom > innerHeight*.42 && !document.querySelector('dialog[open]')) feature.run();
    },1800);
  }
})();

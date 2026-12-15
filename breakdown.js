(() => {
  const section = document.getElementById('breakdown');
  const player = section.querySelector('video');
  const titles = section.querySelectorAll('button[data-clip]');
  const premiere = document.getElementById('film');
  const jump = document.createElement("a");
  jump.href = "#breakdown";
  jump.textContent = "拆解镜头 ↓";
  jump.addEventListener("click", () => premiere?.pause());
  document.querySelector("#premiere > div")?.append(jump);
  const note = section.querySelector('#fx-note');
  const play = () => player.play().catch(() => {
    if (player.error) note.textContent = '视频载入失败，请稍后重试。';
  });
  titles.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') !== 'true' || player.error) {
      titles.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      player.poster = button.querySelector('img').src;
      player.src = button.dataset.clip;
      player.setAttribute('aria-label', button.querySelector('b').textContent);
      note.textContent = button.dataset.note;
    } else if (!player.paused) {
      player.pause();
      return;
    }
    if (player.getBoundingClientRect().top < 0) player.scrollIntoView({block:'center'});
    play();
  }));
  player.addEventListener('play', () => premiere?.pause());
  premiere?.addEventListener('play', () => player.pause());
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !document.fullscreenElement && !player.webkitDisplayingFullscreen) player.pause();
  }).observe(player);
})();

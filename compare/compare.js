'use strict';
const scenes = {
  hall: ['九龙湖','李文正图书馆南门厅','实拍照片','模型预览','对齐中央方框，看七块展板和地面倒影。门厅按照片比例估绘，展板内容为示意。'],
  facade: ['四牌楼','河海院','体块模型','立面模型','沿入口向两侧拖动，看折返楼梯怎样接上二层平台。'],
  studio: ['四牌楼','中大院设计教室','模型 · 空室','模型 · 陈设','透过东翼三层的窗格，看绘图桌与模型架。室内陈设为示意。'],
  avenue: ['四牌楼','梧桐大道','模型 · 原路面','模型 · 沥青','从大礼堂穹顶往下看，白色中线沿着沥青路面延伸到脚下。','76%'],
  garden: ['九龙湖','林下植带','模型 · 草坪','模型 · 植带','沿步道看向树下，红绿两排灌木勾出了草坪的边界。'],
  lake: ['九龙湖','桥边水岸','模型 · 水色','模型 · 倒影','从桥侧贴近水面，观察树影怎样被波纹打散。水面反射为模拟效果。']
};
const $ = id => document.getElementById(id);
const frame = $('frame'), play = $('play'), fit = $('fit'), statusBox = $('status');
const buttons = [...document.querySelectorAll('.strip button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let revision = 0, position = 50, animation, pointer, current;
function split(percent) {
  position = Math.min(100, Math.max(0, percent));
  frame.style.setProperty('--split', position + '%');
  frame.setAttribute('aria-valuenow', Math.round(position));
  frame.setAttribute('aria-valuetext', $('left').textContent + ' ' + Math.round(position) + '%');
  const x = position * frame.clientWidth / 100;
  $('left').style.visibility = x > $('left').offsetWidth + 28 ? 'visible' : 'hidden';
  $('right').style.visibility = frame.clientWidth - x > $('right').offsetWidth + 28 ? 'visible' : 'hidden';
}
function pressed(button, value, label) {
  button.setAttribute('aria-pressed', value);
  button.title = label;
  button.setAttribute('aria-label', label);
  button.querySelector('span').textContent = label;
}
function stop() {
  cancelAnimationFrame(animation);
  animation = null;
  pressed(play, false, '自动演示');
}
function sweep(intro) {
  stop();
  if (!intro) pressed(play, true, '暂停演示');
  const start = performance.now(), from = position;
  function step(now) {
    const t = Math.max(0, now - start) / (intro ? 1850 : 6500);
    if (intro && t >= 1) { split(50); stop(); return; }
    const wave = Math.sin(t * Math.PI * 2);
    if (intro) split(50 + 27 * wave * Math.sin(Math.PI * t));
    else split(50 + wave * 50 + (from - 50) * Math.max(0, 1 - t * 5));
    animation = requestAnimationFrame(step);
  }
  animation = requestAnimationFrame(step);
}
play.onclick = () => play.getAttribute('aria-pressed') === 'false' ? sweep(false) : stop();
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
reduced.onchange = stop;
function resize() {
  const image = $('pair').firstChild;
  if (!image) return;
  const ratio = image.naturalWidth / image.naturalHeight;
  const stage = $('screen');
  frame.style.setProperty('--fit-width', stage.clientHeight * ratio + 'px');
  frame.style.setProperty('--fit-height', stage.clientWidth / ratio + 'px');
  split(position);
}
new ResizeObserver(resize).observe($('screen'));
fit.onclick = () => {
  const full = frame.classList.toggle('fit');
  pressed(fit, full, full ? '铺满画面' : '看全图');
  resize();
};
function move(event) {
  if (pointer !== event.pointerId) return;
  const rect = frame.getBoundingClientRect();
  split(100 * (event.clientX - rect.left) / rect.width);
}
frame.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  stop();
  pointer = event.pointerId;
  frame.setPointerCapture(pointer);
  move(event);
};
frame.onpointermove = move;
frame.onlostpointercapture = () => { pointer = null; };
frame.onkeydown = event => {
  const delta = event.shiftKey ? 10 : 1;
  const keys = {Home:0, End:100, ArrowLeft:position-delta, ArrowDown:position-delta,
                ArrowRight:position+delta, ArrowUp:position+delta};
  if (!Object.hasOwn(keys, event.key)) return;
  event.preventDefault();
  stop();
  split(keys[event.key]);
};
async function load(id, side) {
  const img = new Image();
  img.alt = '';
  img.src = id + '-' + side + '.webp';
  await img.decode();
  return img;
}
async function select(id) {
  const request = ++revision;
  stop();
  pointer = null;
  const [campus, title, left, right, detail, y='50%'] = scenes[id];
  statusBox.hidden = false;
  statusBox.textContent = '正在载入' + title + '…';
  try {
    const [a,b] = await Promise.all([load(id,'a'),load(id,'b')]);
    if (request !== revision) return;
    stop();
    $('pair').replaceChildren(b,a);
    frame.style.setProperty('--y',y);
    $('left').textContent = left;
    $('right').textContent = right;
    $('where').textContent = campus;
    $('title').textContent = title;
    $('detail').textContent = detail;
    frame.setAttribute('aria-label', title + '，左侧' + left + '，右侧' + right + '，左右拖动或按方向键调整');
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.id === id));
    statusBox.hidden = true;
    if (current || location.hash) history.replaceState(null, '', '#' + id);
    current = id;
    resize();
    split(50);
    if (!reduced.matches && !document.hidden) sweep(true);
  } catch {
    if (request !== revision) return;
    const retry = document.createElement('button');
    retry.textContent = '重新载入';
    retry.onclick = () => select(id);
    statusBox.replaceChildren(title + '加载失败，', retry);
  }
}
function route() {
  const id = location.hash.slice(1);
  select(Object.hasOwn(scenes,id) ? id : 'hall');
}
buttons.forEach(button => {
  button.onclick = () => select(button.dataset.id);
  button.style.setProperty('--still', 'url(' + button.dataset.id + '-b.webp)');
});
addEventListener('hashchange', route);
route();

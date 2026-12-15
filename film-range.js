// Only opt-in playback of this exact release. Leave HTML, other films,
// full-file requests, other sites and ordinary HTTP caching to the browser.
const film = new URL('media/seu-campus-152.mp4', self.registration.scope);
const size = 89650942;
const MiB = 1024 * 1024;
const identity = '"81a353f07ce4324e2e6999fc2343eea796c92d0609da679bc6826483f97caf81"';
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const r = event.request;
  if (r.method !== 'GET' || r.destination !== 'video' || r.url !== film.href + '?stream=81a353f0') return;
  const range = /^bytes=(\d+)-(\d*)$/.exec(r.headers.get('Range'));
  if (!range) return;
  const start = Number(range[1]);
  const end = range[2] ? Math.min(Number(range[2]),size-1) : size-1;
  if (start > end) return;
  if (start > 0 || end-start < MiB) {
    event.respondWith(fetch(film, {headers:{Range:r.headers.get('Range')},signal:r.signal}).then(res => {
      const headers = new Headers(res.headers);
      if (!headers.has('ETag')) headers.set('ETag',identity);
      return new Response(res.body,{status:res.status,headers});
    }));
    return;
  }
  event.respondWith(streamFilm(r,start,end));
});

async function streamFilm(request,start,end) {
  const abort = new AbortController();
  const stop = () => abort.abort();
  request.signal.addEventListener('abort',stop,{once:true});
  let next = start;
  let version;
  let pending, remaining;
  async function read(first,last) {
    const response = await fetch(film, {
      headers: {Range:'bytes=' + first + '-' + last},
      cache: 'no-store', signal: abort.signal
    });
    const tag = response.headers.get('ETag');
    if (response.status !== 206 ||
        response.headers.get('Content-Range') !== 'bytes ' + first + '-' + last + '/' + size ||
        (version && tag && version !== tag)) {
      await response.body?.cancel();
      throw new Error('Range unavailable');
    }
    if (tag) version = tag;
    return response;
  }
  // Stream the opening (about 13 seconds) in one response, never waiting
  // for a block to finish before forwarding its bytes to the decoder.
  // Leave most of the link to the current reader. Overlap only its tail
  // with the next request so a slow connection does not starve frame one.
  function nextBlock() {
    const first = next;
    next = Math.min(end + 1, first + (first === 0 ? 8 : 4)*MiB);
    return read(first,next-1).then(res => ({
      reader:res.body.getReader(), length:next-first
    }));
  }
  let current;
  try {
    const block = await nextBlock();
    current = block.reader;
    remaining = block.length;
  } catch {
    stop();
    return fetch(request);
  }
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const chunk = await current.read();
        if (!chunk.done) {
          remaining -= chunk.value.byteLength;
          if (!pending && next <= end && remaining <= 1.25*MiB)
            pending = nextBlock().catch(() => null);
          controller.enqueue(chunk.value);
          return;
        }
        if (remaining !== 0) throw new Error('Truncated range');
        if (!pending) { controller.close(); return; }
        const block = await pending;
        if (!block) throw new Error('Incomplete film range');
        pending = null;
        current = block.reader;
        remaining = block.length;
        return this.pull(controller);
      } catch (error) {
        stop();
        controller.error(error);
      }
    },
    cancel:stop
  });
  return new Response(body,{status:206,headers:{
    'Content-Type':'video/mp4','Accept-Ranges':'bytes',
    'ETag':version || identity,
    'Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
}

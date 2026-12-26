/* Diagnostics. The console stays quiet: one banner, then only real warnings and errors.
   Add ?debug to the address, or set localStorage key bitpainter.debug to '1' and reload,
   for a running commentary plus warnings when the page stalls. */
'use strict';

const BP_DEBUG = (() => {
    if (/[?&]debug\b/.test(location.search)) return true;
    try { return localStorage.getItem('bitpainter.debug') === '1'; } catch (e) { return false; }
})();

/** Running commentary, only in debug mode: BP_LOG('sound', 'boot') prints "[bitpainter:sound] boot". */
function BP_LOG(topic, ...args) {
    if (BP_DEBUG) console.debug('[bitpainter:' + topic + ']', ...args);
}

(() => {
    console.info('%c bitpainter v1.12.1 %c add ?debug to the address for diagnostics',
        'background:#04ec04;color:#000;font-weight:bold', 'color:#888');
    window.addEventListener('error', e => {
        console.error('[bitpainter] error:', e.message, `(${e.filename}:${e.lineno}:${e.colno})`, e.error || '');
    });
    window.addEventListener('unhandledrejection', e => {
        console.error('[bitpainter] unhandled promise rejection:', e.reason);
    });
    if (!BP_DEBUG) return;

    console.info("[bitpainter] debug mode on. To turn it off, remove ?debug from the address and run localStorage.removeItem('bitpainter.debug'), then reload.");
    // anything that holds up the main thread
    try {
        new PerformanceObserver(list => {
            for (const t of list.getEntries()) {
                if (t.duration > 200) console.warn(`[bitpainter] main thread busy for ${Math.round(t.duration)} ms`);
            }
        }).observe({ type: 'longtask', buffered: true });
    } catch (e) { /* not supported here */ }
    // a heartbeat: if it comes late, the page was frozen (browsers slow timers in hidden tabs, so those don't count)
    let beat = performance.now();
    setInterval(() => {
        const now = performance.now(), late = now - beat - 1000;
        beat = now;
        if (late > 500 && !document.hidden) console.warn(`[bitpainter] page froze for about ${Math.round(late)} ms`);
    }, 1000);
    setInterval(() => {
        const mem = performance.memory;
        BP_LOG('health', document.getElementsByTagName('*').length + ' elements',
            mem ? Math.round(mem.usedJSHeapSize / 1048576) + ' MB heap' : '');
    }, 60000);
    document.addEventListener('visibilitychange', () => {
        beat = performance.now();
        BP_LOG('page', document.hidden ? 'hidden' : 'visible');
    });
})();

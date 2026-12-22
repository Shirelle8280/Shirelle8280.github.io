(function () {
    if (window.parent === window) return;
    function notify() {
        try {
            var path = window.location.pathname || '';
            var marker = '/ustleaf-site/';
            var idx = path.indexOf(marker);
            var rel = idx >= 0 ? path.slice(idx + marker.length) : path.split('/').slice(-1)[0];
            if (!rel) rel = 'index.html';
            window.parent.postMessage({
                type: 'ustleaf:nav',
                page: document.body ? (document.body.dataset.page || '') : '',
                rel: rel + (window.location.search || '') + (window.location.hash || ''),
                path: rel,
                search: window.location.search || '',
                hash: window.location.hash || '',
                title: document.title || ''
            }, '*');
        } catch (e) {}
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', notify, { once: true });
    } else {
        notify();
    }
    window.addEventListener('load', notify);
    window.addEventListener('hashchange', notify);
})();

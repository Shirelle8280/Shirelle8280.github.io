(function () {
    if (window.USTLEAF_OPTIMIZED_IMAGES !== true) return;

    function applyResponsiveSource(image) {
        if (!(image instanceof HTMLImageElement) || image.dataset.ustleafResponsive === 'true') return;
        const source = image.getAttribute('src') || '';
        if (!source) return;
        const pathname = decodeURIComponent(new URL(source, document.baseURI).pathname).replace(/^\/+/, '');
        const variant = (window.USTLEAF_IMAGE_VARIANTS || {})[pathname];
        if (!variant) return;
        const siteRoot = new URL('/', document.baseURI);
        const smallSource = new URL(variant.small, siteRoot).href;
        const defaultSource = new URL(variant.default, siteRoot).href;
        image.srcset = `${smallSource} ${variant.small_width}w, ${defaultSource} ${variant.default_width}w`;
        const fullWidth = image.classList.contains('hero-bg-image') || Boolean(image.closest('.hero, .gallery-hero, .album-hero'));
        image.sizes = image.sizes || (fullWidth
            ? '100vw'
            : '(max-width: 720px) 100vw, (max-width: 1200px) 50vw, 33vw');
        if (!image.hasAttribute('loading') && !image.classList.contains('hero-bg-image')) image.loading = 'lazy';
        image.dataset.ustleafResponsive = 'true';
    }

    function scan(root) {
        if (root instanceof HTMLImageElement) applyResponsiveSource(root);
        if (root.querySelectorAll) root.querySelectorAll('img').forEach(applyResponsiveSource);
    }

    function start() {
        scan(document);
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes') scan(mutation.target);
                mutation.addedNodes.forEach(scan);
            });
        });
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['src']
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();

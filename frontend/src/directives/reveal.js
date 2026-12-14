export const revealDirective = {
  mounted(el, binding) {
    const delay = typeof binding.value === 'number' ? binding.value : 0;
    el.classList.add('reveal');
    if (delay > 0) {
      el.style.setProperty('--reveal-delay', `${delay}ms`);
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-visible');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add('is-visible');
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    el._revealObserver = observer;
    observer.observe(el);
  },
  unmounted(el) {
    if (el._revealObserver) {
      el._revealObserver.disconnect();
    }
  }
};

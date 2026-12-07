/** Hace aparecer suavemente los elementos con [data-reveal] cuando entran en pantalla. */
export function startReveal() {
  const show = (el) => el.setAttribute('data-in', '')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!('IntersectionObserver' in window) || reduce) {
    const all = () => document.querySelectorAll('[data-reveal]').forEach(show)
    all()
    new MutationObserver(all).observe(document.body, {
      childList: true,
      subtree: true,
    })
    return
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          show(e.target)
          io.unobserve(e.target)
        }
    },
    {
      rootMargin: '0px 0px -40px 0px',
      threshold: 0,
    },
  )
  const scan = () =>
    document.querySelectorAll('[data-reveal]:not([data-obs])').forEach((el) => {
      el.setAttribute('data-obs', '')
      io.observe(el)
    })
  scan()
  // al llegar al final de la página no queda nada escondido
  window.addEventListener(
    'scroll',
    () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
        document.querySelectorAll('[data-reveal]:not([data-in])').forEach(show)
      }
    },
    {
      passive: true,
    },
  )
  new MutationObserver(scan).observe(document.body, {
    childList: true,
    subtree: true,
  })
}

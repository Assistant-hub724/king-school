/* Aylantirganda bloklarning navbat bilan paydo bo‘lishi */
const io = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target as HTMLElement;
      io!.unobserve(el);
      el.classList.add("in");
      const d = Number(el.style.getPropertyValue("--i") || 0) * 70;
      setTimeout(() => el.classList.add("done"), 700 + d);
    }), { rootMargin: "0px 0px -6% 0px", threshold: 0.05 })
  : null;

/** instant = true: animatsiyasiz darhol ko‘rsatish (masalan, til almashtirilganda) */
export function reveal(root: ParentNode, instant = false): void {
  const els = Array.from(root.querySelectorAll<HTMLElement>("[data-rv]:not(.in):not([data-rvq])"));
  let group: Element | null = null, n = 0;
  for (const el of els) {
    el.dataset.rvq = "1";
    if (instant || !io) { el.classList.add("in", "instant"); continue; }
    // bir guruh ichida navbatma-navbat (eng ko‘pi 4 qadam)
    if (el.parentElement !== group) { group = el.parentElement; n = 0; }
    el.style.setProperty("--i", String(n++ % 4));
    io.observe(el);
  }
}

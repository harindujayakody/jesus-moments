// Sticky header: show its bottom line only once the page has scrolled.
const bar = document.querySelector('.bar');
if (bar) {
  const update = () => bar.classList.toggle('is-scrolled', scrollY > 4);
  addEventListener('scroll', update, { passive: true });
  update();
}

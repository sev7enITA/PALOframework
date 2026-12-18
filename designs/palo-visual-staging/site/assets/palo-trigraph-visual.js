function openReference() {
  const section = document.getElementById(location.hash.slice(1));
  const drawer = section?.closest('.tri-drawer, .tri-step');
  if (!drawer) return;

  drawer.open = true;
  if (section !== drawer) {
    const nested = section.closest('details');
    if (nested) nested.open = true;
  }
  section.scrollIntoView();
}

window.addEventListener('hashchange', openReference);
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash === location.hash) openReference();
});
openReference();

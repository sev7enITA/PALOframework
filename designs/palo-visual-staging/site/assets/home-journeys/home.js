const panels = Array.from(document.querySelectorAll('.panel'));
const routeLinks = Array.from(document.querySelectorAll('.routes a'));
const defaultPanel = panels[0];
function selectRoute(moveFocus) {
  const fragment = location.hash.slice(1);
  const target = document.getElementById(fragment);
  const panel = panels.find(item => item.id === fragment) || defaultPanel;
  const projectResources = target?.closest('details.legacy-index');
  if (projectResources) projectResources.open = true;
  for (const item of panels) item.hidden = item !== panel;
  for (const link of routeLinks) {
    if (link.hash === '#' + panel.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (moveFocus && location.hash === '#' + panel.id) {
    panel.scrollIntoView({block: 'nearest'});
    panel.querySelector('h3').focus({preventScroll: true});
  } else if (moveFocus && projectResources) {
    target.scrollIntoView({block: 'nearest'});
  }
}
selectRoute(Boolean(location.hash));
window.addEventListener('hashchange', () => selectRoute(true));
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash && panels.some(item => '#' + item.id === link.hash)) {
    selectRoute(true);
  }
});

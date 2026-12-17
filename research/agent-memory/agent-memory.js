const replay = document.querySelector("[data-replay]");
const flow = replay.querySelector(".flow");
const controls = replay.querySelector(".replay-controls");
const play = controls.querySelector(".play");
const previous = controls.querySelector("[data-previous]");
const next = controls.querySelector("[data-next]");
const counter = controls.querySelector(".counter");
const tracer = replay.querySelector(".tracer");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const steps = Array.from(flow.querySelectorAll(".flow-static"), (staticContent) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "flow-step";
  button.append(...staticContent.childNodes);
  staticContent.replaceWith(button);
  return button;
});

let current = 0;
let timer;

function select(index) {
  current = index;
  for (const [stepIndex, step] of steps.entries()) {
    if (stepIndex === current) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  }
  counter.querySelector(".counter-number").textContent = `${current + 1} / ${steps.length}`;
  counter.querySelector(".visually-hidden").textContent = ". " + steps[current].querySelector(".step-label").textContent;
  tracer.style.setProperty("--step", current);
  previous.disabled = current === 0;
  next.disabled = current === steps.length - 1;
}

function stop() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = current === steps.length - 1 ? play.dataset.replayLabel : play.dataset.playLabel;
  play.setAttribute("aria-pressed", "false");
}

function move(index) {
  select(index);
  stop();
}

function start() {
  if (timer !== undefined) {
    stop();
    return;
  }
  if (current === steps.length - 1) select(0);
  play.textContent = play.dataset.pauseLabel;
  play.setAttribute("aria-pressed", "true");
  timer = setInterval(() => {
    select(current + 1);
    if (current === steps.length - 1) stop();
  }, 2900);
}

for (const [index, step] of steps.entries()) step.addEventListener("click", () => move(index));
for (const link of document.querySelectorAll(".memory-graph")) {
  const index = steps.findIndex(step => step.parentElement.id === link.hash.slice(1));
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    move(index);
    history.pushState(null, "", link.hash);
    steps[index].scrollIntoView({ block: "center" });
    steps[index].focus({ preventScroll: true });
  });
}
previous.addEventListener("click", () => move(current - 1));
next.addEventListener("click", () => move(current + 1));
play.addEventListener("click", start);
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
function syncMotionPreference() {
  stop();
  play.hidden = reducedMotion.matches;
}
function followHash() {
  const index = steps.findIndex(step => "#" + step.parentElement.id === location.hash);
  move(Math.max(0, index));
}
reducedMotion.addEventListener("change", syncMotionPreference);
window.addEventListener("hashchange", followHash);
followHash();
controls.hidden = false;
tracer.hidden = false;
syncMotionPreference();

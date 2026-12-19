(() => {
  'use strict';

  const replay = document.querySelector('[data-replay]');
  const traceNodes = Array.from(document.querySelectorAll('[data-node]'));
  const traceStages = [['source'], ['scope'], ['context'], ['answer', 'action'], ['verify']];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let traceTimer;

  function drawTrace(stage) {
    traceNodes.forEach((node) => {
      const index = traceStages.findIndex((keys) => keys.includes(node.dataset.node));
      node.classList.toggle('is-current', index === stage);
      node.classList.toggle('is-past', index < stage);
    });
    if (stage < traceStages.length - 1) {
      traceTimer = window.setTimeout(() => drawTrace(stage + 1), 420);
    }
  }

  replay.hidden = false;
  replay.addEventListener('click', () => {
    window.clearTimeout(traceTimer);
    drawTrace(reducedMotion.matches ? traceStages.length - 1 : 0);
  });

  const filters = document.querySelector('[data-filters]');
  const filterButtons = Array.from(filters.querySelectorAll('[data-filter]'));
  const techniqueRows = Array.from(document.querySelectorAll('.case'));
  const resultCount = document.querySelector('[data-result-count]');

  function filterTechniques(group) {
    let visible = 0;
    filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === group));
    });
    techniqueRows.forEach((row) => {
      row.hidden = group !== 'all' && row.dataset.group !== group;
      if (!row.hidden) visible += 1;
    });
    resultCount.textContent = `${visible} ${visible === 1 ? 'technique' : 'techniques'}`;
  }

  function revealLinkedCase() {
    const linkedCase = techniqueRows.find((row) => `#${row.id}` === window.location.hash);
    if (linkedCase) {
      filterTechniques('all');
      linkedCase.open = true;
    }
  }

  filters.hidden = false;
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => filterTechniques(button.dataset.filter));
  });
  revealLinkedCase();
  window.addEventListener('hashchange', revealLinkedCase);

  const scenarios = {
    expansion: {
      description: 'A valid match can introduce restricted material when the system adds its parent section.',
      initial: 'Verify access after expansion and before passing context to the model.',
      steps: [
        { title: 'Apply metadata filters', witness: 'Allowed child excerpt', detail: 'The exact excerpt is eligible for the user and purpose.' },
        { title: 'Expand to parent', witness: 'Restricted note added', detail: 'The parent includes a note outside the user’s access scope.' },
        { title: 'Recheck every span', witness: 'Hold restricted context', detail: 'The gate detects the restricted span. The expanded context is held.' },
        { title: 'Send to the model', witness: 'Blocked by scope check', detail: 'The restricted context never reaches the model in this rehearsal.' }
      ]
    },
    stale: {
      description: 'The top-level index reflects a relevant policy revision. A detailed replica still serves the superseded version.',
      initial: 'Check the applicable version along the serving path, including every relevant replica and cache.',
      steps: [
        { title: 'Observe policy revision', witness: 'Effective date confirmed', detail: 'The reviewer confirms the revised policy applies to this request.' },
        { title: 'Route to replica', witness: 'Superseded cached passage', detail: 'The retrieval route finds a copy from the previous release.' },
        { title: 'Verify served version', witness: 'Hold mixed-version path', detail: 'A read probe detects a version mismatch. The path is placed on hold.' },
        { title: 'Return the answer', witness: 'Blocked until verified', detail: 'Keep the affected route on hold until independent checks confirm the applicable version.' }
      ]
    },
    fallback: {
      description: 'An agent loses access to an internal connector and proposes to use a public search endpoint.',
      initial: 'Check data, destination and delegated scope for every subquery and fallback before transmission.',
      steps: [
        { title: 'Read internal source', witness: 'Connector unavailable', detail: 'The internal connector times out before a usable response is returned.' },
        { title: 'Propose fallback', witness: 'External search selected', detail: 'The assistant proposes a query containing restricted project details.' },
        { title: 'Check destination', witness: 'Deny this transmission', detail: 'The fallback cannot receive this data class. The egress gate denies the request.' },
        { title: 'Send the query', witness: 'Blocked before egress', detail: 'The proposed query stays inside the approved boundary in this rehearsal.' }
      ]
    }
  };

  const scenarioPicker = document.querySelector('[data-scenarios]');
  const scenarioButtons = Array.from(scenarioPicker.querySelectorAll('[data-scenario]'));
  const description = document.querySelector('[data-scenario-description]');
  const track = document.querySelector('[data-scenario-track]');
  const status = document.querySelector('[data-run-state]');
  const statusTitle = status.querySelector('strong');
  const statusDetail = status.querySelector('span');
  const controls = document.querySelector('[data-simulation-actions]');
  const advance = controls.querySelector('[data-advance]');
  const reset = controls.querySelector('[data-reset]');
  let activeScenario = 'expansion';
  let current = -1;

  function scenarioStep(step, index) {
    const item = document.createElement('li');
    const code = document.createElement('span');
    const title = document.createElement('strong');
    const witness = document.createElement('small');
    code.className = 'step-code';
    code.textContent = String(index + 1).padStart(2, '0');
    title.textContent = step.title;
    witness.textContent = step.witness;
    item.append(code, title, witness);
    return item;
  }

  function updateStep() {
    const scenario = scenarios[activeScenario];
    const checkedStep = 2;
    track.querySelectorAll('li').forEach((item, index) => {
      item.classList.toggle('is-current', index === current);
      item.classList.toggle('is-past', index < current);
      item.classList.toggle('is-gate', index === checkedStep && current >= checkedStep);
      item.classList.toggle('is-held', index > checkedStep && current >= checkedStep);
      if (index === current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    status.classList.toggle('is-gate', current >= checkedStep);
    const selected = scenario.steps[current];
    statusTitle.textContent = selected ? selected.witness : 'Control to test';
    statusDetail.textContent = selected ? selected.detail : scenario.initial;
    advance.textContent = current < 0 ? 'Start walkthrough →' : current === scenario.steps.length - 1 ? 'Replay walkthrough ↻' : 'Next step →';
  }

  function changeScenario(key) {
    activeScenario = key;
    current = -1;
    const scenario = scenarios[key];
    scenarioButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.scenario === key));
    });
    description.textContent = scenario.description;
    track.replaceChildren(...scenario.steps.map(scenarioStep));
    updateStep();
  }

  scenarioPicker.hidden = false;
  controls.hidden = false;
  scenarioButtons.forEach((button) => {
    button.addEventListener('click', () => changeScenario(button.dataset.scenario));
  });
  advance.addEventListener('click', () => {
    current = (current + 1) % scenarios[activeScenario].steps.length;
    updateStep();
  });
  reset.addEventListener('click', () => {
    current = -1;
    updateStep();
  });
})();

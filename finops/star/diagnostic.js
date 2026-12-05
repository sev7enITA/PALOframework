'use strict';
const {scope, roles, detailedHandoffs, grades, formula} = JSON.parse(document.getElementById('diagnostic-data').textContent);
const states = [['unassessed','Unassessed','Review the suggested records before rating this role.'], ...grades.map(([key,label,short])=>[key,label,short])];
const entry = Object.fromEntries(states.map(([key,label,help])=>[key,{label,help}]));
const requiredStar = ['Situation','Task','Action','Result'];
const ids = roles.map(role=>role.theme);
const storageKey = 'palo.ai-finops.star.ratings.v1';
const blank = () => Object.fromEntries(ids.map(id=>[id,'unassessed']));
const state = blank();
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const tabs = document.getElementById('tabs');
const panels = document.getElementById('panels');
const list = document.getElementById('status-list');
const overall = document.getElementById('overall');
const reset = document.getElementById('reset');
const storageNote = document.getElementById('storage-note');
const tabMap = new Map();
const panelMap = new Map();
const scoreMap = new Map();
let activeRole;
let animation;
let storageAvailable = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved && typeof saved === 'object') {
    for (const id of ids) if (Object.hasOwn(entry,saved[id])) state[id] = saved[id];
  }
} catch (error) {
  if (!(error instanceof SyntaxError)) storageAvailable = false;
}
const element = (name, text, className) => {
  const e = document.createElement(name);
  if (text) e.textContent = text;
  if (className) e.className = className;
  return e;
};
function persist() {
  if (!storageAvailable) return;
  try {
    if (Object.values(state).every(rating=>rating==='unassessed')) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey,JSON.stringify(state));
  } catch {
    storageAvailable = false;
    storageNote.textContent = 'Selections last for this session.';
  }
}
function roleFromUrl() {
  const fragment = window.location.hash.slice(1);
  return ids.includes(fragment) ? fragment : ids[0];
}
function selectRole(id, movingFocus = false, updateLocation = true) {
  if (id !== activeRole) {
    animation?.cancel();
    activeRole = id;
    for (const key of ids) {
      const selected = key === id;
      const tab = tabMap.get(key);
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panelMap.get(key).hidden = !selected;
      scoreMap.get(key).button.setAttribute('aria-current',String(selected));
    }
    if (!motion.matches) {
      animation = panelMap.get(id).animate([{opacity:.6,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'cubic-bezier(.16,.72,.25,1)'});
    }
  }
  if (updateLocation && window.location.hash !== `#${id}`) {
    window.history.pushState(null, '', `#${id}`);
  }
  if (movingFocus) tabMap.get(id).focus();
}
function refreshScores() {
  const values = Object.values(state);
  for (const id of ids) {
    const value = state[id];
    const {score, help, options} = scoreMap.get(id);
    score.className = `dot ${value}`;
    score.textContent = entry[value].label;
    help.textContent = entry[value].help;
    options.get(value).checked = true;
  }
  let status = 'unassessed';
  let name = 'Review incomplete';
  let detail = `${values.filter(value=>value!=='unassessed').length} of ${roles.length} roles rated. Review the evidence for each role.`;
  if (values.includes('red')) {
    status = 'red'; name = 'Pause scaling'; detail = 'At least one role reports a missing or failed material control.';
  } else if (values.includes('amber')) {
    status = 'amber'; name = 'Close evidence gaps'; detail = 'Assign an owner and due date. Review any outstanding roles before deciding.';
  } else if (values.every(value=>value==='green')) {
    status = 'green'; name = 'All roles marked green'; detail = 'The recorded ratings support a sponsor review against agreed limits.';
  }
  overall.className = `overall ${status}`;
  overall.firstElementChild.textContent = name;
  overall.lastElementChild.textContent = detail;
  reset.disabled = values.every(value=>value==='unassessed');
}
function makeBrief(title, text, flavor = '') {
  const section = element('section',null,`briefing ${flavor}`.trim());
  section.append(element('h3',title),element('p',text));
  return section;
}
for (const [index,role] of roles.entries()) {
  const id = role.theme;
  const tab = element('button',role.name,`tab ${id}`);
  tab.type = 'button'; tab.id = `tab-${id}`;
  tab.setAttribute('role','tab'); tab.setAttribute('aria-controls',`panel-${id}`); tab.setAttribute('aria-selected','false'); tab.tabIndex = -1;
  tab.addEventListener('click',()=>selectRole(id));
  tab.addEventListener('keydown',event=>{
    const targets = {ArrowLeft:(index+ids.length-1)%ids.length,ArrowRight:(index+1)%ids.length,Home:0,End:ids.length-1};
    if (!Object.hasOwn(targets,event.key)) return;
    event.preventDefault(); selectRole(ids[targets[event.key]],true);
  });
  tabMap.set(id,tab);
  tabs.append(tab);
  const panel = element('section',null,`role-panel ${id}`);
  panel.id = `panel-${id}`; panel.setAttribute('role','tabpanel'); panel.setAttribute('aria-labelledby',tab.id); panel.tabIndex = 0; panel.hidden = true;
  panel.append(element('p',role.owner,'role-owner'),element('h2',role.headline,'role-title'));
  const steps = element('ol',null,'steps');
  role.star.forEach(([,body],stepIndex)=>{
    const label = requiredStar[stepIndex];
    const li = element('li',null,'step');
    const token = element('span',label[0],'step-token'); token.setAttribute('aria-hidden','true');
    const prose = element('div'); prose.append(element('h3',label),element('p',body));
    li.append(token,prose); steps.append(li);
  });
  const review = element('fieldset',null,'review');
  review.append(element('legend',`Rate the ${role.name.toLowerCase()} evidence`));
  const choices = element('div',null,'choices');
  const help = element('p',null,'review-help'); help.id = `help-${id}`;
  review.setAttribute('aria-describedby',help.id);
  const options = new Map();
  for (const [value,label] of states) {
    const wrap = element('label',null,`choice ${value}`);
    const input = element('input'); input.type = 'radio'; input.name = `${id}-state`; input.value = value;
    input.addEventListener('change',()=>{
      if (input.checked) { state[id] = value; persist(); refreshScores(); }
    });
    wrap.append(input,element('span',label)); choices.append(wrap); options.set(value,input);
  }
  review.append(choices,help);
  panel.append(steps,makeBrief(role.evidenceTitle,role.evidence),makeBrief('What blocks progress',role.fail,'block'),review);
  panelMap.set(id,panel); panels.append(panel);
  const item = element('li'); const button = element('button'); button.type = 'button';
  const score = element('span',null,'dot'); button.append(element('span',role.name),score);
  button.addEventListener('click',()=>selectRole(id,true));
  item.append(button); list.append(item); scoreMap.set(id,{score,button,options,help});
}
const directions = [[0,1],[1,2],[2,0]];
for (const [index,[,text]] of detailedHandoffs.entries()) {
  const item = element('li'); const heading = element('h3',null,'exchange-title');
  directions[index].forEach((roleIndex,side)=>{
    const role = roles[roleIndex];
    if (side) { const arrow = element('span','and','exchange-arrow'); arrow.setAttribute('aria-label','exchanges evidence with'); heading.append(arrow); }
    const label = index === 2 && role.theme === 'executive' ? 'Executive / Finance' : role.name;
    const link = element('button',label,role.theme); link.type = 'button'; link.addEventListener('click',()=>selectRole(role.theme,true));
    heading.append(link);
  });
  item.append(heading,element('p',text)); document.getElementById('exchanges').append(item);
}
document.getElementById('scope').textContent = scope.short;
document.getElementById('cost').textContent = formula;
if (!storageAvailable) storageNote.textContent = 'Selections last for this session.';
reset.addEventListener('click',()=>{ Object.assign(state,blank()); persist(); refreshScores(); tabMap.get(activeRole).focus(); });
function syncRoleFromUrl() {
  selectRole(roleFromUrl(), false, false);
}
window.addEventListener('popstate', syncRoleFromUrl);
window.addEventListener('hashchange', syncRoleFromUrl);
syncRoleFromUrl();
refreshScores();

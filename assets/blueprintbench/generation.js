(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=(v,d=0)=>typeof v==='number' && Number.isFinite(v)?v.toLocaleString('en-GB',{maximumFractionDigits:d,minimumFractionDigits:d}):'N/A';
  let data,selected=[];
  const setExportReady=ready=>{for(const id of ['export-csv','export-json'])$(id).disabled=!ready;};
  const identity=r=>r.configuration_id||r.model;
  const model=id=>data.models.find(m=>m.id===id);
  const rowModel=r=>model(identity(r));
  const source=id=>data.sources.find(s=>s.id===id);
  const native=(r,key)=>r.native_usage_available===false?null:r.usage?.[key];
  function download(name,type,text){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function chart(){
    $('generation-chart').innerHTML=(data.analysis.by_configuration||data.analysis.by_model).map(row=>{
      const parts=[['match',row.matched_decisions,'Matches draft'],['diverge',row.disagreed_decisions,'Diverges'],['unassessed',row.unassessed_decisions,'Unassessed'],['missing',row.missing_decisions,'Missing']];
      const label=parts.map(([,v,n])=>`${n}: ${v}`).join('; ');
      return '<div class="gen-chart-row"><strong>'+esc(rowModel(row).name)+'</strong><div class="gen-bar" role="img" aria-label="'+esc(label)+'">'+parts.map(([cls,v,n])=>'<span class="'+cls+'" data-chart-width="'+(100*v/row.assigned_decisions)+'" title="'+esc(n+': '+v)+'"></span>').join('')+'</div><span class="gen-count">'+fmt(row.matched_decisions)+' / '+fmt(row.assigned_decisions)+' matches</span></div>';
    }).join('');
    $('generation-chart').querySelectorAll('[data-chart-width]').forEach(segment => {
      const width = Number(segment.dataset.chartWidth);
      if (Number.isFinite(width)) segment.style.width = `${width}%`;
    });
  }
  function render(){
    $('run-detail').replaceChildren();
    selected=data.analysis.rows.filter(r=>($('document-filter').value==='all'||r.task_id===$('document-filter').value)&&($('model-filter').value==='all'||identity(r)===$('model-filter').value)&&($('repetition-filter').value==='all'||r.repetition===Number($('repetition-filter').value)));
    const sort=$('order-filter').value;
    selected.sort((a,b)=>sort==='cost'?(a.cost_usd??Infinity)-(b.cost_usd??Infinity):sort==='duration'?(a.display_elapsed_seconds??Infinity)-(b.display_elapsed_seconds??Infinity):sort==='matches'?b.matched_decisions-a.matched_decisions:identity(a).localeCompare(identity(b))||a.task_id.localeCompare(b.task_id)||a.repetition-b.repetition);
    const assigned=selected.reduce((n,r)=>n+r.assigned_decisions,0);
    $('selection-summary').textContent=`${selected.length} of ${data.analysis.summary.assigned_calls} assigned calls shown; ${assigned} assigned component decisions in this selection. The chart retains the complete study denominator.`;
    $('run-table').innerHTML=selected.map(r=>'<tr><td>'+esc(rowModel(r).name)+'<small>'+esc(rowModel(r).access_channel)+' · cloud</small><small>Requested: '+esc(r.pinned_provider||rowModel(r).provider_pin)+'</small><small>Returned: '+esc(r.returned_provider||'not observed')+'</small></td><td>'+esc(source(r.task_id).title)+'<small>Repetition '+r.repetition+'</small></td><td>'+esc(r.collection_failure||r.state)+'<small>'+(r.collection_failure?'Not assessed':r.structural_valid?'Accepted':r.analysis_status==='not_run'?'Not run':'Not accepted')+'</small></td><td>'+fmt(r.matched_decisions)+' / '+fmt(r.assigned_decisions)+'</td><td>'+fmt(r.disagreed_decisions)+'</td><td>'+fmt(r.unassessed_decisions)+' / '+fmt(r.missing_decisions)+'</td><td>'+fmt(r.cost_usd,5)+'<small>'+esc(r.cost_status)+'</small>'+(r.cost_zero_reason?'<small>'+esc(r.cost_zero_reason)+'</small>':'')+'</td><td>'+fmt(r.display_elapsed_seconds,1)+' s<small>'+esc(r.duration_basis)+'</small></td><td>'+fmt(native(r,'native_prompt_tokens'))+' / '+fmt(native(r,'native_completion_tokens'))+'<small>Reasoning: '+fmt(native(r,'native_reasoning_tokens'))+'</small><small>Cached input: '+fmt(native(r,'native_cached_tokens'))+'</small></td><td><button data-run="'+esc(r.id)+'">Inspect</button></td></tr>').join('');
  }
  function detail(id){
    const r=data.analysis.rows.find(x=>x.id===id);if(!r)return;
    let html='<h3>'+esc(rowModel(r).name)+' · '+esc(source(r.task_id).title)+' · repetition '+r.repetition+'</h3><p>Returned model: <code>'+esc(r.returned_model||'not observed')+'</code><br>Serving provider: '+esc(r.returned_provider||'not observed')+' · Access: '+esc(rowModel(r).access_channel)+'<br>Generation ID: <code>'+esc(r.provider_request_id||'unavailable')+'</code><br>Recorded: '+esc(r.recorded_at||'not run')+'</p>';
    if(r.collection_failure)html+='<h4>Collection failure</h4><p class="gen-draft">'+esc(r.collection_failure)+'. No complete model answer was captured. Contract parsing and semantic assessment cannot establish a model error from this capture.</p>'+(r.cost_zero_reason?'<p>'+esc(r.cost_zero_reason)+'</p>':'');
    if(r.issues?.length)html+=(r.collection_failure?'<details><summary>Capture processing diagnostics</summary><p>These diagnostics describe the retained capture, not model reasoning or semantic quality.</p>':'<h4>Contract or provenance issues</h4>')+'<ul>'+r.issues.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>'+(r.collection_failure?'</details>':'');
    if(r.capture_tool_error)html+='<details><summary>Retained connector error</summary><pre>'+esc(r.capture_tool_error)+'</pre></details>';
    if(r.scenarios?.length)html+='<h4>Execution against draft reference situations</h4><div class="table-scroll"><table><thead><tr><th>Situation</th><th>Generated output</th><th>Model decision</th><th>Draft reference</th><th>Comparison</th></tr></thead><tbody>'+r.scenarios.flatMap(s=>(s.decisions||[]).map(d=>'<tr><td>'+esc(s.id)+'</td><td>'+esc(d.output)+'</td><td>'+esc(d.predicted)+'</td><td>'+esc(d.draft_expected)+'</td><td>'+(d.matches_draft?'Matches draft':'Diverges')+'</td></tr>')).join('')+'</tbody></table></div>';
    if(r.blueprint)html+='<h4>Generated blueprint</h4><p class="gen-draft">Unapproved model output. A successful contract check does not establish semantic correctness or business approval.</p><button id="export-blueprint" data-id="'+esc(id)+'">Export this blueprint JSON</button><details><summary>Inspect generated content</summary><pre>'+esc(JSON.stringify(r.blueprint.content,null,2))+'</pre></details>';
    if(typeof r.raw_output==='string')html+='<details class="gen-raw-response"><summary>Retained answer/capture</summary><p>Retained UTF-8 answer or connector capture, including incomplete responses and upstream errors. No repair or semantic correction is applied.</p><pre id="raw-model-answer">'+esc(r.raw_output)+'</pre></details>';
    html+='<h4>Token and charge context</h4><p>Native provider prompt / completion: '+fmt(native(r,'native_prompt_tokens'))+' / '+fmt(native(r,'native_completion_tokens'))+'. Router-reported prompt / completion: '+fmt(r.usage?.router_prompt_tokens)+' / '+fmt(r.usage?.router_completion_tokens)+'. Reasoning: '+fmt(native(r,'native_reasoning_tokens'))+'. Cached input: '+fmt(native(r,'native_cached_tokens'))+'. Reported cache adjustment: USD '+fmt(r.usage?.cache_discount_usd,6)+'. Counters may overlap; reasoning is not added again. A negative cache adjustment is not treated as measured savings.</p>';
    html+='<p>Request SHA-256: <code>'+esc(r.request_json_sha256||'not recorded')+'</code><br>Output SHA-256: <code>'+esc(r.output_txt_sha256||'not recorded')+'</code></p>';
    $('run-detail').innerHTML=html;$('run-detail').focus();$('run-detail').scrollIntoView({behavior:'smooth',block:'start'});
  }
  const filters=()=>({document:$('document-filter').value,model:$('model-filter').value,repetition:$('repetition-filter').value,order:$('order-filter').value});
  function csvCell(v){let s=v==null?'N/A':String(v);if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
  async function init(){
    setExportReady(false);
    const response=await fetch('downloads/blueprintbench/generation-results.json');if(!response.ok)throw Error('Data unavailable: HTTP '+response.status);data=await response.json();
    for(const s of data.sources)$('document-filter').add(new Option(s.title,s.id));
    for(const m of data.models)$('model-filter').add(new Option(m.name,m.id));
    $('document-cards').innerHTML=data.sources.map(s=>{const t=data.design.tasks.find(t=>t.id===s.id);return '<article><h3>'+esc(s.title)+'</h3><p>'+esc(s.edition)+'</p><p><strong>'+s.supplied_page_count+' pages</strong> supplied in full within the documented boundary; '+fmt(s.source_character_count)+' extracted characters.</p><p>'+esc(t.business_scope)+'</p><p>'+t.required_outputs.length+' decision outputs · 12 assessment situations · '+data.analysis.rows.filter(r=>r.task_id===s.id).length+' assigned requests.</p><a href="'+esc(s.source_url)+'">Source publication ↗</a><details><summary>Task outputs and provenance</summary><ul>'+t.required_outputs.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ul><p>Physical PDF pages '+s.supplied_page_numbers[0]+' to '+s.supplied_page_numbers[1]+' inclusive. Source PDF SHA-256: <code>'+esc(s.pdf_sha256)+'</code></p><p>'+esc(s.exposure)+'</p></details></article>';}).join('');
    $('configuration-cards').innerHTML=data.models.map(m=>'<article><h3>'+esc(m.name)+'</h3><dl><dt>Access / execution</dt><dd>'+esc(m.access_channel)+' / cloud API</dd><dt>Pinned serving endpoint</dt><dd>'+esc(m.provider_pin)+'</dd><dt>Advertised model revision</dt><dd>'+esc(m.advertised_endpoint)+'</dd><dt>Advertised context capacity</dt><dd>'+fmt(m.advertised_context_tokens)+' tokens</dd><dt>Reasoning / output ceiling</dt><dd>high / 32,768 tokens including reasoning</dd><dt>Quantisation</dt><dd>'+esc(m.quantization)+'</dd><dt>Temperature and seed</dt><dd>Not exposed by the connector; provider defaults</dd><dt>Routing fallback / retries</dt><dd>Disabled / none planned</dd></dl></article>').join('');
    $('limitations').innerHTML=data.analysis.limitations.map(x=>'<li>'+esc(x)+'</li>').join('');
    const b=data.budget;
    $('budget-details').textContent='Study known charge: USD '+fmt(b.known_campaign_cost_usd,6)+'. Conservative cumulative commitment: USD '+fmt(b.conservative_cumulative_committed_usd,6)+' of USD 40. Prior unresolved-cost reserve: USD '+fmt(b.previous_unknown_cost_reserve_usd,6)+'. Current unresolved-cost reserve: USD '+fmt(b.current_unknown_cost_reserve_usd,6)+'. Accounting status: '+(b.status||'not started')+'.';
    chart();render();setExportReady(true);
    for(const id of ['document-filter','model-filter','repetition-filter','order-filter'])$(id).addEventListener('change',render);
    $('run-table').addEventListener('click',e=>{const button=e.target.closest('[data-run]');if(button)detail(button.dataset.run);});
    $('run-detail').addEventListener('click',e=>{const button=e.target.closest('#export-blueprint');if(button){const r=data.analysis.rows.find(x=>x.id===button.dataset.id);download(r.id+'-blueprint.json','application/json',JSON.stringify(r.blueprint,null,2));}});
    $('export-json').addEventListener('click',()=>{if($('export-json').disabled)return;download('blueprintbench-generation-selection.json','application/json',JSON.stringify({revision:data.revision,evidence_status:data.evidence_status,qualified:false,filters:filters(),assessment:data.assessment,transport_amendment:data.transport_amendment,fixed_study_summary:data.analysis.summary,models:data.models,sources:data.sources,rows:selected},null,2));});
    $('export-csv').addEventListener('click',()=>{if($('export-csv').disabled)return;const chosen=filters();const meta={revision:data.revision,evidence_status:data.evidence_status,qualified:false,selected_document:chosen.document,selected_model:chosen.model,selected_repetition:chosen.repetition,selected_order:chosen.order,checker_revision:data.assessment?.checker_revision,analysis_path:data.assessment?.analysis_path};const fields=['revision','evidence_status','qualified','selected_document','selected_model','selected_repetition','selected_order','checker_revision','analysis_path','id','configuration_id','model','task_id','repetition','access_channel','pinned_provider','returned_provider','returned_model','state','upstream_statuses','collection_failure','cost_zero_reason','native_usage_available','structural_valid','matched_decisions','assigned_decisions','disagreed_decisions','unassessed_decisions','missing_decisions','cost_usd','cost_status','elapsed_seconds','display_elapsed_seconds','duration_basis','provider_request_id'];download('blueprintbench-generation-selection.csv','text/csv;charset=utf-8',fields.map(csvCell).join(',')+'\r\n'+selected.map(r=>fields.map(k=>csvCell(k==='access_channel'?r.access_channel:Object.hasOwn(meta,k)?meta[k]:r[k])).join(',')).join('\r\n'));});
  }
  init().catch(e=>{setExportReady(false);$('run-detail').replaceChildren();$('selection-summary').textContent='Results could not be loaded. '+e.message;$('generation-chart').textContent='Recorded data unavailable; no values have been substituted.';});
})();

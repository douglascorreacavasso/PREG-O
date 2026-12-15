'use strict';
const $=id=>document.getElementById(id),token=location.hash.slice(1);
history.replaceState(null,'',location.pathname);
const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n);
const pct=n=>new Intl.NumberFormat('pt-BR',{style:'percent',maximumFractionDigits:2}).format(n);
const valid=/^[a-f0-9]{64}$/.test(token);
$('run').disabled=!valid;
$('status').textContent=valid?'Sessão pronta. Execute um estudo fictício.':'Abra o link privado exibido pelo iniciador. A sessão não é armazenada.';
let chartData=null;
function inspectBar(){
 if(!chartData)return;
 const mode=$('chart-period').value,rows=chartData[mode],i=Number($('chart-bar').value),b=rows[i];
 if(!b)return;
 $('candle-detail').textContent=b.date+' · abertura '+money(b.open)+' · máxima '+money(b.high)+' · mínima '+money(b.low)+' · fechamento '+money(b.close)+' · volume '+b.volume;
 const p=mode==='daily'?chartData.pivots[i]:null;
 $('pivot-detail').textContent=p?'Níveis da barra anterior ('+p.source_at+'): P '+money(p.pivot)+' · S1 '+money(p.s1)+' · S2 '+money(p.s2)+' · R1 '+money(p.r1)+' · R2 '+money(p.r2):'Pivôs disponíveis apenas a partir da segunda barra original.';
 const a=mode==='daily'?chartData.atr14[i]:null;
 $('atr-detail').textContent=a===null||a===undefined?'ATR 14: sem amostra suficiente ou agregação semanal.':'ATR 14: '+money(a)+' por barra.';
}
function renderFinancialChart(){
 if(!chartData)return;
 const rows=chartData[$('chart-period').value];
 $('chart-bar').replaceChildren(...rows.map((b,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=b.date.slice(0,10);return o}));
 $('chart-bar').value=String(rows.length-1);
 PregaoChart.render($('financial-chart'),rows);inspectBar();
}
$('chart-period').addEventListener('change',renderFinancialChart);
$('chart-bar').addEventListener('change',inspectBar);
$('portfolio-enabled').addEventListener('change',()=>{$('portfolio-config').hidden=!$('portfolio-enabled').checked});
function tableRow(values,header=false){const tr=document.createElement('tr');for(const x of values){const td=document.createElement(header?'th':'td');td.textContent=x;tr.append(td)}return tr}
function renderPortfolio(p){
 $('portfolio-panel').hidden=!p;if(!p)return;
 $('portfolio-summary').textContent='Patrimônio '+money(p.final_equity)+' · retorno '+pct(p.return_fraction)+' · drawdown '+pct(p.max_drawdown)+' · custos '+money(p.fees)+' · maior peso '+pct(p.concentration.max_weight)+' · HHI '+p.concentration.hhi.toFixed(3)+' · posições efetivas '+p.concentration.effective_positions.toFixed(2);
 $('portfolio-assets').replaceChildren(...p.assets.map(a=>tableRow([a.instrument,pct(a.initial_weight),pct(a.final_weight),money(a.value)])));
 $('portfolio-correlation').replaceChildren(tableRow(['Ativo',...p.correlation.instruments],true),...p.correlation.matrix.map((r,i)=>{
  const tr=tableRow([p.correlation.instruments[i],...r.map(v=>v===null?'indefinida':v.toFixed(3))]);
  r.forEach((v,j)=>tr.children[j+1].className=v===null?'corr-na':v>=.7?'corr-pos-strong':v>=.2?'corr-pos':v<=-.7?'corr-neg-strong':v<=-.2?'corr-neg':'corr-neutral');
  return tr;
 }));
 const c=p.comparison;
 $('rebalance-panel').hidden=!c;
 if(c){
  $('rebalance-summary').textContent=c.events.length+' rebalanceamentos · retorno '+pct(c.return_fraction)+' (estática '+pct(p.return_fraction)+') · drawdown '+pct(c.max_drawdown)+' · custos '+money(c.fees)+' · movimentação '+money(c.traded_value);
  $('rebalance-events').replaceChildren(...c.events.map(e=>tableRow([e.at,money(e.traded),money(e.fees)])));
  const all=[...p.equity,...c.equity],lo=Math.min(...all),hi=Math.max(...all),span=hi-lo||1;
  const line=(vals,color)=>{const el=document.createElementNS('http://www.w3.org/2000/svg','polyline');el.setAttribute('points',vals.map((v,i)=>(20+760*i/Math.max(1,vals.length-1))+','+(200-180*(v-lo)/span)).join(' '));el.setAttribute('fill','none');el.setAttribute('stroke',color);el.setAttribute('stroke-width','2.5');return el};
  $('rebalance-chart').replaceChildren(line(p.equity,'#e9c575'),line(c.equity,'#8cd3ff'));
 }
 const tails=[['Estática',p.historical_risk],['Rebalanceada',c?.historical_risk]].filter(([,r])=>r);
 $('portfolio-tail-summary').textContent=tails.map(([label,r])=>label+': '+r.observations+' retornos fechamento a fechamento; '+r.loss_observations+' perdas ('+pct(r.loss_frequency)+')').join(' | ');
 $('portfolio-tail-rows').replaceChildren(...tails.flatMap(([label,r])=>r.tail.map(t=>tableRow([label,t.confidence+'%',t.tail_observations_equivalent.toFixed(2),t.status==='descritivo'?pct(t.var_fraction):'N/D',t.status==='descritivo'?pct(t.es_fraction):'N/D',t.status==='descritivo'?money(t.var_amount):'N/D',t.status==='descritivo'?money(t.es_amount):'N/D',t.status==='descritivo'?'Descritivo':'Amostra insuficiente (mín. '+t.minimum_observations+')']))));
 $('portfolio-stress').replaceChildren(...p.stress.map(s=>tableRow(['Todos '+pct(s.shock),money(s.loss),money(s.stressed_equity)])),...p.isolated.map(s=>tableRow([s.instrument+' '+pct(s.shock),money(s.loss),money(s.stressed_equity)])));
}
function renderFundamentals(f){
 $('fundamentals-panel').hidden=!f;if(!f)return;
 const pc=x=>x===null?'N/D':pct(x),num=x=>x===null?'N/D':x.toFixed(2);
 $('fundamentals-note').textContent=f.notes;
 $('fundamentals-rows').replaceChildren(...f.companies.map(c=>{const r=c.ratios;return tableRow([c.instrument,pc(r.net_margin),pc(r.roe),num(r.current_ratio),num(r.debt_to_equity),num(r.net_debt_ebitda),pc(r.liabilities_to_assets)])}));
 $('fundamentals-evidence').replaceChildren(...f.companies.map(c=>{const section=document.createElement('section'),title=document.createElement('h3'),p=document.createElement('p'),list=document.createElement('ul');title.textContent=c.document_id;p.textContent=c.period_start+' — '+c.period_end+' | publicado '+c.published_at+' | SHA-256 '+c.content_hash;for(const [k,e] of Object.entries(c.evidence)){const li=document.createElement('li');li.textContent=k+' · linha '+e.line+' · '+e.raw;list.append(li)}section.append(title,p,list);return section}));
}
function render(result){
 const p=result.study.proof;
 $('equity').textContent=money(p.final_equity);$('return').textContent=pct(p.return_fraction);$('risk').textContent=pct(p.max_drawdown);$('fees').textContent=money(p.fees);
 $('verdict').textContent=p.verdict.status+' — nenhuma aprovação operacional';
 $('missing').replaceChildren(...p.verdict.missing.map(m=>{const li=document.createElement('li');li.textContent=m;return li}));
 const vals=p.equity,lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||1;
 const poly=document.createElementNS('http://www.w3.org/2000/svg','polyline');poly.setAttribute('points',vals.map((v,i)=>(20+760*i/Math.max(1,vals.length-1))+','+(200-180*(v-lo)/span)).join(' '));poly.setAttribute('stroke','#e9c575');poly.setAttribute('stroke-width','3');poly.setAttribute('fill','none');$('chart').replaceChildren(poly);
 $('chart-summary').textContent='Mínimo '+money(lo)+' · Máximo '+money(hi)+' · '+vals.length+' pontos sintéticos.';
 $('trades').replaceChildren(...p.trades.map(t=>{const tr=document.createElement('tr');for(const v of [t.side,t.signal_at,t.execution_at,money(t.price),money(t.fee)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}return tr}));
 const b=p.baseline,m=p.metrics,ind=p.indicators,s=p.scenarios;
 $('baseline').textContent=b?'Manter posição: '+pct(b.return_fraction)+' · Diferença da estratégia: '+pct(p.return_fraction-b.return_fraction)+' (pontos percentuais).':'Referência indisponível.';
 $('indicators').textContent=ind&&m?'Média móvel final: '+money(ind.sma.at(-1))+' · IFR/RSI 14: '+(ind.rsi14.at(-1)?.toFixed(2)??'sem dado')+' · Volatilidade por barra: '+pct(m.volatility_per_bar):'Indicadores indisponíveis.';
 chartData=ind?.chart||null;renderFinancialChart();
 const w=ind?.weekly_candles?.at(-1);
 $('weekly-summary').textContent=w?'Última semana UTC ('+w.week+'): abertura '+money(w.open)+' · máxima '+money(w.high)+' · mínima '+money(w.low)+' · fechamento '+money(w.close)+' · volume fictício '+w.volume+' · '+w.bars+' barras (sem calendário de bolsa).':'Agregação semanal indisponível.';
 $('scenarios').textContent=s?s.paths+' cenários × '+s.horizon+' barras · P5 '+pct(s.p05)+' · mediana '+pct(s.median)+' · P95 '+pct(s.p95)+' · fração negativa simulada '+pct(s.negative_fraction):'Cenários indisponíveis.';
 const v=result.validation;
 $('validation-panel').hidden=!v;
 if(v){
  $('validation-summary').textContent=v.total_evaluations+' avaliações ('+v.attempt_count+' base + '+v.sensitivity_attempts+' sensibilidade) · '+v.attempt_count+' tentativas · '+v.training_attempts+' treino · '+v.test_attempts+' teste · diário '+v.journal.manifest_seq+' → '+v.journal.result_seq;
  $('validation-identity').textContent='SHA-256 do conjunto: '+v.identity.dataset_hash;
  $('validation-history').textContent='Execução '+v.history.dataset_run+' neste conjunto; '+v.history.series_run+' nesta série desde a v0.0.8. '+(v.history.reused_dataset?'Dados reutilizados: não é teste independente.':'Primeiro registro nesta versão; não comprova independência.')+' Avaliações previamente planejadas neste conjunto: '+v.history.previous_planned_evaluations_same_dataset+'.';
  $('sensitivity-rows').replaceChildren(...v.sensitivity.map(f=>{const tr=document.createElement('tr');for(const x of [f.fold,pct(f.cost_factor-1),pct(f.return_fraction),pct(f.max_drawdown),money(f.fees)]){const td=document.createElement('td');td.textContent=x;tr.append(td)}return tr}));
  $('validation-rows').replaceChildren(...v.folds.map(f=>{const tr=document.createElement('tr');for(const x of [f.fold,f.selected_period,pct(f.training_return),pct(f.test_return),pct(f.baseline_return),pct(f.test_drawdown)]){const td=document.createElement('td');td.textContent=x;tr.append(td)}return tr}));
 }
 renderPortfolio(result.portfolio);renderFundamentals(result.fundamentals);
 const vMoney=x=>x===null?'N/D':money(x),vPct=x=>x==null?'N/D':pct(x);
 $('fundamental-history').replaceChildren(...(result.fundamental_history||[]).flatMap(h=>h.rows.map(r=>{const tr=tableRow([h.instrument,r.year,vMoney(r.values.revenue),vMoney(r.values.net_income),vPct(r.change?.revenue_growth),vPct(r.change?.income_growth),r.change?.margin_change==null?'N/D':(r.change.margin_change*100).toFixed(2),r.revision_count]);tr.title=r.document_id+' | '+r.published_at+' | SHA-256 '+r.content_hash;return tr})));
 $('results').hidden=false;
}
$('study').addEventListener('submit',async e=>{
 e.preventDefault();if(!valid)return;$('run').disabled=true;$('results').hidden=true;$('status').textContent='Processando estudo pelos serviços locais...';
 try{
  const r=await fetch('/ui/demo',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({period:Number($('period').value),initial_cash:Number($('capital').value),walk_forward:$('walk-forward').checked,fundamentals:$('fundamentals-enabled').checked,...($('portfolio-enabled').checked?{portfolio:['weight-a','weight-b','weight-c'].map(id=>Number($(id).value)),...(Number($('rebalance-every').value)?{rebalance_every:Number($('rebalance-every').value)}:{})}:{})}),signal:AbortSignal.timeout(60000)});
  const data=await r.json();if(!r.ok)throw Error(data.error||'serviço indisponível');render(data);$('status').textContent='Estudo concluído. Resultado fictício e não homologado.';
 }catch(e){$('status').textContent='Não foi possível concluir: '+e.message}finally{$('run').disabled=false}
});

let pdfResult=null,pdfController=null,pdfReview=null,pdfOriginalFile=null,ocrController=null;
const ocrPages=new Map();
const ocrPreviews=new Map();let previewGeneration=0;
$('pdf-run').disabled=!valid;
function confirmDiscard(){return !pdfReview||pdfReview.snapshot().reviewed_cells===0||window.confirm('Há decisões nesta sessão. Continuar pode descartá-las. Salve a revisão antes, se necessário. Continuar?')}
function clearPdf(){
 if(ocrController){ocrController.abort();ocrController=null}
 ocrPages.clear();ocrPreviews.clear();pdfOriginalFile=null;pdfResult=null;pdfReview=null;renderOcr();updateLibraryButtons();$('review-import-file').value='';clearReviewExport();$('review-cell').replaceChildren();$('review-status').textContent='';$('pdf-results').hidden=true;$('pdf-info').textContent='';$('pdf-text').textContent='';$('pdf-page-status').textContent='';$('pdf-page').replaceChildren();$('pdf-table-rows').replaceChildren();$('pdf-table-status').textContent='';
}
function showPdfPage(){
 const page=pdfResult?.pages[Number($('pdf-page').value)];
 if(!page)return;
 $('pdf-page-status').textContent=page.status==='sem_texto_extraivel'?'Sem texto extraível. Pode ser uma página vazia ou digitalizada. OCR não executado.':'Texto extraído — requer revisão.';
 $('pdf-text').textContent=page.text||'(Sem texto extraível)';
 const rows=pdfResult.tables.rows.filter(r=>r.page===page.page);
 $('pdf-table-status').textContent=rows.length+' linhas candidatas nesta página. '+(pdfResult.tables.truncated?'Limite de análise atingido; podem existir outras linhas. ':'')+'Todas requerem revisão.';
 $('pdf-table-rows').replaceChildren(...rows.flatMap(row=>row.cells.map(c=>{
  const suffix=c.kind==='percent'?'%':'';
  const tr=tableRow([row.line,row.label,c.raw+' ('+c.column+')',c.pt===null?'N/D':c.pt+suffix,c.en===null?'N/D':c.en+suffix,c.kind==='missing'?'Ausente':c.ambiguous?'Ambíguo: confira o original':'Não validado']);
  if(c.ambiguous)tr.className='pdf-ambiguous';tr.title=row.raw_line;return tr;
 })));
 renderReviewPage(page.page);renderOcr();
}
$('pdf-page').addEventListener('change',showPdfPage);
$('pdf-clear').addEventListener('click',()=>{
 if(!confirmDiscard())return;
 if(pdfController){pdfController.abort();pdfController=null}
 clearPdf();$('pdf-file').value='';$('pdf-status').textContent='Leitura limpa. Se havia processamento no servidor, ele pode continuar até finalizar.';$('pdf-run').disabled=!valid;
});
$('pdf-form').addEventListener('submit',async e=>{
 e.preventDefault();if(!valid||pdfController)return;
 const file=$('pdf-file').files[0];
 if(!file||file.size<5||file.size>10*1024*1024){$('pdf-status').textContent='Selecione um PDF de até 10 MiB.';return}
 if(!confirmDiscard())return;
 clearPdf();const controller=new AbortController();pdfController=controller;$('pdf-run').disabled=true;$('pdf-status').textContent='Lendo documento localmente na Lente...';
 const timer=setTimeout(()=>controller.abort(),50000);
 try{
  const r=await fetch('/ui/pdf',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/pdf'},body:file,signal:controller.signal});
  const result=await r.json();if(!r.ok)throw Error(result.error||'leitura indisponível');
  if(pdfController!==controller)return;
  pdfResult=result;pdfOriginalFile=file;pdfReview=PregaoPdfReview.create(result);$('pdf-info').textContent=result.page_count+' páginas · SHA-256 '+result.sha256;
  $('pdf-page').replaceChildren(...result.pages.map((p,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent='Página '+p.page;return o}));
  $('pdf-page').value='0';$('pdf-results').hidden=false;showPdfPage();$('pdf-status').textContent='Extração concluída. Revisão humana pendente.';
 }catch(e){if(pdfController===controller)$('pdf-status').textContent=e.name==='AbortError'?'Leitura interrompida ou tempo excedido.':'Falha: '+e.message}
 finally{clearTimeout(timer);if(pdfController===controller){pdfController=null;$('pdf-run').disabled=!valid}}
});

function clearReviewExport(){$('review-output').value='';$('review-output-label').hidden=true}
function reviewProgress(){
 if(!pdfReview)return;
 updateLibraryButtons();const s=pdfReview.snapshot();$('review-progress').textContent=s.reviewed_cells+' de '+s.total_cells+' células revisadas · '+s.pending_cells+' pendentes. '+(s.truncated?'Extração limitada. ':'')+'Sem homologação.';
}
function loadReviewCell(){
 const id=$('review-cell').value,e=pdfReview?.entries().find(x=>x.id===id),d=pdfReview?.get(id);
 $('review-original').textContent=e?'Linha '+e.line+', coluna '+e.column+' | '+e.label+' | '+e.raw+' | PT: '+(e.pt??'N/D')+' | EN: '+(e.en??'N/D'):'Nenhuma célula candidata nesta página.';
 $('review-mode').value=d?.mode||'';$('review-value').value=d?.mode==='manual'?d.value:'';
 for(const k of ['account','period','unit','currency','scale'])$('review-'+k).value=d?.context?.[k]||'';
 $('review-note').value=d?.note||'';
 $('review-save').disabled=!e;$('review-reset').disabled=!d;$('review-status').textContent='';
}
function renderReviewPage(page,selected){
 if(!pdfReview)return;
 const entries=pdfReview.entries().filter(e=>e.page===page);
 $('review-cell').replaceChildren(...entries.map(e=>{const o=document.createElement('option');o.value=e.id;o.textContent=(pdfReview.get(e.id)?'✓ ':'')+'L'+e.line+' C'+e.column+' | '+e.label+' | '+e.raw;return o}));
 if(selected&&entries.some(e=>e.id===selected))$('review-cell').value=selected;
 loadReviewCell();reviewProgress();
}
$('review-cell').addEventListener('change',loadReviewCell);
$('review-form').addEventListener('submit',e=>{
 e.preventDefault();if(!pdfReview)return;
 const id=$('review-cell').value,page=pdfResult.pages[Number($('pdf-page').value)].page;
 try{
  const input=Object.fromEntries(['mode','value','account','period','unit','currency','scale','note'].map(k=>[k,$('review-'+k).value]));
  pdfReview.set(id,input);clearReviewExport();renderReviewPage(page,id);$('review-status').textContent='Revisão registrada nesta sessão.';
 }catch(err){$('review-status').textContent=err.message}
});
$('review-reset').addEventListener('click',()=>{
 if(!pdfReview)return;const id=$('review-cell').value;pdfReview.reset(id);clearReviewExport();renderReviewPage(pdfResult.pages[Number($('pdf-page').value)].page,id);$('review-status').textContent='Revisão desfeita.';
});
$('review-export').addEventListener('click',()=>{
 if(!pdfReview)return;
 $('review-output').value=JSON.stringify(pdfReview.snapshot(),null,2);$('review-output-label').hidden=false;$('review-output').focus();$('review-output').select();
});

$('review-download').addEventListener('click',()=>{
 if(!pdfReview)return;
 const snapshot=pdfReview.snapshot(),blob=new Blob([JSON.stringify(snapshot,null,2)+'\n'],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='pregao-revisao-'+snapshot.document_sha256.slice(0,16)+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $('review-status').textContent='Arquivo de revisão solicitado ao navegador. Confira o local de gravação.';
});
$('review-import').addEventListener('click',async()=>{
 const documentAtStart=pdfResult,stateAtStart=pdfReview,file=$('review-import-file').files[0];
 if(!documentAtStart||!stateAtStart)return;
 if(!file||file.size>12*1024*1024){$('review-status').textContent='Selecione um JSON de revisão de até 12 MiB.';return}
 $('review-import').disabled=true;
 try{
  const restored=PregaoPdfReview.restore(documentAtStart,JSON.parse(await file.text()));
  if(pdfResult!==documentAtStart||pdfReview!==stateAtStart)return;
  if(!confirmDiscard())return;
  pdfReview=restored;clearReviewExport();renderReviewPage(pdfResult.pages[Number($('pdf-page').value)].page);
  $('review-status').textContent='Revisão recuperada; confira as decisões. Nenhum dado foi homologado.';
 }catch(err){if(pdfReview===stateAtStart)$('review-status').textContent='Recuperação recusada: '+err.message}
 finally{$('review-import').disabled=false}
});

const reviewLibrary=PregaoReviewLibrary.library();
let libraryRecords=[],libraryBusy=false;
function librarySelection(){return libraryRecords.find(r=>String(r.id)===$('library-list').value)}
function updateLibraryButtons(){
 const selected=librarySelection(),enabled=valid&&!libraryBusy;
 $('library-save').disabled=!enabled||!pdfReview||!pdfReview.snapshot().reviewed_cells;
 $('library-refresh').disabled=!enabled;
 $('library-delete').disabled=!enabled||!selected;
 $('library-restore').disabled=!enabled||!selected||!pdfResult||selected.document_sha256!==pdfResult.sha256;
}
async function refreshLibrary(selectedId){
 libraryRecords=await reviewLibrary.list();
 $('library-list').replaceChildren(...libraryRecords.map(r=>{
  const o=document.createElement('option');o.value=String(r.id);o.textContent='#'+r.id+' · '+r.title+' · '+r.saved_at+' · '+r.reviewed_cells+'/'+r.total_cells+' · '+r.document_sha256.slice(0,12);return o;
 }));
 if(selectedId)$('library-list').value=String(selectedId);
 $('library-status').textContent=libraryRecords.length+' versões locais. Abra o PDF correspondente para recuperar.';
}
async function libraryAction(fn){
 if(!valid||libraryBusy)return;
 libraryBusy=true;updateLibraryButtons();
 try{await fn()}catch(e){$('library-status').textContent='Falha: '+e.message}
 finally{libraryBusy=false;updateLibraryButtons()}
}
$('library-list').addEventListener('change',updateLibraryButtons);
$('library-refresh').addEventListener('click',()=>libraryAction(()=>refreshLibrary()));
$('library-save').addEventListener('click',()=>{
 if(!pdfReview||!window.confirm('Salvar uma cópia não criptografada das evidências e decisões neste perfil local?'))return;
 const snapshot=pdfReview.snapshot(),title=$('library-title').value;
 libraryAction(async()=>{const r=await reviewLibrary.save(snapshot,title);await refreshLibrary(r.id);$('library-status').textContent='Versão #'+r.id+' salva nesta biblioteca local.'});
});
$('library-restore').addEventListener('click',()=>{
 const selected=librarySelection(),doc=pdfResult,active=pdfReview;
 if(!selected||!doc||selected.document_sha256!==doc.sha256)return;
 libraryAction(async()=>{
  const saved=await reviewLibrary.get(selected.id),restored=PregaoPdfReview.restore(doc,saved.snapshot);
  if(pdfResult!==doc||pdfReview!==active)return;
  if(!confirmDiscard())return;
  pdfReview=restored;clearReviewExport();renderReviewPage(pdfResult.pages[Number($('pdf-page').value)].page);
  $('library-status').textContent='Versão #'+selected.id+' recuperada; revisão ainda não homologada.';
 });
});
$('library-delete').addEventListener('click',()=>{
 const selected=librarySelection();if(!selected||!window.confirm('Excluir somente a versão local #'+selected.id+'? Esta ação não apaga o PDF nem as cópias JSON.'))return;
 libraryAction(async()=>{await reviewLibrary.remove(selected.id);await refreshLibrary();$('library-status').textContent='Versão excluída da biblioteca local.'});
});
updateLibraryButtons();

function ocrSelected(){return pdfResult?.pages[Number($('pdf-page').value)]?.page}
function renderOcr(){
 const page=ocrSelected(),r=ocrPages.get(page);
 $('ocr-run').disabled=!valid||!pdfOriginalFile||!page||!!ocrController;
 $('ocr-cancel').disabled=!ocrController;
 $('ocr-results').hidden=!r;
 $('ocr-summary').textContent=r?'Página '+r.page+' · '+r.words.length+' palavras · '+r.raster_size_px.join(' × ')+' px · '+r.language+' · não revisado.':'';
 $('ocr-words').replaceChildren(...(r?.words||[]).map(w=>tableRow([w.text,w.confidence.toFixed(1),w.box_px.join(', ')])));
 const candidates=r?.row_candidates,alignment=candidates?.column_alignment,blocks=candidates?.table_blocks?.blocks||[];
 $('ocr-unit-status').textContent=candidates?blocks.map(b=>{const u=b.unit_candidates,s=u?.selected!=null?u.candidates[u.selected]:null;return 'Bloco '+b.id+': '+(s?s.currency+' × '+s.scale+' (conferir '+s.raw+')':u?.status==='conflito'?'declarações conflitantes':'moeda/escala indefinidas')}).join(' | '):'';
 const rowContext=new Map(),accounts=new Map((candidates?.account_candidates?.entries||[]).map(a=>[a.row_index,a]));
 const accountLabels={revenue:'Receita líquida',net_income:'Resultado líquido',assets:'Ativo total',liabilities:'Passivo exigível total',equity:'Patrimônio líquido',current_assets:'Ativo circulante',current_liabilities:'Passivo circulante',gross_debt:'Dívida bruta',cash:'Caixa e equivalentes',ebitda:'EBITDA',opening_equity:'PL inicial'};
 $('ocr-account-status').textContent=candidates?.account_candidates?candidates.account_candidates.matched+' rótulos candidatos por alias exato; '+(candidates.rows.length-candidates.account_candidates.matched)+' sem associação segura.':'';
 for(const b of blocks){
  const h=b.year_headers,selected=h.selected===null?null:h.candidates[h.selected],years=new Map((selected?.assignments||[]).map(a=>[a.column,a.year]));
  const u=b.unit_candidates,unit=u?.selected!=null?u.candidates[u.selected]:null;
  b.row_indices.forEach((ri,i)=>rowContext.set(ri,{block:b.id,columns:b.column_alignment.assignments[i],years,unit}));
 }
 $('ocr-year-status').textContent=candidates?blocks.map(b=>{const h=b.year_headers,s=h.selected===null?null:h.candidates[h.selected];return 'Bloco '+b.id+': '+(s?s.assignments.map(a=>'C'+a.column+' → '+a.year).join(' · '):'ano indefinido')}).join(' | '):'';
 $('ocr-column-status').textContent=candidates?blocks.length+' blocos candidatos · '+blocks.reduce((n,b)=>n+b.column_alignment.columns.length,0)+' colunas locais · '+blocks.reduce((n,b)=>n+b.column_alignment.unassigned,0)+' células sem associação.':'';
 $('ocr-table-status').textContent=candidates?candidates.rows.length+' linhas candidatas · '+candidates.skipped_geometry+' recusadas por geometria'+(candidates.truncated?' · limite atingido':'')+' · revisão obrigatória.':'';
 $('ocr-table-rows').replaceChildren(...(candidates?.rows||[]).flatMap((row,ri)=>row.cells.map((cell,ci)=>{
  const ctx=rowContext.get(ri),col=ctx?.columns[ci],a=accounts.get(ri),suggestion=a?.field?(accountLabels[a.field]||a.field)+(a.status==='alias_exato'?' — conferir':a.status==='confianca_baixa'?' — baixa confiança':' — repetida'):'Indefinida',suffix=cell.kind==='percent'?'%':'',tr=tableRow([ctx?.block??'Indefinido',row.label,suggestion,col??'Indefinida',ctx?.years.get(col)??'Indefinido',cell.kind==='percent'?'Percentual':ctx?.unit?ctx.unit.currency+' × '+ctx.unit.scale:'Indefinida',cell.raw,cell.pt===null?'N/D':cell.pt+suffix,cell.en===null?'N/D':cell.en+suffix,cell.confidence.toFixed(1)]);
  if(cell.ambiguous)tr.className='pdf-ambiguous';
  const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.textContent='Localizar';button.title='Destacar palavra OCR na prévia';button.addEventListener('click',()=>{$('ocr-focus').value=String(cell.word_index);renderOcrPreview(r,true);$('ocr-preview-scroll').scrollIntoView({block:'nearest'})});td.append(button);tr.append(td);return tr;
 })));
 const audit=candidates?.accounting_checks;
 $('ocr-audit-status').textContent=audit?audit.consistent+' consistentes · '+audit.divergent+' divergências · '+audit.not_evaluated+' não avaliadas. A consistência aritmética não confirma a exatidão do balanço.':'';
 $('ocr-audit-rows').replaceChildren(...(audit?.checks||[]).map(c=>{
  const status={consistente:'Consistente',divergencia:'Divergência',nao_avaliado:'Não avaliado'}[c.status],reason={ano_ou_unidade_indefinidos:'Ano ou unidade indefinidos',dados_ausentes_ambiguos_ou_baixa_confianca:'Dados ausentes, ambíguos ou baixa confiança',sinal_incompativel:'Sinal incompatível'}[c.reason]||'';
  const tr=tableRow([c.block,c.year??'Indefinido',c.label,status,c.difference??'—',reason,c.evidence.map(e=>(accountLabels[e.field]||e.field)+': '+e.raw).join(' | ')]);
  if(c.status==='divergencia')tr.className='pdf-ambiguous';
  const td=document.createElement('td');
  for(const e of c.evidence){const button=document.createElement('button');button.type='button';button.textContent=accountLabels[e.field]||e.field;button.title='Localizar valor original';button.addEventListener('click',()=>{$('ocr-focus').value=String(e.word_index);renderOcrPreview(r,true);$('ocr-preview-scroll').scrollIntoView({block:'nearest'})});td.append(button)}
  tr.append(td);return tr;
 }));
 renderExtractionComparison(r);
 renderOcrPreview(r);
 $('ocr-status').textContent=ocrController?'OCR local em andamento.':r?'Resultado disponível para conferência.':'Nenhum OCR desta página nesta sessão.';
}
$('ocr-run').addEventListener('click',async()=>{
 const doc=pdfResult,file=pdfOriginalFile,page=ocrSelected(),lang=$('ocr-language').value;
 if(!valid||!doc||!file||!page||ocrController)return;
 const controller=new AbortController();ocrController=controller;renderOcr();
 const timer=setTimeout(()=>controller.abort(),200000);
 try{
  const r=await fetch('/ui/pdf/ocr',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/pdf','x-pregao-page':String(page),'x-pregao-language':lang},body:file,signal:controller.signal});
  const result=await r.json();if(!r.ok)throw Error(result.error||'OCR indisponível');
  if(ocrController!==controller||pdfResult!==doc)return;
  if(result.document_sha256!==doc.sha256||result.page!==page||result.language!==lang)throw Error('Documento ou página divergente.');
  const {preview,...evidence}=result;
  ocrPreviews.delete(page);ocrPreviews.set(page,preview);
  while(ocrPreviews.size>4)ocrPreviews.delete(ocrPreviews.keys().next().value);
  ocrPages.set(page,evidence);ocrController=null;renderOcr();
 }catch(e){if(ocrController===controller){ocrController=null;renderOcr();$('ocr-status').textContent=e.name==='AbortError'?'Espera interrompida; o serviço pode continuar até terminar.':'Falha: '+e.message}}
 finally{clearTimeout(timer);if(ocrController===controller){ocrController=null;renderOcr()}}
});
$('ocr-cancel').addEventListener('click',()=>{if(ocrController){ocrController.abort();ocrController=null;renderOcr();$('ocr-status').textContent='Espera interrompida; o serviço pode continuar até terminar.'}});
function renderExtractionComparison(r){
 const status=$('ocr-compare-status'),body=$('ocr-compare-rows');body.replaceChildren();
 if(!r||!pdfResult){status.textContent='';return}
 let result;
 try{result=PregaoExtractionCompare.compare(pdfResult,r)}catch(e){status.textContent='Comparação indisponível: '+e.message;return}
 const names={concordancia_ordinal:'Concordância ordinal',divergencia_ordinal:'Divergência ordinal',inconclusivo:'Inconclusivo',rotulo_ambiguo:'Rótulo repetido/ambíguo',sem_par_ocr:'Sem par no OCR',sem_par_digital:'Sem par digital',quantidade_divergente:'Quantidade de células diferente',extracao_truncada:'Extração truncada',concordancia:'Concordância',divergencia:'Divergência',ausencia:'Ausência',ambiguo:'Ambiguidade',baixa_confianca:'Baixa confiança',tipo_divergente:'Tipo divergente'};
 status.textContent=Object.entries(result.counts).map(([k,n])=>(names[k]||k)+': '+n).join(' · ')||'Nenhuma linha candidata disponível.';
 const text=c=>c?c.raw:'—';
 const locate=(tr,c)=>{const td=document.createElement('td');if(c){const b=document.createElement('button');b.type='button';b.textContent='Localizar';b.title='Destacar valor no OCR';b.addEventListener('click',()=>{$('ocr-focus').value=String(c.word_index);renderOcrPreview(r,true);$('ocr-preview-scroll').scrollIntoView({block:'nearest'})});td.append(b)}tr.append(td);return tr};
 body.replaceChildren(...result.rows.flatMap(row=>{
  const label=row.digital?.label||row.ocr?.label||'—';
  if(!row.cells.length)return [locate(tableRow([label,row.digital?.line??'—','—',row.digital?.cells.map(text).join(' | ')||'—',row.ocr?.cells.map(text).join(' | ')||'—',names[row.status]||row.status]),row.ocr?.cells[0])];
  return row.cells.map(c=>{const tr=tableRow([label,row.digital?.line??'—',c.ordinal,text(c.digital),text(c.ocr),names[c.status]||c.status]);if(c.status==='divergencia'||c.status==='tipo_divergente')tr.className='pdf-ambiguous';return locate(tr,c.ocr)});
 }));
}
function renderOcrPreview(r,keepSelection=false){
 const canvas=$('ocr-preview'),focus=$('ocr-focus'),selected=keepSelection?focus.value:'',generation=++previewGeneration;
 canvas.hidden=true;canvas.width=1;canvas.height=1;
 if(!keepSelection){
  focus.replaceChildren(...[{text:'Todas as palavras',value:''},...(r?.words||[]).map((w,i)=>({text:w.text+' · '+w.confidence.toFixed(1)+' · #'+(i+1),value:String(i)}))].map(x=>{const o=document.createElement('option');o.textContent=x.text;o.value=x.value;return o}));
 }
 focus.disabled=!r?.words.length;
 const preview=r&&ocrPreviews.get(r.page);
 if(!preview){$('ocr-preview-status').textContent=r?'Prévia não está no cache desta sessão; execute o OCR novamente.':'';return}
 $('ocr-preview-status').textContent='Carregando prévia local...';
 const image=new Image();
 image.onload=()=>{
  if(generation!==previewGeneration)return;
  const [w,h]=r.raster_size_px;
  if(image.naturalWidth!==w||image.naturalHeight!==h){$('ocr-preview-status').textContent='Dimensões da prévia divergentes.';return}
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');if(!ctx){$('ocr-preview-status').textContent='Canvas indisponível.';return}
  ctx.drawImage(image,0,0);ctx.lineWidth=Math.max(2,w/650);
  const threshold=Number($('ocr-threshold').value);
  if($('ocr-boxes').checked){
   r.words.forEach((word,i)=>{
    if(selected!==''&&String(i)===selected)return;
    const [x,y,X,Y]=word.box_px;
    ctx.strokeStyle=word.confidence<threshold?'#e18a00':'#07853b';
    ctx.strokeRect(x,y,X-x,Y-y);
   });
  }
  if(selected!==''&&r.words[Number(selected)]){
   const [x,y,X,Y]=r.words[Number(selected)].box_px;
   ctx.strokeStyle='#1469e8';ctx.lineWidth=Math.max(4,w/400);ctx.strokeRect(x,y,X-x,Y-y);
  }
  canvas.classList.toggle('ocr-actual',$('ocr-zoom').value==='actual');
  canvas.hidden=false;$('ocr-preview-status').textContent='Página '+r.page+' — conferência visual, não homologada.';
 };
 image.onerror=()=>{if(generation===previewGeneration)$('ocr-preview-status').textContent='Não foi possível decodificar a prévia.'};
 image.src='data:image/jpeg;base64,'+preview.base64;
}
for(const id of ['ocr-boxes','ocr-threshold','ocr-zoom','ocr-focus'])$(id).addEventListener('change',()=>renderOcrPreview(ocrPages.get(ocrSelected()),true));
renderOcr();

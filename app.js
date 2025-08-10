
// RAPI da Escola - lógica principal (armazenamento local + CSV)
const $ = (sel)=>document.querySelector(sel);
const $$ = (sel)=>document.querySelectorAll(sel);

const S = {
  profs: [],            // [{id, nome}]
  horarios: {},         // {profId: {1..7: aulas}}
  calendario: {},       // {"YYYY-MM": {"YYYY-MM-DD": status}}
  faltas: []            // [{data:'YYYY-MM-DD', profId, aulas}]
};

function save(){ localStorage.setItem('rapi_data', JSON.stringify(S)); }
function load(){
  const raw = localStorage.getItem('rapi_data');
  if(raw){ try{ Object.assign(S, JSON.parse(raw)); }catch(e){} }
}
load();

// Tabs
const tabs = $$('.tabs button');
tabs.forEach(btn=>btn.addEventListener('click', ()=>{
  tabs.forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('main section').forEach(s=>s.classList.add('hidden'));
  $('#'+btn.dataset.tab).classList.remove('hidden');
}));

// Professores
const tblProfs = $('#tblProfs tbody');
const selProfHorario = $('#selProfHorario');
const faltaProf = $('#faltaProf');

function renderProfs(){
  tblProfs.innerHTML = '';
  selProfHorario.innerHTML = '';
  faltaProf.innerHTML = '';
  S.profs.forEach(p=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${p.nome}</td>
      <td><button class="ghost" data-del="${p.id}">Excluir</button></td>`;
    tblProfs.appendChild(tr);
    const opt1 = new Option(p.nome, p.id); selProfHorario.add(opt1);
    const opt2 = new Option(p.nome, p.id); faltaProf.add(opt2);
  });
}
function addProf(nome){
  if(!nome) return;
  const id = crypto.randomUUID();
  S.profs.push({id, nome});
  S.horarios[id] = {1:0,2:0,3:0,4:0,5:0,6:0,7:0};
  save(); renderProfs();
}
$('#addProf').onclick = ()=>{ addProf($('#profNome').value.trim()); $('#profNome').value=''; }
tblProfs.addEventListener('click',(e)=>{
  if(e.target.dataset.del){
    const id = e.target.dataset.del;
    S.profs = S.profs.filter(p=>p.id!==id);
    delete S.horarios[id];
    S.faltas = S.faltas.filter(f=>f.profId!==id);
    save(); renderProfs(); renderFaltas(); renderHorarioTable();
  }
});
$('#csvProfs').addEventListener('change', async (e)=>{
  const f = e.target.files[0]; if(!f) return;
  const text = await f.text();
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const cols = header.split(',').map(s=>s.trim().toLowerCase());
  const idx = cols.indexOf('nome');
  if(idx===-1){ alert('CSV deve ter a coluna "nome".'); return; }
  rows.forEach(line=>{
    const parts = line.split(',');
    addProf(parts[idx].trim());
  });
  e.target.value = '';
});

// Calendário
const mesRef = $('#mesRef');
const tblCal = $('#tblCal tbody');
function gerarDiasMes(ym){
  // ym: "YYYY-MM"
  const [y,m] = ym.split('-').map(Number);
  const first = new Date(y, m-1, 1);
  const rows = [];
  while(first.getMonth()===m-1){
    const d = first.toISOString().slice(0,10);
    const weekday = first.getDay(); // 0-dom..6-sáb
    const diaNome = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][weekday];
    const status = (weekday===0)?'nao_letivo':'letivo'; // domingo não letivo por padrão
    rows.push({d, weekday, diaNome, status});
    first.setDate(first.getDate()+1);
  }
  if(!S.calendario[ym]) S.calendario[ym] = {};
  rows.forEach(r=>{ if(!S.calendario[ym][r.d]) S.calendario[ym][r.d]=r.status; });
  save();
}

function renderCalendario(ym){
  tblCal.innerHTML = '';
  if(!ym) return;
  const days = Object.keys(S.calendario[ym]||{}).sort();
  days.forEach(d=>{
    const date = new Date(d);
    const dia = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][date.getDay()];
    const tr = document.createElement('tr');
    const sel = `<select data-date="${d}">
      <option value="letivo">letivo</option>
      <option value="sabado_letivo">sabado_letivo</option>
      <option value="feriado">feriado</option>
      <option value="nao_letivo">nao_letivo</option>
    </select>`;
    tr.innerHTML = `<td>${d}</td><td>${dia}</td><td>${sel}</td>`;
    tblCal.appendChild(tr);
    tr.querySelector('select').value = S.calendario[ym][d];
    tr.querySelector('select').addEventListener('change', (e)=>{
      S.calendario[ym][d] = e.target.value;
      save();
    });
  });
}
$('#gerarMes').onclick = ()=>{
  if(!mesRef.value){ alert('Selecione o mês.'); return; }
  gerarDiasMes(mesRef.value);
  renderCalendario(mesRef.value);
};
$('#csvCal').addEventListener('change', async (e)=>{
  const f=e.target.files[0]; if(!f) return;
  const text = await f.text();
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const cols = header.split(',').map(s=>s.trim().toLowerCase());
  const idData = cols.indexOf('data');
  const idStatus = cols.indexOf('status');
  if(idData===-1||idStatus===-1){ alert('CSV precisa de colunas: data,status'); return; }
  rows.forEach(line=>{
    const parts = line.split(',');
    const d = parts[idData].trim();
    const ym = d.slice(0,7);
    if(!S.calendario[ym]) S.calendario[ym]={};
    S.calendario[ym][d] = parts[idStatus].trim();
  });
  save();
  if(mesRef.value) renderCalendario(mesRef.value);
  e.target.value='';
});

// Horários
const tblHorario = $('#tblHorario tbody');
function renderHorarioTable(){
  tblHorario.innerHTML='';
  const profId = selProfHorario.value;
  if(!profId) return;
  const days = ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
  const mapIdx = {1:'Segunda',2:'Terça',3:'Quarta',4:'Quinta',5:'Sexta',6:'Sábado',7:'Domingo'};
  const h = S.horarios[profId] || {1:0,2:0,3:0,4:0,5:0,6:0,7:0};
  for(let i=1;i<=7;i++){
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${mapIdx[i]}</td>
      <td><input data-dia="${i}" type="text" value="${h[i]||0}" /></td>`;
    tblHorario.appendChild(tr);
  }
}
selProfHorario.addEventListener('change', renderHorarioTable);
$('#salvarHorario').onclick = ()=>{
  const profId = selProfHorario.value; if(!profId) return;
  const h = {1:0,2:0,3:0,4:0,5:0,6:0,7:0};
  tblHorario.querySelectorAll('input').forEach(inp=>{
    const d = parseInt(inp.dataset.dia,10);
    const v = parseFloat(inp.value.replace(',','.'))||0;
    h[d] = v;
  });
  S.horarios[profId] = h; save();
  alert('Horário salvo!');
};

// Faltas
const tblFaltas = $('#tblFaltas tbody');
function renderFaltas(){
  tblFaltas.innerHTML='';
  S.faltas.sort((a,b)=>a.data.localeCompare(b.data));
  S.faltas.forEach((f,idx)=>{
    const prof = S.profs.find(p=>p.id===f.profId);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${f.data}</td><td>${prof?prof.nome:'(excluído)'}</td><td>${f.aulas}</td>
      <td><button class="ghost" data-rm="${idx}">Excluir</button></td>`;
    tblFaltas.appendChild(tr);
  });
}
$('#addFalta').onclick = ()=>{
  const data = $('#faltaData').value;
  const profId = $('#faltaProf').value;
  const aulas = parseFloat(($('#faltaAulas').value||'0').replace(',','.'));
  if(!data || !profId || !aulas){ alert('Preencha data, professor e aulas.'); return; }
  S.faltas.push({data, profId, aulas});
  save(); renderFaltas();
  $('#faltaAulas').value='';
};
tblFaltas.addEventListener('click',(e)=>{
  if(e.target.dataset.rm){
    S.faltas.splice(parseInt(e.target.dataset.rm,10),1);
    save(); renderFaltas();
  }
});

// Relatórios
const tblRel = $('#tblRel tbody');
function computeMonth(ym){
  // Retorna {profId: {previstas, faltas, dadas}}
  const out = {};
  const cal = S.calendario[ym] || {};
  const dias = Object.keys(cal);
  S.profs.forEach(p=>{
    const h = S.horarios[p.id] || {};
    let previstas = 0;
    dias.forEach(d=>{
      const wd = new Date(d).getDay(); // 0..6
      const status = cal[d];
      const aulasDia = h[wd===0?7:wd] || 0; // map dom(0)->7
      if(status==='letivo' || status==='sabado_letivo'){
        previstas += aulasDia;
      }
    });
    const faltas = S.faltas
      .filter(f=>f.profId===p.id && f.data.startsWith(ym))
      .reduce((acc,f)=>acc+(parseFloat(f.aulas)||0),0);
    const dadas = Math.max(0, previstas - faltas);
    out[p.id] = {previstas, faltas, dadas};
  });
  return out;
}
$('#gerarRel').onclick = ()=>{
  const ym = $('#relMes').value;
  if(!ym){ alert('Escolha o mês.'); return; }
  const res = computeMonth(ym);
  tblRel.innerHTML='';
  Object.keys(res).forEach(pid=>{
    const p = S.profs.find(x=>x.id===pid);
    const r = res[pid];
    const perc = (r.previstas>0)? ((r.dadas/r.previstas)*100).toFixed(1)+'%':'—';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${p?p.nome:'(excluído)'}</td><td>${r.previstas}</td><td>${r.dadas}</td><td>${r.faltas}</td><td>${perc}</td>`;
    tblRel.appendChild(tr);
  });
};

$('#baixarCSV').onclick = ()=>{
  const ym = $('#relMes').value;
  if(!ym){ alert('Escolha o mês.'); return; }
  const res = computeMonth(ym);
  let csv = 'professor,aulas_previstas,aulas_dadas,faltas,percentual\n';
  Object.keys(res).forEach(pid=>{
    const p = S.profs.find(x=>x.id===pid);
    const r = res[pid];
    const perc = (r.previstas>0)? ((r.dadas/r.previstas)*100).toFixed(1):'';
    csv += `"${p?p.nome:''}",${r.previstas},${r.dadas},${r.faltas},${perc}\n`;
  });
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `rapi_${ym}.csv`; a.click();
  URL.revokeObjectURL(url);
};

// Backup/Restore
$('#btnBackup').onclick = ()=>{
  const blob = new Blob([JSON.stringify(S,null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='rapi_backup.json'; a.click();
  URL.revokeObjectURL(url);
};
$('#btnRestore').onclick = ()=> $('#restoreFile').click();
$('#restoreFile').addEventListener('change', async (e)=>{
  const f = e.target.files[0]; if(!f) return;
  try{
    const text = await f.text();
    const obj = JSON.parse(text);
    ['profs','horarios','calendario','faltas'].forEach(k=>{ if(obj[k]!==undefined) S[k]=obj[k]; });
    save(); renderProfs(); renderFaltas(); renderHorarioTable();
    if($('#mesRef').value) renderCalendario($('#mesRef').value);
    alert('Restauração concluída!');
  }catch(err){ alert('Arquivo inválido.'); }
  e.target.value='';
});

// Init
renderProfs(); renderFaltas(); renderHorarioTable();

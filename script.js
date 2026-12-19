'use strict';
const initialValues=[104.4555556,169.8111111,465.4222222,870.2111111,1366.044444,2069.088889,1911.366667,1772.155556,1396.455556,1381.533333,573.8444444,302.3666667,114.5,201.7,274,950.1,1118.3,2114.3,1840.2,1764.7,1803.8,1399.3,756,189.3,117.8,152.6,610.3,1063.7,1638.1,1720.6,1666.2,1519.6,1460.5,1211.1,753.9,241.6,108.6,402.8,787.5,1353.6,1635.2,1849.7,1791.3,1504.3,1560.4,1133.6,717.8,376.2,74.3];
const months=['Sausis','Vasaris','Kovas','Balandis','Gegužė','Birželis','Liepa','Rugpjūtis','Rugsėjis','Spalis','Lapkritis','Gruodis'],short=['Sau','Vas','Kov','Bal','Geg','Bir','Lie','Rgp','Rgs','Spa','Lap','Grd'];
let values=initialValues.slice(),data=[],years=[];
function rebuildData(startYear=2022,startMonth=11){
 data=values.map((value,i)=>{const date=new Date(Date.UTC(startYear,startMonth+i,1));return{value,date,year:date.getUTCFullYear(),month:date.getUTCMonth()};});
 years=[...new Set(data.map(d=>d.year))];
}
rebuildData();
const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat('lt-LT',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n),kwh=n=>fmt(n)+' kWh',label=d=>months[d.month]+' '+d.year;
let annualChart,monthlyChart,sort='date',direction=1,chartMode='all',yoyUnit='kwh';
function selectedRows(){const y=$('periodYear').value;return data.filter(d=>y==='all'||String(d.year)===y);}
function selectedTotals(rows){const selectedYears=[...new Set(rows.map(d=>d.year))];return selectedYears.map(year=>({year,total:rows.filter(d=>d.year===year).reduce((sum,d)=>sum+d.value,0)}));}
function kpis(rows){if(!rows.length)return;const sum=rows.reduce((s,d)=>s+d.value,0),max=rows.reduce((a,b)=>a.value>b.value?a:b),min=rows.reduce((a,b)=>a.value<b.value?a:b),last=rows[rows.length-1],periodTotals=selectedTotals(rows),completeTotals=periodTotals.filter(t=>rows.filter(d=>d.year===t.year).length===12),avg=completeTotals.length?completeTotals.reduce((s,t)=>s+t.total,0)/completeTotals.length:null;$('total').textContent=kwh(sum);$('avg').textContent=avg===null?'–':kwh(avg);$('max').textContent=kwh(max.value);$('maxdate').textContent=label(max);$('min').textContent=kwh(min.value);$('mindate').textContent=label(min);}
function changes(rows=data){
 const periodTotals=selectedTotals(rows);
 $('changes').innerHTML=periodTotals.map((t,i)=>{
  const currentRows=rows.filter(d=>d.year===t.year);
  if(currentRows.length!==12)return '<div class="change"><span>'+t.year+' m.</span><b class="neutral">Dalinis laikotarpis</b></div>';
  const previous=periodTotals[i-1],previousRows=previous?rows.filter(d=>d.year===previous.year):[];
  if(!previous||previousRows.length!==12)return '<div class="change"><span>'+t.year+' m.</span><b class="neutral">Nėra pilnų metų palyginimui</b></div>';
  const c=(t.total-previous.total)/previous.total*100;
  return '<div class="change"><span>'+t.year+' m.</span><b class="'+(c>=0?'up':'down')+'">'+(c>0?'+':'')+fmt(c)+' %</b></div>';
 }).join('');
}
function options(unit='kWh'){return{responsive:true,maintainAspectRatio:false,interaction:{intersect:false,mode:'index'},plugins:{legend:{display:false},tooltip:{backgroundColor:'#142644',padding:11,callbacks:{label:c=>{const value=Number.isFinite(c.parsed?.y)?c.parsed.y:Number(c.raw);return ' '+(c.dataset?.label||'Kiekis')+': '+fmt(value)+(unit==='%'?' %':' kWh');}}}},scales:{x:{grid:{display:false},ticks:{color:getComputedStyle(document.body).getPropertyValue('--muted'),font:{size:10}}},y:{beginAtZero:true,grid:{color:getComputedStyle(document.body).getPropertyValue('--line')},ticks:{color:getComputedStyle(document.body).getPropertyValue('--muted'),callback:v=>new Intl.NumberFormat('lt-LT',{notation:'compact',maximumFractionDigits:1}).format(v)}}}};}
function annual(rows=data){if(typeof Chart==='undefined'){console.error('Chart.js biblioteka nepasiekiama');return;}const periodTotals=selectedTotals(rows);if(annualChart)annualChart.destroy();annualChart=new Chart($('annual'),{type:'bar',data:{labels:periodTotals.map(t=>t.year+' m.'),datasets:[{label:'Metinis kiekis',data:periodTotals.map(t=>t.total),backgroundColor:'#527cf2',hoverBackgroundColor:'#315fdf',borderRadius:7,maxBarThickness:55}]},options:options('kWh')});}
function monthly(){
 if(typeof Chart==='undefined'){console.error('Chart.js biblioteka nepasiekiama');return;}
 const palette=['#527cf2','#18a879','#e49a42','#a477e8','#e36b83'];
 const chartOptions=options(chartMode==='yoy'&&yoyUnit==='pct'?'%':'kWh');
 // YoY slenkančios sumos yra panašaus dydžio, todėl ašį priartiname prie duomenų intervalo,
 // kad mėnesiniai svyravimai būtų aiškiai matomi (vietoje priverstinio nulio).

 let labels,datasets,description;
 if(chartMode==='all'){
  const rows=selectedRows();
  labels=rows.map(d=>label(d));
  const first=rows[0],last=rows[rows.length-1];
  datasets=rows.length?[{label:first.year===last.year?first.year+' m. dinamika':first.year+'–'+last.year+' m. dinamika',data:rows.map(d=>d.value),borderColor:palette[0],backgroundColor:palette[0],tension:.3,borderWidth:2.5,pointRadius:2,pointHoverRadius:5,spanGaps:false}]:[];
  description=first&&last?'Mėnesinė dinamika: '+label(first)+' – '+label(last)+'.':'Pasirinktam laikotarpiui duomenų nėra.';
 }else if(chartMode==='selected'){
  const checkedYears=[...$('chartYears').querySelectorAll('input:checked')].map(input=>Number(input.value));
  labels=short;
  datasets=checkedYears.map(year=>{
   const i=years.indexOf(year);
   return{label:year+' m.',data:Array.from({length:12},(_,month)=>{const row=data.find(d=>d.year===year&&d.month===month);return row?row.value:null;}),borderColor:palette[i%palette.length],backgroundColor:palette[i%palette.length],tension:.3,borderWidth:2.5,pointRadius:3,pointHoverRadius:6,spanGaps:false};
  });
  description=datasets.length?'Metų palyginimas: '+checkedYears.join(', ')+'.':'Pasirink bent vienus metus palyginimui.';
 }else{
  // Kiekvienam mėnesiui skaičiuojama paskutinių 12 mėnesių slenkanti suma.
  // Procentinis YoY lygina ją su 12 mėnesių slenkančia suma prieš metus.
  const currentRows=selectedRows();
  const rolling=data.map((d,i)=>({end:d, total:i>=11?data.slice(i-11,i+1).reduce((sum,row)=>sum+row.value,0):null}));
  const points=rolling.filter((item,i)=>item.total!==null&&(yoyUnit!=='pct'||i>=23)&&
    (currentRows.some(row=>row.year===item.end.year&&row.month===item.end.month)));
  labels=points.map(item=>short[item.end.month]+' '+item.end.year);
  datasets=[{label:yoyUnit==='pct'?'12 mėn. sumos pokytis (%)':'Slenkanti 12 mėn. suma (kWh)',data:points.map(item=>{
    if(yoyUnit==='kwh')return item.total;
    const previous=rolling[data.indexOf(item.end)-12];
    return previous&&previous.total!==null?(item.total/previous.total-1)*100:null;
  }),borderColor:palette[1],backgroundColor:palette[1],tension:.3,borderWidth:2.5,pointRadius:2,pointHoverRadius:5,spanGaps:false}];
  description=yoyUnit==='kwh'
    ?'Kiekvieno mėnesio taškas – to mėnesio ir ankstesnių 11 mėnesių suma. Rodomi tik pilni 12 mėnesių laikotarpiai.'
    :'12 mėn. sumos pokytis (%) lyginant su tokia pačia 12 mėn. suma prieš metus. Reikalingi 24 mėn. duomenys.';
 }
 if(monthlyChart)monthlyChart.destroy();
 if(datasets.length){
  let finalOptions=chartOptions;
  if(chartMode==='yoy'){
   const vals=datasets.flatMap(ds=>ds.data).filter(v=>Number.isFinite(v));
   if(vals.length){
    const lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo;
    const pad=span===0?Math.max(Math.abs(lo)*.05,1):span*.12;
    finalOptions={...chartOptions,scales:{...chartOptions.scales,y:{...chartOptions.scales.y,beginAtZero:false,min:lo-pad,max:hi+pad}}};
   }
  }
  monthlyChart=new Chart($('monthly'),{type:'line',data:{labels,datasets},options:{...finalOptions,plugins:{...finalOptions.plugins,legend:{display:chartMode==='selected',position:'bottom',labels:{color:getComputedStyle(document.body).getPropertyValue('--muted'),usePointStyle:true,boxWidth:7,font:{size:10}}}}}});
 }else{$('monthly').getContext('2d').clearRect(0,0,$('monthly').width,$('monthly').height);}
 $('range').textContent=description;
 $('chartYearsLabel').hidden=chartMode!=='selected';
 $('yoyUnits').hidden=chartMode!=='yoy';
 document.querySelectorAll('[data-yoy-unit]').forEach(button=>{const active=button.dataset.yoyUnit===yoyUnit;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
 document.querySelectorAll('.chart-mode[data-mode]').forEach(button=>{const active=button.dataset.mode===chartMode;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
}
function tableRows(){const y=$('periodYear').value,q=$('search').value.trim().toLocaleLowerCase('lt');return data.filter(d=>(y==='all'||String(d.year)===y)&&(!q||(months[d.month]+' '+d.year+' '+d.year+'-'+String(d.month+1).padStart(2,'0')).toLocaleLowerCase('lt').includes(q))).sort((a,b)=>{let n=sort==='value'?a.value-b.value:sort==='year'?a.year-b.year||a.month-b.month:sort==='month'?a.month-b.month||a.year-b.year:a.date-b.date;return n*direction;});}
function table(){const rows=tableRows();$('rows').innerHTML=rows.map(d=>'<tr><td><strong>'+months[d.month]+'</strong></td><td><span class="year">'+d.year+'</span></td><td class="value">'+fmt(d.value)+'</td></tr>').join('');$('count').textContent=rows.length+' įrašai';}
function refreshPeriodControls(){
 const filter=$('periodYear'),old=filter.value;
 filter.innerHTML='<option value="all">Visi metai ('+years[0]+'–'+years[years.length-1]+')</option>'+years.map(y=>'<option value="'+y+'">'+y+' m.</option>').join('');
 filter.value=years.includes(Number(old))?old:'all';
 const checked=[...$('chartYears').querySelectorAll('input:checked')].map(input=>Number(input.value));
 $('chartYears').innerHTML=years.map(y=>'<label class="year-chip"><input type="checkbox" value="'+y+'" '+(checked.length===0||checked.includes(y)?'checked':'')+'><span>'+y+' m.</span></label>').join('');
}
function refresh(){const rows=selectedRows();kpis(rows);changes(rows);table();try{annual(rows);}catch(error){console.error('Metinė diagrama nepasileido:',error);}try{monthly();}catch(error){console.error('Mėnesinė diagrama nepasileido:',error);}}
function exportCsv(){const lines=[['Mėnuo','Metai','Kiekis (kWh)'],...tableRows().map(d=>[months[d.month],d.year,d.value.toFixed(2)])];const csv=String.fromCharCode(0xFEFF)+lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join(String.fromCharCode(13,10)),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='duomenu-analize.csv';a.click();URL.revokeObjectURL(url);}
function theme(){document.body.classList.toggle('dark');const dark=document.body.classList.contains('dark');$('theme').textContent=dark?'☀':'☾';try{localStorage.setItem('fx-theme',dark?'dark':'light');}catch(error){console.warn('Temos nuostata neišsaugota:',error);}try{annual(selectedRows());}catch(error){console.error('Metinė diagrama nepasileido:',error);}try{monthly();}catch(error){console.error('Mėnesinė diagrama nepasileido:',error);}}
function parsePastedValues(raw){
 const lines=raw.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 const parsed=[];
 for(const line of lines){
  const cell=line.split('\t')[0].trim();
  if(!cell)continue;
  const normalized=cell.replace(/\s/g,'').replace(',','.');
  const value=Number(normalized);
  if(!Number.isFinite(value)||value<0)throw new Error('Neteisinga reikšmė: '+cell);
  parsed.push(value);
 }
 if(!parsed.length)throw new Error('Įklijuok bent vieną skaitinę reikšmę.');
 return parsed;
}
function applyPastedData(){
 try{
  const nextValues=parsePastedValues($('dataInput').value);
  const startYear=Number($('startYear').value),startMonth=Number($('startMonth').value);
  const currentYear=new Date().getFullYear();
  if(!Number.isInteger(startYear)||startYear<2010||startYear>currentYear)throw new Error('Pasirink metus nuo 2010 iki '+currentYear+'.');
  values=nextValues;rebuildData(startYear,startMonth);refreshPeriodControls();refresh();
  $('dataSourceLabel').textContent='DUOMENŲ ŠALTINIS · JŪSŲ DUOMENYS';$('dataSourceTitle').textContent='Jūsų elektrinės duomenys';$('dataSourceDescription').textContent='Šiuo metu rodoma jūsų įkeltų elektrinės duomenų analizė.';
  $('dataSourceIndicator').textContent='● Jūsų duomenys';$('dataSourceIndicator').classList.add('user-data');$('dataStatus').textContent='Įkelti jūsų duomenys: '+values.length+' mėn. ('+label(data[0])+' – '+label(data.at(-1))+').';$('uploadStatus').textContent='';$('dataDialog').close();
 }catch(error){$('uploadStatus').textContent=error.message;}
}
document.addEventListener('DOMContentLoaded',()=>{if(localStorage.getItem('fx-theme')==='dark'){document.body.classList.add('dark');$('theme').textContent='☀';}const startYearSelect=$('startYear');for(let year=2010;year<=new Date().getFullYear();year++){const option=document.createElement('option');option.value=year;option.textContent=year+' m.';if(year===2022)option.selected=true;startYearSelect.append(option);}refreshPeriodControls();$('chartYears').addEventListener('change',monthly);$('openDataDialog').addEventListener('click',()=>$('dataDialog').showModal());$('cancelData').addEventListener('click',()=>$('dataDialog').close());$('applyData').addEventListener('click',applyPastedData);$('periodYear').addEventListener('change',refresh);$('search').addEventListener('input',table);$('csv').addEventListener('click',exportCsv);$('theme').addEventListener('click',theme);document.querySelectorAll('[data-sort]').forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.sort;if(sort===key)direction*=-1;else{sort=key;direction=key==='value'?-1:1;}table();}));document.querySelectorAll('.chart-mode[data-mode]').forEach(button=>button.addEventListener('click',()=>{chartMode=button.dataset.mode;monthly();}));document.querySelectorAll('[data-yoy-unit]').forEach(button=>button.addEventListener('click',()=>{yoyUnit=button.dataset.yoyUnit;monthly();}));refresh();});

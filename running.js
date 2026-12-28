(function(global){
'use strict';
const cap=240, finite=Number.isFinite, clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const km=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
function cleanRoute(raw,limit=cap){
 if(!Array.isArray(raw))return [];
 let pts=raw.slice(0,1000).filter(p=>Array.isArray(p)&&finite(p[0])&&finite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180).map(p=>[Math.round(p[0]*1e5)/1e5,Math.round(p[1]*1e5)/1e5,p[2]===1?1:0]);
 if(pts.length<=limit)return pts;
 const out=[];let last=0;
 for(let i=0;i<limit;i++){
  const at=Math.floor(i*(pts.length-1)/(limit-1)),p=pts[at].slice();
  if(pts.slice(last+1,at+1).some(v=>v[2]))p[2]=1;
  out.push(p);last=at;
 }
 return out;
}
function cleanGoals(raw){return {week:finite(raw?.week)?clamp(raw.week,1,200):15,month:finite(raw?.month)?clamp(raw.month,1,800):60}}
function stats(records,now=new Date()){
 const rows=(records||[]).filter(r=>r?.type==='run'&&finite(r.km)&&r.km>=0&&finite(r.seconds)&&r.seconds>0&&typeof r.date==='string'&&r.date<=dateKey(now));
 const start=new Date(now);start.setDate(now.getDate()-((now.getDay()+6)%7));
 const month=dateKey(now).slice(0,7),week=dateKey(start);
 const days=Array.from({length:7},(_,i)=>{let d=new Date(now);d.setDate(d.getDate()-6+i);return {date:dateKey(d),label:d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),km:0}});
 let w=0,m=0,longest=0,best=Infinity;
 for(const r of rows){
  if(r.date>=week)w+=r.km;if(r.date.startsWith(month))m+=r.km;
  const day=days.find(d=>d.date===r.date);if(day)day.km+=r.km;
  if(r.name!=='Caminhada'){longest=Math.max(longest,r.km);if(r.km>=1)best=Math.min(best,r.seconds/r.km)}
 }
 return {week:w,month:m,longest,best:finite(best)?best:null,days,count:rows.length};
}
function project(points,w,h){
 if(!points.length)return [];
 const lat0=points[0][0],lon0=points[0][1],cos=Math.max(.01,Math.cos(lat0*Math.PI/180));
 const data=points.map(p=>[( (p[1]-lon0+540)%360-180)*111320*cos,(lat0-p[0])*111320,p[2]]);
 const minX=Math.min(...data.map(p=>p[0])),maxX=Math.max(...data.map(p=>p[0])),minY=Math.min(...data.map(p=>p[1])),maxY=Math.max(...data.map(p=>p[1]));
 const scale=Math.min((w-64)/Math.max(25,maxX-minX),(h-70)/Math.max(25,maxY-minY));
 return data.map(p=>[(p[0]-(minX+maxX)/2)*scale+w/2,(p[1]-(minY+maxY)/2)*scale+h/2,p[2]]);
}
function drawRoute(canvas,raw){
 if(!canvas)return;
 const g=canvas.getContext?.('2d');if(!g)return;
 const w=canvas.width||640,h=canvas.height||400;
 const pts=cleanRoute(raw,900),p=project(pts,w,h);
 g.fillStyle='#e6ede5';g.fillRect(0,0,w,h);
 g.strokeStyle='#d1ddd4';g.lineWidth=1;
 for(let x=0;x<w;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
 for(let y=0;y<h;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
 g.fillStyle='#3b5b50';g.font='600 18px system-ui';g.textAlign='center';g.fillText('N',w-25,28);g.beginPath();g.moveTo(w-25,35);g.lineTo(w-32,49);g.lineTo(w-18,49);g.closePath();g.fill();
 if(!p.length){g.font='600 24px system-ui';g.fillText('Aguardando GPS',w/2,h/2-6);g.font='18px system-ui';g.fillText('O percurso aparece durante a atividade',w/2,h/2+25);return}
 if(p.length>1){
  for(const [color,width] of [['#fff',12],['#087c68',7]]){
   g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';
   p.forEach((q,i)=>{if(!i||q[2])g.moveTo(q[0],q[1]);else g.lineTo(q[0],q[1])});g.stroke();
  }
 }
 [[p[0],'#17644f'],[p[p.length-1],'#e66d3e']].forEach(([q,color])=>{g.beginPath();g.arc(q[0],q[1],9,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke()});
}
function renderRecord(root,record){
 if(!root)return;
 const route=cleanRoute(record.route);
 const cadence=finite(record.steps)&&record.seconds>0?Math.round(record.steps*60/record.seconds):null;
 root.innerHTML='<section class="run-summary"><div class="run-summary-grid"><div><small>Velocidade média</small><b>'+ (record.seconds>0?(record.km*3600/record.seconds).toLocaleString('pt-BR',{maximumFractionDigits:1})+' km/h':'—')+'</b></div><div><small>Cadência média</small><b>'+(cadence===null?'—':cadence+' p/min')+'</b></div></div>'+(route.length?'<canvas width="640" height="400" role="img" aria-label="Traçado da atividade"></canvas><small>Traçado GPS · sem mapa de ruas · início verde, fim laranja.</small>':'')+'</section>';
 if(route.length)drawRoute(root.querySelector('canvas'),route);
}
function dashboard(root,records,goals){
 if(!root)return;
 const a=stats(records),g=cleanGoals(goals),max=Math.max(1,...a.days.map(d=>d.km));
 const goal=(name,total,target)=>'<div class="run-goal"><div><b>'+name+'</b><span>'+km(total)+' / '+km(target)+' km</span></div><div class="run-progress"><i style="width:'+clamp(total/target*100,0,100)+'%"></i></div></div>';
 root.innerHTML=goal('Meta semanal',a.week,g.week)+goal('Meta mensal',a.month,g.month)+'<div class="run-chart" aria-label="Distância diária dos últimos sete dias">'+a.days.map(d=>'<div><span>'+km(d.km)+'</span><i style="height:'+Math.max(3,d.km/max*76)+'px"></i><small>'+d.label+'</small></div>').join('')+'</div><div class="run-summary-grid"><div><small>Maior corrida</small><b>'+km(a.longest)+' km</b></div><div><small>Melhor ritmo médio</small><b>'+(a.best==null?'—':fmt(a.best)+'/km')+'</b></div></div>';
}
const api={cleanRoute,cleanGoals,stats,project,drawRoute,renderRecord,dashboard,fmt};
global.RitmoRun=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

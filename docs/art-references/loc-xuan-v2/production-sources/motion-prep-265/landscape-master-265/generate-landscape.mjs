// Independent procedural landscape master, layered SVG, no cropped legacy artwork.
// SVG is editable source art; painterly style matching remains a visual gate.
export const W=1920,H=1080;
const fmt=n=>Number(n.toFixed(2));
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const path=(d,fill,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>';
const svg=(content,defs='')=>'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><defs>'+defs+'</defs>'+content+'</svg>';
const grad=(id,stops)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1">'+stops.map(([o,c])=>'<stop offset="'+o+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
const defs=grad('sky',[[0,'#778e91'],[.42,'#d5c7a0'],[.77,'#f7dfae'],[1,'#c0b69a']])+grad('far',[[0,'#758d88'],[1,'#b8b99c']])+grad('mid',[[0,'#536d64'],[1,'#8e9a75']])+grad('near',[[0,'#637b57'],[1,'#263d32']])+grad('water',[[0,'#d2c39d'],[.35,'#839b8b'],[1,'#3f6968']])+grad('bank',[[0,'#9d9b69'],[1,'#364c37']]);
const landLeft='M0 520 C220 505 415 547 620 578 S795 633 820 678 C848 736 708 798 575 853 S350 970 300 1080 L0 1080Z';
const landRight='M1920 495 C1640 503 1465 548 1260 579 S1055 619 1050 659 C1038 710 1190 760 1380 822 S1610 973 1705 1080 L1920 1080Z';
const water='M0 505 L1920 505 L1920 1080 L0 1080Z';
function ridge(seed,base,amp,step,fill){const r=rng(seed),p=[];for(let x=-step;x<=W+step;x+=step){const y=base-amp*(.22+.78*r())*(.7+.3*Math.sin(x*.004+seed));p.push([x,fmt(y)]);}
 let d='M'+p[0].join(' ');for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],m=(a[0]+b[0])/2;d+=' C'+m+' '+a[1]+' '+m+' '+b[1]+' '+b.join(' ');}return path(d+' L1920 1080 L0 1080Z',fill);}
function hill(seed,x,y,w,h,color){const r=rng(seed),p=[];for(let i=0;i<=9;i++){const u=i/9,peak=Math.pow(Math.sin(Math.PI*u),.65)*(.82+.18*r());p.push([fmt(x+w*u),fmt(y-h*peak)]);}
 let d='M'+p[0].join(' ');for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],m=fmt((a[0]+b[0])/2);d+=' Q'+m+' '+b[1]+' '+b.join(' ');}return path(d+' L'+(x+w)+' 730 L'+x+' 730Z',color);}
const sky='<rect width="1920" height="1080" fill="url(#sky)"/>';
const far=ridge(31,570,245,145,'#9ba9a1')+ridge(88,595,170,110,'url(#far)');
let mid='';const hills=[[-180,640,480,310],[100,610,300,285],[325,620,320,365],[580,600,260,225],[1190,620,270,300],[1350,635,310,370],[1580,650,380,310],[1830,650,250,230]];
hills.forEach(([x,y,w,h],i)=>{mid+=hill(i+8,x,y,w,h,i%2?'#6f8473':'url(#mid)');});
const river=path(water,'url(#water)');
const rippleRng=rng(180),ripples=[];for(let i=0;i<340;i++){const y=520+560*rippleRng()**.72,x=120+1680*rippleRng(),w=8+(y-500)*.16*rippleRng();ripples.push('<path d="M'+fmt(x)+' '+fmt(y)+' q'+fmt(w*.5)+' -1 '+fmt(w)+' 0" fill="none" stroke="'+(i%3?'#d2d5ac':'#375d5c')+'" stroke-opacity="'+fmt(.04+.16*rippleRng())+'" stroke-width="'+fmt(.5+(y-500)*.002)+'"/>');}
const banks=path(landLeft,'url(#bank)')+path(landRight,'url(#bank)');
const clip='<clipPath id="banks">'+path(landLeft,'white')+path(landRight,'white')+'</clipPath>';
let detail='';const r=rng(23);for(let i=0;i<1600;i++){const x=r()*W,y=515+r()*565,depth=(y-510)/570,w=2+depth*12*r(),h=1+depth*5*r();detail+='<ellipse cx="'+fmt(x)+'" cy="'+fmt(y)+'" rx="'+fmt(w)+'" ry="'+fmt(h)+'" fill="'+['#c0b077','#344f3a','#80915d','#4f6848'][i%4]+'" opacity="'+fmt(.13+.27*r())+'"/>';}
let terraces='';for(let i=0;i<9;i++){const y=575+i*29;terraces+='<path d="M-50 '+y+' Q270 '+(y-34)+' 580 '+(y+32)+' T1000 '+(y+44)+' M1970 '+(y-12)+' Q1600 '+(y-22)+' 1340 '+(y+15)+' T950 '+(y+36)+'" fill="none" stroke="#b4ac75" stroke-opacity=".32" stroke-width="3"/>';}
const near=banks+'<g clip-path="url(#banks)">'+terraces+detail+'</g>';
export function layers(){return {'sky.svg':svg(sky,defs),'far-mountains.svg':svg(far,defs),'mid-karst.svg':svg(mid,defs),'river.svg':svg(river+ripples.join(''),defs),'near-banks.svg':svg(near,defs+clip),'valley-master.svg':svg(sky+far+mid+river+ripples.join('')+near,defs+clip),'shoreline-mask.svg':svg(path(water,'white')+path(landLeft,'black')+path(landRight,'black'))};}

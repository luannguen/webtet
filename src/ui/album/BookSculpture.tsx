import React,{useId} from 'react';
import {paperFace,paperEdge,paperLighting} from './paperSurface.mjs';
import paperTexture from '@asset/materials/do-paper/albedo.webp';
// Book geometry is deliberately separate from live chapter content.
// The shell is an authored vector relief, not a photograph or physical simulation.
const left=paperFace('left'),right=paperFace('right');
export function BookSculpture({cover}:{cover:boolean}){
 const id=useId().replace(/:/g,'');const g=(s:string)=>id+s;const u=(s:string)=>'url(#'+g(s)+')';
 if(cover)return <svg className="book-sculpture cover-sculpture" viewBox="0 0 860 760" preserveAspectRatio="none" aria-hidden="true"><defs>
 <linearGradient id={g('edge')} x2="1" y2="1"><stop stopColor="#ffeac1"/><stop offset=".35" stopColor="#ca9b56"/><stop offset=".68" stopColor="#f7e2b3"/><stop offset="1" stopColor="#8e6032"/></linearGradient>
 <linearGradient id={g('lacquer')} x2=".9" y2="1"><stop stopColor="#8c211b"/><stop offset=".34" stopColor="#711612"/><stop offset=".7" stopColor="#4a1015"/><stop offset="1" stopColor="#2b0a0e"/></linearGradient>
 <radialGradient id={g('shine')} cx=".3" cy=".2" r=".9"><stop stopColor="#ee986b" stopOpacity=".26"/><stop offset="1" stopColor="#e69a60" stopOpacity="0"/></radialGradient></defs>
 <rect x="32" y="35" width="806" height="702" rx="25" fill="#39110e" stroke="#9e6c34" strokeWidth="3"/>
 <rect x="21" y="26" width="808" height="699" rx="23" fill={u('edge')}/>
 {Array.from({length:10},(_,i)=><path key={i} d={'M'+(45+i*1.2)+' '+(701+i*1.6)+'H801Q'+(818+i*.65)+' '+(701+i*1.6)+' '+(818+i*.65)+' 681V58'} fill="none" stroke={i%2?'#fff0c2':'#926839'} strokeOpacity=".72" strokeWidth=".9"/>)}
 <rect x="8" y="9" width="808" height="698" rx="19" fill={u('lacquer')} stroke="#b9813d" strokeWidth="2.5"/>
 <rect x="10" y="11" width="804" height="694" rx="19" fill={u('shine')}/>
 <rect x="19" y="20" width="785" height="676" rx="13" fill="none" stroke="#e1aa60" strokeOpacity=".8" strokeWidth="1.5"/>
 </svg>;
 return <svg className="book-sculpture spread-sculpture" viewBox="0 0 1600 800" preserveAspectRatio="none" aria-hidden="true"><defs>
 <linearGradient id={g('paperL')} x1="100%" x2="0%" y1="0%" y2="0%">{paperLighting('left').map(s=><stop key={s.u} offset={s.u} stopColor={s.color}/>)}</linearGradient>
 <linearGradient id={g('paperR')} x1="0%" x2="100%" y1="0%" y2="0%">{paperLighting('right').map(s=><stop key={s.u} offset={s.u} stopColor={s.color}/>)}</linearGradient>
 <pattern id={g('fiber')} patternUnits="userSpaceOnUse" width="260" height="260"><image href={paperTexture} width="260" height="260"/></pattern>
 <linearGradient id={g('vertical')} x2="0%" y2="100%"><stop stopColor="#fff6dd" stopOpacity=".27"/><stop offset=".48" stopColor="#fff6dd" stopOpacity="0"/><stop offset="1" stopColor="#80522e" stopOpacity=".17"/></linearGradient>
 <linearGradient id={g('foil')} x2="100%" y2="100%"><stop stopColor="#805020"/><stop offset=".26" stopColor="#ebc77f"/><stop offset=".52" stopColor="#ad7938"/><stop offset=".72" stopColor="#fff0bd"/><stop offset="1" stopColor="#a46d34"/></linearGradient>
 <linearGradient id={g('leaves')} x2="0" y2="1"><stop stopColor="#ffedc4"/><stop offset=".5" stopColor="#d8b27a"/><stop offset="1" stopColor="#956537"/></linearGradient>
 <linearGradient id={g('red')} x2="0" y2="1"><stop stopColor="#a43e2d"/><stop offset=".5" stopColor="#7b241c"/><stop offset="1" stopColor="#3f1012"/></linearGradient>
 <radialGradient id={g('shade')} cx=".5" cy=".85" r=".55"><stop stopColor="#422410" stopOpacity=".34"/><stop offset="1" stopColor="#422410" stopOpacity="0"/></radialGradient>
 </defs>
 <path d="M20 59Q410 -1 800 66Q1190 -1 1580 59L1590 727Q1180 788 800 789Q420 788 10 727Z" fill={u('red')} stroke="#9a682e" strokeWidth="3"/>
 <path d="M29 67Q410 4 800 76Q1190 4 1571 67L1578 719Q1160 758 800 781Q440 758 22 719Z" fill="none" stroke={u('foil')} strokeWidth="4"/>
 {Array.from({length:15},(_,i)=>{const depth=31-i*2;return <g key={i}><path d={paperFace('left',depth)} fill={u('leaves')} stroke={i%3===0?'#8c663d':'#ead1a4'} strokeWidth={i%3===0?1.25:.85}/><path d={paperFace('right',depth)} fill={u('leaves')} stroke={i%3===0?'#967044':'#f7e1b7'} strokeWidth={i%3===0?1.25:.85}/></g>})}
 <path d={left} fill={u('paperL')} stroke="#b48e60" strokeWidth="1.2"/>
 <path d={right} fill={u('paperR')} stroke="#b48e60" strokeWidth="1.2"/>
 <path d={left} fill={u('fiber')} opacity=".14" style={{mixBlendMode:'multiply'}}/>
 <path d={right} fill={u('fiber')} opacity=".14" style={{mixBlendMode:'multiply'}}/>
 <path d={left} fill={u('vertical')}/><path d={right} fill={u('vertical')}/>
 <path d={paperEdge('left')} fill="none" stroke="#fff1d0" strokeWidth="2.3"/><path d={paperEdge('right')} fill="none" stroke="#fff1d0" strokeWidth="2.3"/>
 <path d="M800 70L800 737" stroke="#51351e" strokeOpacity=".62" strokeWidth="2.4"/>
 <path d="M800 737Q790 750 800 773Q810 750 800 737" fill="#785132" stroke="#b18a51"/>
 <path d="M1040 716Q1068 711 1088 710L1104 782L1076 769L1054 790Z" fill="#842720" stroke="#b96b41"/>
 <path d="M1044 720L1059 778M1083 716L1098 773" stroke="#e7a265" strokeOpacity=".7" strokeWidth="1.1"/>
 <path d="M775 775Q800 789 825 775L825 783Q800 799 775 783Z" fill={u('foil')} stroke="#79502a" strokeWidth="1.4"/>
 <g fill={u('foil')} stroke="#794b29" strokeWidth=".8" transform="translate(800 782)">{Array.from({length:5},(_,i)=><path key={i} d="M0 0Q-6 -6 0 -13Q6 -6 0 0Z" transform={'rotate('+i*72+')'}/>)}<circle r="3" fill="#efcf8b"/></g>
 </svg>
}
function BloomSprig({transform}:{transform:string}){
 return <g transform={transform} strokeLinecap="round" strokeLinejoin="round">
 <path d="M0 0Q40 28 62 72T140 151M26 23Q81 15 119 35M54 60Q21 85 21 119M74 96Q127 83 174 99M97 122Q128 148 127 180" fill="none" stroke="currentColor" strokeWidth="2.2"/>
 {[[45,29,17],[100,34,19],[22,108,18],[68,74,23],[161,99,22],[128,165,18],[127,125,14]].map(([x,y,r],i)=><g key={i} transform={'translate('+x+' '+y+')'} fill="none" stroke="currentColor" strokeWidth="1.3">{Array.from({length:5},(_,j)=><path key={j} d={'M0 0Q'+(-r*.85)+' '+(-r*.45)+' 0 '+(-r)+'Q'+(r*.85)+' '+(-r*.45)+' 0 0Z'} transform={'rotate('+j*72+')'} fill="currentColor" fillOpacity=".09"/>)}<circle r={r*.18} fill="currentColor"/>{Array.from({length:5},(_,j)=><path key={j} d={'M0 0V'+(-r*.36)} transform={'rotate('+j*72+')'}/>)}</g>)}
 {[[38,46,12,-25],[87,28,13,65],[37,87,12,10],[114,102,14,65],[93,130,13,-45],[146,135,12,70]].map(([x,y,r,a],i)=><path key={i} transform={'translate('+x+' '+y+') rotate('+a+')'} d={'M0 0Q'+(-r*.65)+' '+(-r)+' 0 '+(-r*1.8)+'Q'+(r*.65)+' '+(-r)+' 0 0Z'} fill="currentColor" fillOpacity=".18" stroke="currentColor" strokeWidth=".8"/>)}
 </g>
}
export function CoverEngraving(){
 const id=useId().replace(/:/g,'');const foil=id+'foil';
 return <svg className="cover-engraving" viewBox="0 0 800 700" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={foil} x2=".9" y2="1"><stop stopColor="#f9dc92"/><stop offset=".28" stopColor="#b47735"/><stop offset=".5" stopColor="#fff0b5"/><stop offset=".73" stopColor="#c28b44"/><stop offset="1" stopColor="#f0c875"/></linearGradient></defs>
 <g fill="none" stroke={'url(#'+foil+')'} strokeWidth="1.5"><rect x="39" y="28" width="722" height="644" rx="19"/><rect x="46" y="35" width="708" height="630" rx="16"/><path d="M61 175V62H175M625 62H739V175M61 525V638H175M625 638H739V525" strokeWidth="2.5"/>
 {Array.from({length:24},(_,i)=><g key={i}><path d={'M'+(175+i*19.6)+' 43l6 6 -6 6 -6 -6z'} fill="none"/><path d={'M'+(175+i*19.6)+' 645l6 6 -6 6 -6 -6z'} fill="none"/></g>)}</g>
 <g className="engraved-botanical" color="#e7b76c"><BloomSprig transform="translate(63 63)"/><BloomSprig transform="translate(737 637) rotate(180)"/><g opacity=".58"><BloomSprig transform="translate(737 63) scale(-.62 .62)"/><BloomSprig transform="translate(63 637) scale(.62 -.62)"/></g></g>
 <g transform="translate(400 350)" stroke={'url(#'+foil+')'} fill="none" opacity=".23"><circle r="220" strokeWidth="1.7"/><circle r="211" strokeWidth=".85"/><circle r="183" strokeWidth="1.2"/><circle r="173" strokeWidth=".7"/>
 {Array.from({length:36},(_,i)=><g key={i} transform={'rotate('+i*10+')'}><path d="M-7 -211L0 -190L7 -211M-4 -190H4" strokeWidth="1.1"/><path d="M-3 -179H3" strokeWidth="1"/></g>)}
 {Array.from({length:12},(_,i)=><path key={i} d="M0 -169L4 -151L0 -157L-4 -151Z" transform={'rotate('+i*30+')'} fill="#dba65c" fillOpacity=".4"/>)}</g>
 <g transform="translate(400 132)" stroke={'url(#'+foil+')'} fill="none" strokeWidth="1.7"><circle r="31"/><circle r="25"/>{Array.from({length:12},(_,i)=><path key={i} d="M0 -21L2.5 -9L0 -13L-2.5 -9Z" transform={'rotate('+i*30+')'} fill="#e7c078"/>)}<circle r="6" fill="#e7c078"/></g>
 <g fill="#d6a55d" stroke="#f5d798" strokeWidth="1"><path d="M759 290L779 290Q785 290 785 298V373Q785 381 779 381H759Q750 381 750 372V299Q750 290 759 290Z"/><circle cx="768" cy="335" r="6" fill="#76401f"/></g>
 </svg>
}

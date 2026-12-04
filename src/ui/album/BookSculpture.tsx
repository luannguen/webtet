import React,{useId} from 'react';
// Book geometry is deliberately separate from live chapter content.
// The shell is an authored vector relief, not a photograph or physical simulation.
const left='M38 40 Q220 15 398 26 Q610 31 800 69 L800 740 Q620 686 394 702 Q212 712 38 681 Q19 366 38 40Z';
const right='M800 69 Q990 31 1202 26 Q1380 15 1562 40 Q1581 366 1562 681 Q1388 712 1206 702 Q980 686 800 740Z';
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
 <linearGradient id={g('paperL')}><stop stopColor="#d7b27c"/><stop offset=".055" stopColor="#f9e8c5"/><stop offset=".29" stopColor="#fff6df"/><stop offset=".75" stopColor="#f5e6c2"/><stop offset=".93" stopColor="#dfc18d"/><stop offset="1" stopColor="#987041"/></linearGradient>
 <linearGradient id={g('paperR')}><stop stopColor="#b18a57"/><stop offset=".075" stopColor="#e9d1a0"/><stop offset=".23" stopColor="#fbebcb"/><stop offset=".7" stopColor="#fff4da"/><stop offset=".955" stopColor="#e9d0a2"/><stop offset="1" stopColor="#c39b67"/></linearGradient>
 <linearGradient id={g('leaves')} x2="0" y2="1"><stop stopColor="#ffedc4"/><stop offset=".5" stopColor="#d8b27a"/><stop offset="1" stopColor="#956537"/></linearGradient>
 <linearGradient id={g('red')} x2="0" y2="1"><stop stopColor="#a43e2d"/><stop offset=".5" stopColor="#7b241c"/><stop offset="1" stopColor="#3f1012"/></linearGradient>
 <radialGradient id={g('shade')} cx=".5" cy=".85" r=".55"><stop stopColor="#422410" stopOpacity=".34"/><stop offset="1" stopColor="#422410" stopOpacity="0"/></radialGradient>
 </defs>
 <path d="M10 46Q400 -2 800 58Q1200 -2 1590 46L1593 733Q1190 775 800 788Q410 775 7 733Z" fill={u('red')} stroke="#b58b47" strokeWidth="3"/>
 <path d="M24 46Q410 10 800 76Q1190 10 1576 46L1575 720Q1386 739 1200 731Q1000 724 800 774Q600 724 400 731Q214 739 25 720Z" fill={u('leaves')} stroke="#aa814b" strokeWidth="2"/>
 {Array.from({length:12},(_,i)=><path key={i} d={'M26 '+(690+i*2.3)+'Q210 '+(716+i*2.3)+' 400 '+(707+i*2.3)+'Q606 '+(691+i*2.3)+' 800 '+(742+i*2.3)+'Q994 '+(691+i*2.3)+' 1200 '+(707+i*2.3)+'Q1390 '+(716+i*2.3)+' 1574 '+(690+i*2.3)} fill="none" stroke={i%2?'#fff0cc':'#ad8450'} strokeWidth={i%2?1.4:.85} strokeOpacity=".9"/>)}
 <path d={left} fill={u('paperL')} stroke="#b88d52" strokeWidth="1.5"/>
 <path d={right} fill={u('paperR')} stroke="#b88d52" strokeWidth="1.5"/>
 <path d="M38 40Q220 15 398 26Q610 31 800 69Q990 31 1202 26Q1380 15 1562 40" fill="none" stroke="#fff7e0" strokeWidth="3"/>
 <path d="M38 681Q212 712 394 702Q620 686 800 740Q980 686 1206 702Q1388 712 1562 681" fill="none" stroke="#fff3ce" strokeWidth="3"/>
 <path d="M800 70Q793 397 800 740" fill="none" stroke="#735030" strokeOpacity=".65" strokeWidth="2.2"/>
 <path d="M57 61Q405 36 778 87L778 713Q405 660 57 662ZM822 87Q1195 36 1543 61L1543 662Q1195 660 822 713Z" stroke="#ba8d4f" strokeOpacity=".4" fill="none"/>
 <path d="M38 40Q220 15 398 26Q610 31 800 69L800 740Q620 686 394 702Q212 712 38 681Z" fill={u('shade')} opacity=".26"/>
 <path d="M800 69Q990 31 1202 26Q1380 15 1562 40L1562 681Q1388 712 1206 702Q980 686 800 740Z" fill={u('shade')} opacity=".2"/>
 <path d="M1049 716L1100 709L1112 786L1083 770L1058 792Z" fill="#8c2922" stroke="#c06a3c"/>
 <path d="M785 759Q800 775 815 759L818 781Q800 791 782 781Z" fill="#d7ad64" stroke="#764b26"/>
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
 <g className="engraved-botanical" color="#e7b76c"><BloomSprig transform="translate(63 63)"/><BloomSprig transform="translate(737 637) rotate(180)"/></g>
 <g transform="translate(400 350)" stroke={'url(#'+foil+')'} fill="none" opacity=".23"><circle r="220" strokeWidth="1.7"/><circle r="211" strokeWidth=".85"/><circle r="183" strokeWidth="1.2"/><circle r="173" strokeWidth=".7"/>
 {Array.from({length:36},(_,i)=><g key={i} transform={'rotate('+i*10+')'}><path d="M-7 -211L0 -190L7 -211M-4 -190H4" strokeWidth="1.1"/><path d="M-3 -179H3" strokeWidth="1"/></g>)}
 {Array.from({length:12},(_,i)=><path key={i} d="M0 -169L4 -151L0 -157L-4 -151Z" transform={'rotate('+i*30+')'} fill="#dba65c" fillOpacity=".4"/>)}</g>
 <g transform="translate(400 132)" stroke={'url(#'+foil+')'} fill="none" strokeWidth="1.7"><circle r="31"/><circle r="25"/>{Array.from({length:12},(_,i)=><path key={i} d="M0 -21L2.5 -9L0 -13L-2.5 -9Z" transform={'rotate('+i*30+')'} fill="#e7c078"/>)}<circle r="6" fill="#e7c078"/></g>
 <g fill="#d6a55d" stroke="#f5d798" strokeWidth="1"><path d="M759 290L779 290Q785 290 785 298V373Q785 381 779 381H759Q750 381 750 372V299Q750 290 759 290Z"/><circle cx="768" cy="335" r="6" fill="#76401f"/></g>
 </svg>
}

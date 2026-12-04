import React from 'react';
import {ASSET_REGISTRY as A} from '@asset/assetRegistry';

const themes=['blossom','dawn','gold','gold','mai','mist','peach','blossom'] as const;
function Corner({className}:{className:string}){
 return <svg className={className} viewBox="0 0 160 160" fill="none" aria-hidden="true">
 <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
 <path d="M6 151V6H151M13 127V13H127M23 105V23H105M6 66H23M66 6V23M13 94Q36 94 39 68Q42 42 68 39Q94 36 94 13"/>
 <path d="M27 78C60 82 85 58 78 27C69 53 44 57 27 78ZM33 54Q55 53 54 33Q36 33 33 54Z" fill="currentColor" fillOpacity=".09"/>
 <path d="M23 23Q44 27 47 49Q51 68 69 69Q90 70 95 48Q99 30 84 28Q73 26 71 37Q70 48 81 47M46 46Q65 57 54 77Q44 95 29 85"/>
 <path d="M103 13Q114 41 139 30M13 103Q41 114 30 139M23 118L35 130L23 142L11 130ZM118 23L130 11L142 23L130 35Z"/>
 <circle cx="23" cy="23" r="5" fill="currentColor"/><circle cx="69" cy="69" r="3" fill="currentColor"/>
 </g></svg>;
}
export function AlbumCraft({cover,page}:{cover:boolean;page:number}){
 return <div className={'album-craft '+(cover?'craft-cover':'craft-spread')} aria-hidden="true" data-theme={themes[page]}>
 <div className="craft-paper-grain"/>
 {cover?<><div className="craft-cover-spine"/></>:<>
 <div className="craft-page-light left"/><div className="craft-page-light right"/>
 <svg className="craft-book-lines" viewBox="0 0 1600 800" preserveAspectRatio="none"><g fill="none" strokeLinecap="round">
 <path d="M20 27Q400 6 800 39Q1200 6 1580 27M20 773Q400 751 800 790Q1200 751 1580 773" stroke="#986631" strokeOpacity=".45" strokeWidth="2"/>
 <path d="M29 36Q400 17 800 47Q1200 17 1571 36M29 762Q400 740 800 780Q1200 740 1571 762" stroke="#fef7df" strokeOpacity=".9" strokeWidth="2"/>
 <path d="M800 39Q791 410 800 790" stroke="#714422" strokeOpacity=".45"/>
 </g></svg><div className="craft-gutter"/><div className="craft-bookmark"/>
 <img className="craft-page-bloom" src={page===1||page===5?A.blossoms.peachTopLeft:A.blossoms.apricotTopRight} alt=""/>
 <img className="craft-page-watermark" src={A.bronzeDrum.full} alt=""/>
 </>}
 {!cover&&<><Corner className="craft-corner tl"/><Corner className="craft-corner tr"/><Corner className="craft-corner bl"/><Corner className="craft-corner br"/></>}
 </div>;
}
// Print impression on the flexible leaf: artwork and chapter name, never duplicate interactive content.
type LeafPrint={title:string;art?:string};
function LeafFace({print,slice,back}:{print:LeafPrint;slice:number;back:boolean}){
 return <div className={'curl-face '+(back?'curl-back':'curl-front')}><div className="curl-print" style={{left:(-slice*100)+'%'}}>
 <div className="curl-print-frame"/><span className="curl-print-series">LỘC XUÂN · 2027</span>
 {print.art&&<img src={print.art} alt="" draggable={false}/>}
 <strong>{print.title}</strong><i>✦</i>
 </div></div>
}
function CurlStrip({index,reverse,from,to}:{index:number;reverse:boolean;from:LeafPrint;to:LeafPrint}){
 const slice=reverse?11-index:index;
 return <div className={'curl-strip '+(index===0?'curl-root ':'')+(index===11?'curl-tip':'')} style={{'--strip':index,'--sign':reverse?1:-1} as React.CSSProperties}>
 <LeafFace print={from} slice={slice} back={false}/><LeafFace print={to} slice={11-slice} back/>
 {index<11&&<CurlStrip index={index+1} reverse={reverse} from={from} to={to}/>}</div>;
}
export function CurvedPageTurn({direction,from,to}:{direction:'next'|'prev';from:LeafPrint;to:LeafPrint}){
 return <div className={'album-curl '+direction} aria-hidden="true"><div className="curl-shadow"/><div className="curl-hinge"><CurlStrip index={0} reverse={direction==='prev'} from={from} to={to}/></div></div>;
}
const weather=[['peach','mai'],['snow','peach'],['gold','mai'],['mai','gold'],['gold','peach'],['mist','snow'],['peach','mai'],['mai','peach']] as const;
export function AlbumWeather({page,turning}:{page:number;turning:boolean}){
 const kinds=weather[page]??weather[0];
 return <div className={'album-weather '+(turning?'gust':'')} aria-hidden="true" data-weather={kinds.join('-')}>
 {Array.from({length:22},(_,i)=>{const kind=kinds[i%2];const style={'--x':(i*37+11)%100+'%','--y':(i*19+7)%95+'%','--size':(kind==='snow'?3+(i%4):kind==='mist'?45+i%4*12:7+i%7*2)+'px','--time':(9+i%6*1.3)+'s','--delay':-(i*1.71)+'s','--drift':(i%2?1:-1)*(36+i%5*23)+'px','--spin':(i%2?1:-1)*(130+i*21)+'deg'} as React.CSSProperties;return <i key={i} className={'weather-particle '+kind} style={style}/>})}
 {turning&&<div className="album-gust-burst">{Array.from({length:9},(_,i)=><i key={i} className={"gust-petal "+(i%2?"mai":"peach")} style={{"--gust-x":((i-4)*64)+"px","--gust-y":(-48-i%3*42)+"px","--gust-angle":((i-4)*50)+"deg","--gust-delay":(i%4*35)+"ms"} as React.CSSProperties}/>)}</div>}
 <svg className="album-wind" viewBox="0 0 1200 600" preserveAspectRatio="none"><path d="M-50 140Q240 30 490 180T1240 150M-60 260Q220 130 520 285T1260 225M-40 480Q270 340 580 430T1240 390" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
 </div>;
}

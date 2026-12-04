import React, {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {ASSET_REGISTRY as A} from '@asset/assetRegistry';
import {resolveProductPresentation} from '@/services/productPresentation';
import {TET_TRADITIONS} from '@/services/catalogData';
import type {useGiftCatalog} from '@/hooks/useGiftCatalog';
import type {EditionSlug, VietnamRegion} from '@/services/types';
import {AlbumCraft, AlbumWeather, CurvedPageTurn} from './AlbumCraft';
import {BookSculpture, CoverEngraving} from './BookSculpture';
import './album.css';
import './album-craft.css';
const GiftViewer=lazy(()=>import('../scene/GiftBox3DCanvas').then(m=>({default:m.GiftBox3DCanvas})));
const Model=lazy(()=>import('./AlbumModel').then(m=>({default:m.AlbumModel})));
const chapters=[
 ['bia','Bìa album'],['top','Xuân Đến'],['y-nghia','Hồn Việt'],['bo-suu-tap','Sắc Xuân'],['ben-trong-hop','Mở Lộc'],['phong-vi','Phong Vị'],['phong-tuc','Tết Việt'],['dat-qua','Trao Lộc']
] as const;
const pageFromHash=()=>Math.max(0,chapters.findIndex(c=>'#'+c[0]===window.location.hash));
type Props={catalog:ReturnType<typeof useGiftCatalog>;motion:boolean;onToggleMotion:()=>void;onOrder:(id:EditionSlug,type?:'personal'|'corporate')=>void;modalOpen:boolean};
function GiftStage({catalog,motion,open,selected,onSelect}:{catalog:Props['catalog'];motion:boolean;open:number;selected:string|null;onSelect:(id:string)=>void}){
 const e=catalog.activeEdition,p=resolveProductPresentation(e,'chapter-04-unboxing');
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{setState('loading')},[motion]);
 const [enabled,setEnabled]=useState(true);
 const ready=useCallback(()=>setState('ready'),[]),fail=useCallback(()=>setState('error'),[]);
 const show=motion&&enabled&&state!=='error';
 return <div className="album-object gift-object" data-album-model={show?state:'poster'}>
   <img className="album-poster" src={open>=.5?p.modelOpenedSrc:p.modelClosedSrc} alt={p.altVi} style={{visibility:show&&state==='ready'?'hidden':'visible'}}/>
   {show&&<Suspense fallback={null}><GiftViewer editionId={e.id} openProgress={open} isMotionActive={motion} selectedSpecialtyId={selected} onSelectSpecialty={onSelect} onReady={ready} onError={fail} className="album-live-model"/></Suspense>}
   <button className="album-model-toggle" type="button" onClick={()=>{setEnabled(v=>!v);setState('loading')}} disabled={!motion}>{show?'Xem ảnh minh họa':'Xem 3D'}</button>
   <small className="album-model-label">{show&&state==='ready'?'Mô hình 3D thiết kế':'Mô hình minh họa thiết kế'}</small>
 </div>;
}
function Landscape(){
 return <div className="album-landscape">
 <div className="album-sun"/>
 <img className="album-mountain" src={A.environment.mountainFar} alt=""/>
 <div className="album-river"/>
 <img className="album-village" src={A.environment.mountainMidPavilion} alt="Làng quê và mái đình ngày xuân"/>
 <img className="album-foreground" src={A.environment.mountainFore} alt=""/>
 <img className="album-dragon" src={A.dragon.poster} alt=""/>
 <img className="album-phoenix" src={A.phoenix.poster} alt=""/>

 <img className="album-flower" src={A.blossoms.apricotTopRight} alt=""/>
 <small className="album-model-label">Làng xuân · phối cảnh nhiều lớp</small>
 </div>;
}
export function AlbumExperience({catalog,motion,onToggleMotion,onOrder,modalOpen}:Props){
 const [page,setPage]=useState(pageFromHash),[turn,setTurn]=useState<'next'|'prev'|null>(null),[coverTurn,setCoverTurn]=useState<'opening'|'closing'|null>(null),[turnPages,setTurnPages]=useState<{from:number;to:number}|null>(null),[open,setOpen]=useState(0),[item,setItem]=useState<string|null>(null),[toc,setToc]=useState(false);
 const timer=useRef<number[]>([]),pending=useRef(false),heading=useRef<HTMLHeadingElement>(null),content=useRef<HTMLDivElement>(null),touch=useRef<{x:number;y:number}|null>(null),focusNext=useRef(false);
 const clear=useCallback(()=>{timer.current.forEach(window.clearTimeout);timer.current=[];pending.current=false;},[]);
 useEffect(()=>()=>clear(),[clear]);
 const apply=useCallback((n:number)=>{setPage(n);setOpen(0);setItem(null);setToc(false);focusNext.current=true;},[]);
 useEffect(()=>{const change=()=>{clear();setTurn(null);setCoverTurn(null);setTurnPages(null);apply(pageFromHash());};window.addEventListener('popstate',change);window.addEventListener('hashchange',change);return()=>{window.removeEventListener('popstate',change);window.removeEventListener('hashchange',change)}},[apply,clear]);
 useEffect(()=>{if(focusNext.current){focusNext.current=false;content.current?.scrollTo(0,0);heading.current?.focus({preventScroll:true});window.scrollTo(0,0)}},[page]);
 const go=useCallback((n:number)=>{if(n<0||n>=chapters.length||n===page||pending.current||modalOpen)return;setToc(false);
 const swap=()=>{window.history.pushState(null,'','#'+chapters[n][0]);apply(n)};
 if(!motion||window.matchMedia('(prefers-reduced-motion: reduce)').matches){swap();return;}
 pending.current=true;const isCover=page===0||n===0;setTurnPages({from:page,to:n});setCoverTurn(page===0?'opening':n===0?'closing':null);setTurn(n>page?'next':'prev');timer.current=[window.setTimeout(swap,isCover?410:620),window.setTimeout(()=>{setTurn(null);setCoverTurn(null);setTurnPages(null);pending.current=false;timer.current=[]},isCover?960:1160)];
 },[apply,modalOpen,motion,page]);
 useEffect(()=>{if((motion&&!modalOpen)||!pending.current)return;clear();setTurn(null);setCoverTurn(null);setTurnPages(null);},[motion,modalOpen,clear]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(modalOpen||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open], [data-lx-topmost-modal="true"]'))return;const el=e.target;if(el instanceof HTMLElement&&el.closest('input,select,textarea,button,a,[contenteditable]'))return;if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();go(page+1)}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(page-1)}else if(e.key==='Escape')setToc(false)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[go,page,modalOpen]);
 const e=catalog.activeEdition;
 const selected=catalog.activeEditionSpecialties.find(s=>s.id===item);
 const turnArt=(p:number)=>[undefined,A.environment.mountainMidPavilion,A.bronzeDrum.full,e.imageStudioClosed,e.imageOpened,A.environment.mountainFar,A.blossoms.peachTopLeft,e.imageStudioClosed][p];
 const choose=(id:EditionSlug)=>{catalog.selectEdition(id);setItem(null);};
 const editions=<div className="album-editions" aria-label="Chọn phiên bản hộp quà">{catalog.editions.map(ed=><button key={ed.id} aria-pressed={ed.id===e.id} onClick={()=>choose(ed.id)}><img src={ed.imageStudioClosed} alt=""/><span>{ed.name}</span></button>)}</div>;
 const action=(s:string,fn:()=>void)=><button className="album-primary" onClick={fn}>{s} <span aria-hidden="true">→</span></button>;
 const more=(id:string)=><a className="album-textlink" href={'/#'+id}>Xem nội dung đầy đủ ↗</a>;
 let copy:React.ReactNode,visual:React.ReactNode;
 switch(page){
 case 1:copy=<><p className="album-kicker">01 · Long Phụng Sum Vầy</p><h1 ref={heading} tabIndex={-1}>Lộc Xuân<br/>Đinh Mùi</h1><p className="album-lead">Gói trọn trao tay người thương.</p><p>Một mùa Tết trở về cùng hương vị Việt. Mở từng trang, khám phá từng câu chuyện.</p>{action('Khám phá bộ sưu tập',()=>go(3))}{more('top')}</>;visual=<Landscape/>;break;
 case 2:copy=<><p className="album-kicker">02 · Ý nghĩa món quà</p><h2 ref={heading} tabIndex={-1}>Hồn Việt<br/>trong từng món quà</h2><p className="album-lead">Từ bàn tay thủ công đến món quà sum họp.</p><div className="album-tags"><span>Mây tre đan</span><span>Sơn son</span><span>Đồng cổ</span><span>Giấy dó</span></div><p>Gìn giữ nét đẹp qua từng kỷ vật.</p>{action('Khám phá bốn sắc hộp',()=>go(3))}{more('y-nghia')}</>;visual=<div className="album-object"><img className="album-poster" src={A.bronzeDrum.full} alt="Trống đồng Đông Sơn"/>{motion&&<Suspense fallback={null}><Model url={A.models3D.bronzeDrum} label="Trống đồng 3D" /></Suspense>}</div>;break;
 case 3:copy=<><p className="album-kicker">03 · Bộ sưu tập</p><h2 ref={heading} tabIndex={-1}>Bốn sắc hộp<br/>Bốn lời chúc</h2><p className="album-lead">{e.name}</p><p>{e.poeticMeaning}</p>{editions}<p className="album-price">{e.formattedPrice} <small>· {e.itemCount} đặc sản</small></p>{action('Xem bên trong hộp',()=>go(4))}{more('bo-suu-tap')}</>;visual=<GiftStage key={e.id} catalog={catalog} motion={motion} open={0} selected={null} onSelect={setItem}/>;break;
 case 4:copy=<><p className="album-kicker">04 · Bên trong hộp quà</p><h2 ref={heading} tabIndex={-1}>Mở Lộc<br/>Thưởng vị xuân</h2><p className="album-lead">{e.name}</p><label className="album-range">Mở nắp · {Math.round(open*100)}%<input type="range" min="0" max="1" step=".01" value={open} onChange={ev=>setOpen(+ev.target.value)}/></label>{action(open>.5?'Khép hộp':'Mở hộp quà',()=>setOpen(open>.5?0:1))}<div className="album-tags album-items">{catalog.activeEditionSpecialties.map(s=><button key={s.id} aria-pressed={item===s.id} onClick={()=>{setItem(s.id);setOpen(1)}}>{s.name}</button>)}</div>{selected&&<p className="album-detail">{selected.shortNote}</p>}{more('ben-trong-hop')}</>;visual=<GiftStage key={e.id} catalog={catalog} motion={motion} open={open} selected={item} onSelect={setItem}/>;break;
 case 5:copy=<><p className="album-kicker">05 · Đặc sản ba miền</p><h2 ref={heading} tabIndex={-1}>Phong Vị<br/>dọc miền đất Việt</h2><p>Mỗi vùng đất có một thức quà riêng.</p><div className="album-tags">{([['all','Tất cả'],['bac','Miền Bắc'],['trung','Miền Trung'],['nam','Miền Nam']] as const).map(([id,name])=><button key={id} aria-pressed={catalog.selectedRegion===id} onClick={()=>catalog.setSelectedRegion(id)}>{name}</button>)}</div><div className="album-specialties">{catalog.filteredSpecialties.map(s=><details key={s.id}><summary>{s.name}</summary><p>{s.origin} · {s.shortNote}</p></details>)}</div>{more('phong-vi')}</>;visual=<div className="album-regions"><img src={A.environment.mountainFar} alt=""/>{([['bac','Miền Bắc','Trà sen'],['trung','Miền Trung','Hạt sen'],['nam','Miền Nam','Hạt điều']] as [VietnamRegion,string,string][]).map(([id,label,food],i)=><button className={'album-region region-'+i} key={id} aria-pressed={catalog.selectedRegion===id} onClick={()=>catalog.setSelectedRegion(id)}><span>{label}</span><strong>{food}</strong></button>)}<small className="album-model-label">Dải địa hình pop-up · minh họa ý tưởng</small></div>;break;
 case 6:copy=<><p className="album-kicker">06 · Phong tục và đoàn viên</p><h2 ref={heading} tabIndex={-1}>Tết Việt<br/><span>Tết của sum vầy</span></h2><div className="album-stories">{TET_TRADITIONS.map(s=><details key={s.id}><summary>{s.title}</summary><p>{s.description}</p></details>)}</div>{action('Trao lộc đầu xuân',()=>go(7))}{more('phong-tuc')}</>;visual=<div className="album-tea"><img src={A.blossoms.peachTopLeft} alt=""/><div className="tea-tray"><div className="banh-chung"><i/><b/></div><div className="tea-cup"><i/></div></div><small className="album-model-label">Mâm trà Tết · mô phỏng giấy nổi</small></div>;break;
 case 7:copy=<><p className="album-kicker">07 · Mời mở thư đặt quà</p><h2 ref={heading} tabIndex={-1}>Trao Lộc<br/>Gửi lời chúc xuân</h2><p className="album-lead">Một món quà, trọn vẹn tấm lòng.</p>{editions}<p>{e.name} · <strong>{e.formattedPrice}</strong></p>{action('Mở thư cá nhân',()=>onOrder(e.id,'personal'))}{action('Mở thư doanh nghiệp',()=>onOrder(e.id,'corporate'))}{more('dat-qua')}</>;visual=<div className="album-letter"><div className="album-envelope"><span>Lộc</span></div><GiftStage key={e.id} catalog={catalog} motion={motion} open={0} selected={null} onSelect={setItem}/></div>;break;
 default:copy=<><p className="album-kicker">Đinh Mùi · 2027</p><h1 ref={heading} tabIndex={-1}>Lộc Xuân</h1><p className="album-lead">Album Tết Việt</p><span className="album-cover-divider" aria-hidden="true">✦</span><p>Bảy câu chuyện · Một mùa đoàn viên</p>{action('Mở album',()=>go(1))}</>;visual=null;
 }
 return <main id="main-content" className={'album-root '+(!motion?'album-no-motion':'')} data-album-page={page}>
 <header className="album-header"><button className="album-brand" onClick={()=>go(0)}>Lộc Xuân</button><span className="album-header-title">ALBUM TẾT · ĐINH MÙI 2027</span><div><button onClick={()=>setToc(v=>!v)} aria-expanded={toc} aria-controls="album-toc">Mục lục</button><button onClick={onToggleMotion} aria-pressed={motion}>{motion?'Hiệu ứng bật':'Hiệu ứng tắt'}</button><button data-nav-order-cta="true" onClick={()=>onOrder(e.id,'personal')}>Đặt quà</button></div></header>
 {toc&&<nav id="album-toc" className="album-toc" aria-label="Mục lục album">{chapters.map(([id,label],i)=><button key={id} aria-current={i===page?'page':undefined} onClick={()=>go(i)}>{String(i).padStart(2,'0')} · {label}</button>)}</nav>}
 <div className={"album-book-area "+(coverTurn?"album-"+coverTurn:"")} data-book-phase={coverTurn??(turn?"turning":"rest")} onTouchStart={ev=>{if(ev.touches.length===1&&!(ev.target instanceof Element&&ev.target.closest('button,input,a,select,summary,canvas')))touch.current={x:ev.touches[0].clientX,y:ev.touches[0].clientY};else touch.current=null}} onTouchCancel={()=>{touch.current=null}} onTouchEnd={ev=>{const p=touch.current;touch.current=null;if(!p)return;const x=ev.changedTouches[0].clientX-p.x,y=ev.changedTouches[0].clientY-p.y;if(Math.abs(x)>70&&Math.abs(x)>Math.abs(y)*1.6)go(page+(x<0?1:-1))}}>
 <article key="book" className={'album-book '+(page===0?'album-cover':'album-spread')+(turn?' album-turning':'')+(!coverTurn&&turnPages?(page===turnPages.from?' is-folding':' is-unfold-pending'):'')} aria-busy={!!turn} aria-label={chapters[page][1]}>
 <BookSculpture cover={page===0}/>
 <AlbumCraft cover={page===0} page={page}/>
 {page===0&&<CoverEngraving/>}
 <div key={"copy-"+page} ref={content} className="album-copy">{copy}</div>
 {visual&&<div className="album-visual" key={"visual-"+page}>{visual}</div>}
 <span className="album-page-number">{page?String(page).padStart(2,'0')+' / 07':'LỘC XUÂN'}</span>
 </article>
 {turn&&!coverTurn&&turnPages&&<CurvedPageTurn key="page-turn" direction={turn} from={{title:chapters[turnPages.from][1],art:turnArt(turnPages.from)}} to={{title:chapters[turnPages.to][1],art:turnArt(turnPages.to)}}/>}
 {motion&&!modalOpen&&<AlbumWeather key="weather" page={page} turning={!!turn}/>}
 </div>
 <footer className="album-footer"><button onClick={()=>go(page-1)} disabled={page===0||!!turn}>← <span>Trang trước</span></button><nav aria-label="Chuyển trang">{chapters.map(([id,label],i)=><button key={id} aria-label={label} aria-current={page===i?'page':undefined} onClick={()=>go(i)} disabled={!!turn}>{i===0?'Bìa':String(i).padStart(2,'0')}</button>)}</nav><button disabled={page===7||!!turn} onClick={()=>go(page+1)}><span>Trang tiếp theo</span> →</button><a href="/">Trang thường</a></footer>
 <span className="sr-only" aria-live="polite">{chapters[page][1]} · {page} trên 7</span>
 </main>
}

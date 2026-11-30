import {Fragment,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
/** A fixed leaf with a measured safety fit. Never hide controls behind a
 * scrollbar. Normal layouts fit at scale 1; long dynamic lists paginate. */
export function FolioFit({children}:{children:ReactNode}){
 const outer=useRef<HTMLDivElement>(null),inner=useRef<HTMLDivElement>(null);
 const [scale,setScale]=useState(1);
 useLayoutEffect(()=>{
   const frame=outer.current,body=inner.current;if(!frame||!body)return;
   const measure=()=>{const h=body.offsetHeight,w=body.offsetWidth;
     const available=frame.clientHeight;
     setScale(Math.min(1,available>0&&h>0?available/h:1,frame.clientWidth>0&&w>0?frame.clientWidth/w:1));};
   measure();const observer=new ResizeObserver(measure);observer.observe(frame);observer.observe(body);
   return ()=>observer.disconnect();
 },[]);
 return <div className="folio-fit" ref={outer}><div ref={inner} className="folio-fit-inner" style={{transform:scale<1?`scale(${scale})`:undefined}}>{children}</div></div>;
}
export function FolioPager({count,size,page,setPage,label}:{count:number;size:number;page:number;setPage:(page:number)=>void;label:string}){
 const total=Math.max(1,Math.ceil(count/size)),current=Math.min(page,total-1);
 if(total<=1)return null;
 return <nav className="folio-pager" aria-label={label+' pages'}>
   <button type="button" disabled={current===0} onClick={()=>setPage(current-1)} aria-label={label+' previous page'}>‹</button>
   <select aria-label={label+' page'} value={current} onChange={e=>setPage(Number(e.target.value))}>
    {Array.from({length:total},(_,i)=><option key={i} value={i}>{i+1} / {total} · {i*size+1}–{Math.min(count,(i+1)*size)}</option>)}
   </select>
   <button type="button" disabled={current===total-1} onClick={()=>setPage(current+1)} aria-label={label+' next page'}>›</button>
 </nav>;
}
export function FolioList<T>({items,size,label,render,className='entry-list',searchText}:{items:readonly T[];size:number;label:string;render:(item:T)=>ReactNode;className?:string;searchText?:(item:T)=>string}){
 const [page,setPage]=useState(0),[query,setQuery]=useState('');
 const filtered=searchText?items.filter(item=>searchText(item).toLowerCase().includes(query.trim().toLowerCase())):items;
 const current=Math.min(page,Math.max(0,Math.ceil(filtered.length/size)-1));
 return <>{searchText&&(items.length>size||query)&&<label className="folio-list-search">Find {label.toLowerCase()}<input aria-label={'Find '+label.toLowerCase()} value={query} placeholder="Search…" onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label>}
 <div className={className}>{filtered.slice(current*size,(current+1)*size).map((item,i)=><Fragment key={current*size+i}>{render(item)}</Fragment>)}</div>
 {query&&!filtered.length&&<p>No matches. <button type="button" onClick={()=>{setQuery('');setPage(0);}}>Clear search</button></p>}
 <FolioPager count={filtered.length} size={size} page={current} setPage={setPage} label={label}/></>;
}

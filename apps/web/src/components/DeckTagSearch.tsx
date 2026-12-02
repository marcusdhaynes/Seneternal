import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {ChevronDown,Search,Tags,X} from 'lucide-react';
import {selectedSearchTags,tagSuggestions,type TagGroup} from '../lib/deckSearchTags';
import type {CardFilters,FilterKey} from '../lib/cardFilters';
type Props={query:string;setQuery:(s:string)=>void;groups:TagGroup[];filters:CardFilters;toggle:(key:FilterKey,value:string)=>void;clear:()=>void};
export function DeckTagSearch(p:Props){
 const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),id=useId();
 const [open,setOpen]=useState(false),[category,setCategory]=useState<FilterKey|'all'>('all'),[cursor,setCursor]=useState(0);
 const tags=useMemo(()=>selectedSearchTags(p.groups,p.filters),[p.groups,p.filters]);
 const suggestions=useMemo(()=>tagSuggestions(p.groups,p.filters,p.query,category),[p.groups,p.filters,p.query,category]);
 const grouped=useMemo(()=>{const result=new Map<string,typeof suggestions>();for(const item of suggestions){const list=result.get(item.tag.title)??[];list.push(item);result.set(item.tag.title,list);}return [...result];},[suggestions]);
 const ordered=useMemo(()=>grouped.flatMap(([,items])=>items),[grouped]);
 useEffect(()=>{setCursor(0);},[p.query,category,p.filters]);
 useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(root.current&&!e.composedPath().includes(root.current))setOpen(false);};document.addEventListener('pointerdown',outside,true);return()=>document.removeEventListener('pointerdown',outside,true);},[open]);
 const choose=(item:typeof suggestions[number])=>{p.toggle(item.tag.key,item.tag.value);p.setQuery(item.remainder);setOpen(false);setCategory('all');input.current?.focus();};
 const active=ordered[Math.min(cursor,Math.max(0,ordered.length-1))];
 useEffect(()=>{if(open&&active)document.getElementById(id+'-'+Math.min(cursor,ordered.length-1))?.scrollIntoView({block:'nearest'});},[open,cursor,id,ordered.length,active]);
 return <div className="tcgb-tag-search" ref={root} onKeyDown={e=>{
  if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);input.current?.focus();}
 }}>
  <div className="tcgb-tag-field">
   <Search className="tcgb-tag-search-icon" size={15} aria-hidden="true"/>
   <div className="tcgb-tag-inputs">
    {tags.map(t=><span key={t.key+':'+t.value} className="tcgb-search-tag" title={t.title+': '+t.label}><small>{t.title}</small><span>{t.label}</span><button type="button" aria-label={'Remove '+t.title+': '+t.label} onClick={()=>p.toggle(t.key,t.value)}><X size={11}/></button></span>)}
    <input ref={input} value={p.query} onChange={e=>{p.setQuery(e.target.value);setCategory('all');setOpen(true);}} onFocus={()=>{if(p.query.trim())setOpen(true);}} placeholder={tags.length?'Search or add tags…':'Search cards, or type a tag…'} aria-label="Search cards" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={id} aria-activedescendant={open&&active?id+'-'+Math.min(cursor,ordered.length-1):undefined} onKeyDown={e=>{
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open){setOpen(true);setCursor(0);}else setCursor(i=>Math.max(0,Math.min(ordered.length-1,i+(e.key==='ArrowDown'?1:-1))));}
     else if(e.key==='Enter'&&open&&active){e.preventDefault();choose(active);}
     else if(e.key==='Backspace'&&!p.query&&tags.length){const t=tags[tags.length-1];p.toggle(t.key,t.value);}
    }}/>
   </div>
   {(p.query||tags.length>0)&&<button className="tcgb-tag-clear" type="button" aria-label="Clear search and tags" onClick={()=>{p.clear();setCategory('all');setOpen(false);}}><X size={13}/></button>}
   <button className="tcgb-tag-trigger" type="button" aria-label="Browse search tags" aria-expanded={open} aria-controls={id} onClick={()=>{setCategory('all');setOpen(v=>!v);}}><Tags size={14}/><ChevronDown size={11}/></button>
  </div>
  {open&&<div className="tcgb-tag-menu">
   <div className="tcgb-tag-menu-header"><strong>Search Tags</strong><select aria-label="Tag category" value={category} onChange={e=>setCategory(e.target.value as FilterKey|'all')}><option value="all">All Categories</option>{p.groups.map(g=><option key={g.key} value={g.key}>{g.title}</option>)}</select><button type="button" aria-label="Close tags" onClick={()=>setOpen(false)}><X size={14}/></button></div>
   <div className="tcgb-tag-options" id={id} role="listbox" aria-label="Suggested search tags">
    {grouped.map(([title,items])=><div key={title} role="group" aria-label={title} className="tcgb-tag-category"><div className="tcgb-tag-category-title">{title}</div><div className="tcgb-tag-category-items">{items.map(item=>{const i=ordered.indexOf(item);return <button id={id+'-'+i} key={item.tag.key+':'+item.tag.value} type="button" role="option" aria-selected={active===item} onMouseEnter={()=>setCursor(i)} onPointerDown={e=>e.preventDefault()} onClick={()=>choose(item)}>{item.tag.label}</button>;})}</div></div>)}
    {!ordered.length&&<div className="tcgb-tag-no-results">No matching tags. Your text still searches card names and rules.</div>}
   </div>
   <div className="tcgb-tag-hint">Within a category: any selected tag. Across categories: all selected categories. Try color:amber or keyword:rush.</div>
  </div>}
 </div>;
}

// Selection idle time begins once the selected membership is presented,
// not while a slow table rebuild is still preparing that selection.
export class SelectionPresentation {
 private painted=new Set<string>();
 pending(ids:ReadonlySet<string>):boolean{
  return ids.size!==this.painted.size||[...ids].some(id=>!this.painted.has(id));
 }
 present(ids:ReadonlySet<string>):boolean{
  if(!this.pending(ids))return false;
  this.painted=new Set(ids);
  return true;
 }
}

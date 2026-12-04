// Used only while bot inputs are chosen, before any pilot moves.
// Direction matters for endpoint/tangency semantics. No cache across ticks.
export function createTickVisibility(trace,map,time){
 const rows=new WeakMap();
 return (a,b)=>{
  let row=rows.get(a);if(!row){row=new WeakMap();rows.set(a,row);}
  if(row.has(b))return row.get(b);
  const clear=trace(map,a,b,time);row.set(b,clear);return clear;
 };
}

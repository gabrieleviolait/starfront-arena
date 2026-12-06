// Fixed geometry, same transforms; only the number of GPU submissions changes.
// Position, uniform scale, and three world-space basis vectors (13 floats).
export const INSTANCE_FLOATS=13;
export function createInstanceGroups(count,capacity){
 return Array.from({length:count},()=>({count:0,data:new Float32Array(capacity*INSTANCE_FLOATS)}));
}
export function resetInstanceGroups(groups){for(const group of groups)group.count=0;}
export function appendInstance(group,position,axes,scale){
 const i=group.count*INSTANCE_FLOATS;
 if(i+INSTANCE_FLOATS>group.data.length)throw RangeError('Instance capacity exceeded');
 const a=group.data;
 a[i]=position[0];a[i+1]=position[1];a[i+2]=position[2];a[i+3]=scale;
 a.set(axes.r,i+4);a.set(axes.u,i+7);a.set(axes.f,i+10);group.count++;
}
export function createInstanceBatch(gl,ext,locations,capacity){
 const buffer=gl.createBuffer(),stride=INSTANCE_FLOATS*4;
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,capacity*stride,gl.DYNAMIC_DRAW);
 return {draw(group,vertexCount,first=0,index=null){
  if(!group.count)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,group.data.subarray(0,group.count*INSTANCE_FLOATS));
  try{
   for(let i=0;i<locations.length;i++){
    const a=locations[i];gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===0?4:3,gl.FLOAT,false,stride,[0,16,28,40][i]);ext.vertexAttribDivisorANGLE(a,1);
   }
   if(index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);ext.drawElementsInstancedANGLE(gl.TRIANGLES,vertexCount,gl.UNSIGNED_SHORT,first*2,group.count);}
   else ext.drawArraysInstancedANGLE(gl.TRIANGLES,first,vertexCount,group.count);
  }finally{
   if(index)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
   for(const a of locations){ext.vertexAttribDivisorANGLE(a,0);gl.disableVertexAttribArray(a);}
  }
 }};
}

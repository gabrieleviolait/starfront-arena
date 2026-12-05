import assert from 'node:assert/strict';

// Measured after the permanent fourth skyline and the connection towers:
// 19,906 faces / 39,558 triangles. Keep a small, explicit regression budget
// without removing the new scenery; performance validation is independent.
export const CITY_FACE_BUDGET=21000;
export const CITY_TRIANGLE_BUDGET=42000;
export function assertCityBudget(faces){
 const triangles=faces.reduce((n,f)=>n+f.points.length-2,0);
 assert.ok(faces.length<=CITY_FACE_BUDGET,`city faces: ${faces.length}/${CITY_FACE_BUDGET}`);
 assert.ok(triangles<=CITY_TRIANGLE_BUDGET,`city triangles: ${triangles}/${CITY_TRIANGLE_BUDGET}`);
}

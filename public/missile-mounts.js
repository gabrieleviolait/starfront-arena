// Symmetric hardpoints: [absolute lateral offset, vertical offset, forward offset].
// Local hull coordinates already account for the class's visual scale.
export const MISSILE_MOUNTS=Object.freeze({
 interceptor:[2.15,-.48,-.80],assault:[1.65,-.46,-1.05],
 heavy:[3.82,-.77,1.30],raptor:[2.35,-.52,-.65],
 sentinel:[3.50,-.73,.40],falcon:[1.35,-.43,-1.05],
 renegade:[2.45,-.58,-.70],turtle:[5.55*1.08,-1.05,1.10*1.08]
});
export const missileMounts=ship=>[-1,1].map(side=>({side,local:[side*MISSILE_MOUNTS[ship][0],...MISSILE_MOUNTS[ship].slice(1)]}));

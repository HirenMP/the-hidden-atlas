import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { PlayerMotionSnapshot } from './PlayerModel'

// Original articulated field mannequin. No physics, input, textures or save state.
export function DevelopmentExplorer({motion}: {motion: RefObject<PlayerMotionSnapshot>}) {
  const body = useRef<Group>(null)
  const phase = useRef(0)
  useFrame((_,dt) => {
    const s = motion.current
    if (!body.current || !body.current.parent?.visible || !s) return
    const speed = Math.min(1, s.horizontalSpeed / 4)
    phase.current += Math.min(dt, 0.08) * s.horizontalSpeed * 2.1
    const step = s.grounded ? Math.sin(phase.current) * speed * 0.55 : 0.25
    for (const part of body.current.children) {
      if (part.name === 'leg') part.rotation.x = Math.sign(part.position.x) * step
      if (part.name === 'arm') part.rotation.x = s.isInteracting || s.isInspecting ? 1 : -Math.sign(part.position.x) * step * 0.8
    }
  })
  return <group ref={body} name="DevelopmentExplorerProxy">
    <mesh position={[0,1.11,0]} castShadow receiveShadow>
      <capsuleGeometry args={[0.205,0.27,5,12]}/><meshStandardMaterial color="#997447"/>
    </mesh>
    <mesh position={[0,1.18,0.21]} castShadow>
      <boxGeometry args={[0.36,0.46,0.22]}/><meshStandardMaterial color="#465843"/>
    </mesh>
    <mesh position={[0,1.55,0]} castShadow>
      <sphereGeometry args={[0.15,12,10]}/><meshStandardMaterial color="#956044"/>
    </mesh>
    <mesh position={[0,1.66,0]} castShadow>
      <cylinderGeometry args={[0.14,0.17,0.14,16]}/><meshStandardMaterial color="#b99359"/>
    </mesh>
    <mesh position={[0,1.61,0]} castShadow>
      <cylinderGeometry args={[0.25,0.25,0.025,16]}/><meshStandardMaterial color="#735333"/>
    </mesh>
    {[-1,1].map(side => <group key={side} position={[0.11*side,0.82,0]} name="leg">
      <mesh position={[0,-0.36,0]} castShadow>
        <capsuleGeometry args={[0.095,0.58,4,8]}/><meshStandardMaterial color="#33423e"/>
      </mesh>
      <mesh position={[0,-0.74,-0.045]} castShadow>
        <boxGeometry args={[0.18,0.16,0.28]}/><meshStandardMaterial color="#38271c"/>
      </mesh>
    </group>)}
    {[-1,1].map(side => <group key={side} position={[0.245*side,1.32,0]} name="arm">
      <mesh position={[0,-0.265,0]} castShadow>
        <capsuleGeometry args={[0.073,0.44,4,8]}/><meshStandardMaterial color="#a87d46"/>
      </mesh>
    </group>)}
  </group>
}

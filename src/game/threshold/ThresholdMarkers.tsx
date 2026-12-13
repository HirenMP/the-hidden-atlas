import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BLACKWATER_BASIN_POS_3D, getTerrainHeight3D, RESERVOIR_POS_3D } from '../engine/WorldCoords'
import {
  BLACKWATER_READING_HEIGHT, getThresholdTargets, THRESHOLD_STATIONS, THRESHOLD_STATION_IDS,
} from './thresholdWorld'
import type { ThresholdProgress } from './thresholdProgress'

export default function ThresholdMarkers({ progress, southernTarget }: { progress: ThresholdProgress; southernTarget?: 'catacombs' | 'sanctuary' }) {
  const targets = getThresholdTargets(progress, southernTarget)
  const basin = BLACKWATER_BASIN_POS_3D
  const deckTop = BLACKWATER_READING_HEIGHT

  return (
    <group name="forbidden-threshold-expedition">
      {THRESHOLD_STATION_IDS.map((id) => {
        const { x, z } = THRESHOLD_STATIONS[id].position
        const ground = id === 'blackwater' ? deckTop : getTerrainHeight3D(x, z)
        const marked = id === 'approach' || targets.includes(id)
        return (
          <group key={id} name={`threshold-station-${id}`} position={[x, ground, z]}>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.29, 0.37, 0.52, 6]} />
              <meshStandardMaterial color="#424b43" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.64, 0]} rotation={[0, Math.PI / 4, 0]}>
              <octahedronGeometry args={[0.23, 0]} />
              <meshStandardMaterial
                color={marked ? '#82dfb9' : '#859384'}
                emissive={marked ? '#47b890' : '#325145'} emissiveIntensity={marked ? 1.05 : 0.35}
              />
            </mesh>
            {id === 'threshold' && [-0.17, 0, 0.17].map((offset) => (
              <mesh key={offset} position={[offset, 0.32, -0.28]}>
                <boxGeometry args={[0.04, 0.18, 0.02]} />
                <meshBasicMaterial color="#9fdbbe" />
              </mesh>
            ))}
            {id === 'monolith' && progress.completed && (
              <mesh position={[0, 1.3, 0]}>
                <cylinderGeometry args={[0.06, 0.13, 1.1, 8]} />
                <meshBasicMaterial color="#9ef0d5" transparent opacity={0.75} />
              </mesh>
            )}
          </group>
        )
      })}
      {/* Extend the existing east-west causeway to the dry banks at its own deck height. */}
      <RigidBody type="fixed" colliders={false}>
        {[-1, 1].map((sign) => (
          <group key={sign} position={[basin.x + sign * 7.75, deckTop - 0.18, basin.z]}>
            <CuboidCollider args={[2.15, 0.18, 1.7]} />
            <mesh receiveShadow>
              <boxGeometry args={[4.3, 0.36, 3.4]} />
              <meshStandardMaterial color="#59625a" roughness={0.88} />
            </mesh>
          </group>
        ))}
      </RigidBody>
      <group position={[
        RESERVOIR_POS_3D.x, getTerrainHeight3D(RESERVOIR_POS_3D.x, RESERVOIR_POS_3D.z + 7) + 0.1,
        RESERVOIR_POS_3D.z + 7,
      ]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.25, 4]} />
          <meshBasicMaterial color="#6adfc2" transparent opacity={0.82} />
        </mesh>
      </group>
    </group>
  )
}

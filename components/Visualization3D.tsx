import React, { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage, Grid, Environment } from '@react-three/drei';
import { CabinetrySpecs, Cabinet } from '../types';
import * as THREE from 'three';

interface Visualization3DProps {
  specs: CabinetrySpecs;
}

// Reusable Panel Component for "Exploded View"
const Panel = ({ position, args, color = "#f1f5f9", label }: any) => {
    return (
        <group position={position}>
             <mesh castShadow receiveShadow>
                <boxGeometry args={args} />
                <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
            </mesh>
            <lineSegments>
                <edgesGeometry args={[new THREE.BoxGeometry(...args)]} />
                <lineBasicMaterial color="#94a3b8" linewidth={1} />
            </lineSegments>
        </group>
    )
}

const CabinetAssembly: React.FC<{ cabinet: Cabinet; offset: number; explode: number }> = ({ cabinet, offset, explode }) => {
  // Convert mm to meters for 3D scale (1 unit = 1 meter)
  const W = cabinet.dimensions.width / 1000;
  const H = cabinet.dimensions.height / 1000;
  const D = cabinet.dimensions.depth / 1000;
  const THICK = 0.018; // 18mm thickness

  // Explode vector multipliers
  const expX = explode * 0.2;
  const expY = explode * 0.2;

  return (
    <group position={[offset + (W/2), H / 2, 0]}>
      
      {/* Left Panel */}
      <Panel 
        position={[-(W/2) + (THICK/2) - expX, 0, 0]} 
        args={[THICK, H, D]} 
        color="#e2e8f0" 
      />

      {/* Right Panel */}
      <Panel 
        position={[(W/2) - (THICK/2) + expX, 0, 0]} 
        args={[THICK, H, D]} 
        color="#e2e8f0" 
      />

      {/* Bottom Panel (Deck) - Sits between sides, above kick */}
      <Panel 
        position={[0, -(H/2) + 0.1 + (THICK/2) - expY, 0]} 
        args={[W - (THICK*2), THICK, D]} 
        color="#cbd5e1" 
      />

      {/* Top Panel (Rail or Solid) */}
      <Panel 
        position={[0, (H/2) - (THICK/2) + expY, 0]} 
        args={[W - (THICK*2), THICK, D]} 
        color="#cbd5e1" 
      />

      {/* Back Panel (Inset 18mm) */}
      <Panel 
        position={[0, 0, -(D/2) + (THICK/2) - (explode * 0.1)]} 
        args={[W - (THICK*2), H - 0.1, THICK]} 
        color="#94a3b8" 
      />

      {/* Kickplate (Recessed) */}
      <Panel 
        position={[0, -(H/2) + 0.05, (D/2) - 0.05]} 
        args={[W, 0.1, THICK]} 
        color="#0f172a" 
      />

      {/* Floating Label */}
      <group position={[0, H/2 + 0.2, 0]}>
         <mesh>
             <sphereGeometry args={[0.04]} />
             <meshBasicMaterial color="#f97316" />
         </mesh>
      </group>
    </group>
  );
};

const Visualization3D: React.FC<Visualization3DProps> = ({ specs }) => {
  let currentOffset = 0;
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [testSpecs, setTestSpecs] = useState<CabinetrySpecs | null>(null);

  // Initialize with props, but allow internal override for testing
  const activeSpecs = testSpecs || specs;
  const isEmpty = activeSpecs.cabinets.length === 0;

  const loadTestCabinet = () => {
      setTestSpecs({
          project_meta: { client_name: "TEST_UNIT", scaling_method: "Manual", unit_system: "mm" },
          alerts: [],
          bill_of_materials_summary: { total_sheets_18mm: 1, hardware_cost_estimate: 50 },
          cabinets: [
              {
                  id: "test_001",
                  name: "Std Base 600",
                  type: "base_unit",
                  dimensions: { width: 600, height: 870, depth: 580 },
                  inference_note: "Test Unit",
                  position: { x:0, y:0, z:0 },
                  components: []
              },
              {
                id: "test_002",
                name: "Wide Base 900",
                type: "base_unit",
                dimensions: { width: 900, height: 870, depth: 580 },
                inference_note: "Test Unit",
                position: { x:0, y:0, z:0 },
                components: []
            }
          ]
      });
  };

  return (
    <div className="w-full h-full bg-slate-950 relative overflow-hidden flex flex-col">
      {/* HUD Controls */}
      <div className="absolute top-4 left-4 z-10 space-y-2">
        <div className="bg-slate-900/90 backdrop-blur p-4 rounded-lg border border-slate-700 shadow-xl w-64">
            <h3 className="text-white font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-orange animate-pulse"></span>
                Engineering View
            </h3>
            
            <div className="mt-4 space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                    <span>Assembly</span>
                    <span>Exploded</span>
                </div>
                <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.01" 
                    value={explodeFactor} 
                    onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-orange"
                />
            </div>
        </div>

        {/* Empty State / Test Bench */}
        {isEmpty && (
            <div className="bg-slate-900/90 backdrop-blur p-4 rounded-lg border border-brand-blue/30 shadow-xl w-64">
                <p className="text-xs text-slate-400 mb-3">No cabinets loaded from chat.</p>
                <button 
                    onClick={loadTestCabinet}
                    className="w-full py-2 bg-brand-blue hover:bg-blue-600 text-white text-xs font-bold rounded transition-colors flex items-center justify-center gap-2"
                >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                    Load Test Bench Units
                </button>
            </div>
        )}
      </div>

      <Canvas shadows camera={{ position: [3, 2, 5], fov: 45 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <Stage environment="city" intensity={0.5} adjustCamera={false}>
            {activeSpecs.cabinets.map((cab, index) => {
              const render = <CabinetAssembly key={cab.id} cabinet={cab} offset={currentOffset} explode={explodeFactor} />;
              currentOffset += (cab.dimensions.width / 1000) + 0.1; // 100mm gap
              return render;
            })}
          </Stage>
          <Grid 
            renderOrder={-1} 
            position={[0, 0, 0]} 
            infiniteGrid 
            cellSize={0.5} 
            sectionSize={1} 
            fadeDistance={20} 
            sectionColor="#0ea5e9" 
            cellColor="#1e293b"
          />
          <Environment preset="warehouse" />
        </Suspense>
        <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 1.8} />
      </Canvas>
    </div>
  );
};

export default Visualization3D;

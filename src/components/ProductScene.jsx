import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import AnimatedModel from './AnimatedModel'
import ErrorBoundary from './ErrorBoundary'
import LoadingState from './LoadingState'
import qrPreviewImg from '../../qr_image.jpeg'

function hasWebGLSupport() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    )
  } catch {
    return false
  }
}

function SceneFallback() {
  return (
    <div className="lustre-scene-fallback">
      <div className="lustre-scene-fallback-card">
        <img src={qrPreviewImg} alt="Lustre smart QR stand" />
        <div>
          <h2>Lustre Smart QR Stand</h2>
          <p>One scan. Everything connected.</p>
        </div>
      </div>
    </div>
  )
}

function CameraAim() {
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
  }, [camera])

  return null
}

function Studio() {
  return (
    <>
      <ambientLight intensity={1.0} />
      <hemisphereLight args={['#fffdf8', '#ded8cf', 0.6]} />
      <directionalLight
        castShadow
        position={[-3.5, 5, 6]}
        intensity={2.0}
        color="#fffaf1"
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[4, 2, -3]} intensity={0.4} color="#f0eee8" />
      <mesh receiveShadow position={[0, -2.35, -0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <shadowMaterial transparent opacity={0.1} />
      </mesh>
    </>
  )
}

export default function ProductScene() {
  const webglOk = useMemo(() => hasWebGLSupport(), [])
  const [canvasReady, setCanvasReady] = useState(false)

  if (!webglOk) {
    return <SceneFallback />
  }

  return (
    <ErrorBoundary fallback={<SceneFallback />}>
      <div className="product-scene" aria-label="3D QR sunboard stand">
        {!canvasReady && (
          <div className="lustre-canvas-loading">
            <LoadingState message="Loading 3D preview..." fullScreen={false} />
          </div>
        )}
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{
            position: [1.8, 0.5, 9.5],
            fov: 32,
            near: 0.1,
            far: 100,
          }}
          gl={{ antialias: true, alpha: true }}
          onCreated={() => setCanvasReady(true)}
        >
          <color attach="background" args={['#d2d2d7']} />
          <CameraAim />
          <Studio />

          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Environment preset="studio" resolution={1024}>
                <group>
                  <mesh position={[0, 8, 4]} rotation={[Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[10, 5]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[-4, 2, 6]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[1, 15]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[4, 2, 6]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[1, 15]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0, -3, 5]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[10, 0.5]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0, 0, 15]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[20, 20]} />
                    <meshBasicMaterial color="#050505" />
                  </mesh>
                </group>
              </Environment>
            </Suspense>
          </ErrorBoundary>

          <Suspense fallback={null}>
            <AnimatedModel />
          </Suspense>
        </Canvas>
      </div>
    </ErrorBoundary>
  )
}

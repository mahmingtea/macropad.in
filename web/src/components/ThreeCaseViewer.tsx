import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw, Compass, Maximize2, Minimize2 } from 'lucide-react';
import {
  CASE_PARTS,
  KEYCAP_EXPLODE_DIR,
  KEYCAP_FILE,
  KEYCAP_SLOTS,
  KeycapSlot,
  PartDefinition,
} from '../config/caseModels';

export type { PartDefinition };

interface ThreeCaseViewerProps {
  explodeProgress: number; // 0.0 to 1.0
  caseColor: string;
  knobColor: string;
  accentColor: string;
  modeKeyColor?: string;
  matrixKeyColor?: string;
  focusedPartId: string | null;
  onSelectPart?: (partId: string) => void;
  isWireframe?: boolean;
  showKeycaps?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const ThreeCaseViewer: React.FC<ThreeCaseViewerProps> = ({
  explodeProgress,
  caseColor,
  knobColor,
  accentColor,
  modeKeyColor,
  matrixKeyColor,
  focusedPartId,
  isWireframe = false,
  showKeycaps = true,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const partMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const keycapMeshesRef = useRef<{ mesh: THREE.Mesh; slot: KeycapSlot }[]>([]);
  const keycapGeometryRef = useRef<THREE.BufferGeometry | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedCount, setLoadedCount] = useState(0);
  const totalStlFiles = CASE_PARTS.length + 1;

  // Initialize Three.js scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || Math.min(window.innerWidth - 32, 600);
    const height = container.clientHeight || (width < 640 ? 320 : 500);
    const isMobile = width < 640;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera with mobile-optimized FOV and framing
    const fov = isMobile ? 48 : 40;
    const camera = new THREE.PerspectiveCamera(fov, width / height, 1, 1000);
    if (isMobile) {
      camera.position.set(130, 110, 155);
    } else {
      camera.position.set(110, 95, 130);
    }
    cameraRef.current = camera;

    // Renderer with antialiasing
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // OrbitControls with full touch support
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 400;
    controls.minDistance = 35;
    controls.target.set(0, 0, 0);
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controlsRef.current = controls;

    // Double-tap gesture on mobile to reset view
    let lastTap = 0;
    const handleTouchEnd = () => {
      const now = Date.now();
      if (now - lastTap < 300) {
        controls.target.set(0, 5, 0);
        const curMobile = (containerRef.current?.clientWidth || window.innerWidth) < 640;
        if (curMobile) {
          camera.position.set(130, 110, 155);
        } else {
          camera.position.set(110, 95, 130);
        }
        controls.update();
      }
      lastTap = now;
    };
    container.addEventListener('touchend', handleTouchEnd);

    // Lighting setup for hardware studio feel
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 2.4);
    dirLight1.position.set(80, 120, 90);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    dirLight1.shadow.camera.left = -110;
    dirLight1.shadow.camera.right = 110;
    dirLight1.shadow.camera.top = 110;
    dirLight1.shadow.camera.bottom = -110;
    dirLight1.shadow.camera.near = 10;
    dirLight1.shadow.camera.far = 360;
    dirLight1.shadow.camera.updateProjectionMatrix();
    dirLight1.shadow.bias = -0.0008;
    scene.add(dirLight1);

    const fillLight = new THREE.DirectionalLight(0x88b5dd, 1.0);
    fillLight.position.set(-80, 60, -70);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff0dd, 0.8);
    rimLight.position.set(0, -50, -80);
    scene.add(rimLight);

    // Subtle floor shadow plane
    const shadowPlaneGeo = new THREE.PlaneGeometry(300, 300);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -12.4;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Subtle grid guide
    const grid = new THREE.GridHelper(240, 24, 0x556677, 0x8899aa);
    grid.position.y = -12.5;
    const gridMat = grid.material as THREE.Material;
    gridMat.opacity = 0.15;
    gridMat.transparent = true;
    scene.add(grid);

    // Root Group rotated so CAD Z-down becomes Three.js Y-up
    const rootGroup = new THREE.Group();
    rootGroup.rotation.x = Math.PI / 2;
    rootGroup.position.set(-26.7, 12.2, -9.5);
    scene.add(rootGroup);
    rootGroupRef.current = rootGroup;

    // Load STL files
    const loader = new STLLoader();
    let loaded = 0;
    let isDisposed = false;

    CASE_PARTS.forEach((part) => {
      loader.load(
        part.file,
        (geometry) => {
          if (isDisposed) {
            geometry.dispose();
            return;
          }
          geometry.computeVertexNormals();

          let material: THREE.Material;
          if (part.colorType === 'diffuser') {
            material = new THREE.MeshPhysicalMaterial({
              color: 0xf8fafc,
              roughness: 0.35,
              metalness: 0.05,
              transmission: 0.75,
              transparent: true,
              opacity: 0.85,
              thickness: 2.0,
              emissive: 0xffffff,
              emissiveIntensity: 0.12,
            });
          } else if (part.colorType === 'knob') {
            material = new THREE.MeshStandardMaterial({
              color: new THREE.Color(knobColor),
              roughness: 0.42,
              metalness: 0.15,
            });
          } else if (part.colorType === 'accent') {
            material = new THREE.MeshStandardMaterial({
              color: new THREE.Color(accentColor),
              roughness: 0.4,
              metalness: 0.2,
            });
          } else {
            material = new THREE.MeshStandardMaterial({
              color: new THREE.Color(caseColor),
              roughness: 0.5,
              metalness: 0.15,
            });
          }

          const mesh = new THREE.Mesh(geometry, material);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.name = part.id;
          mesh.position.set(part.baseOffset[0], part.baseOffset[1], part.baseOffset[2]);

          rootGroup.add(mesh);
          partMeshesRef.current.set(part.id, mesh);

          loaded++;
          setLoadedCount(loaded);
          if (loaded >= totalStlFiles) {
            setIsLoading(false);
          }
        },
        undefined,
        (err) => {
          if (isDisposed) return;
          console.error(`Failed to load STL: ${part.file}`, err);
          setLoadError(`Failed loading ${part.name}`);
        },
      );
    });

    // Load 1U Keycap STL once and instance across all 10 MX switch positions
    loader.load(
      KEYCAP_FILE,
      (geometry) => {
        if (isDisposed) {
          geometry.dispose();
          return;
        }
        // Keycap STL is designed right-side-up (Z: 0..9.3) while enclosure STLs have -Z facing up
        geometry.translate(-9.15, -9.15, 0);
        geometry.rotateX(Math.PI);
        geometry.computeVertexNormals();
        keycapGeometryRef.current = geometry;

        KEYCAP_SLOTS.forEach((slot) => {
          const keyColor = slot.isMode
            ? (modeKeyColor ?? accentColor)
            : (matrixKeyColor ?? knobColor);
          const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(keyColor),
            roughness: 0.42,
            metalness: 0.15,
          });
          const mesh = new THREE.Mesh(geometry, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.name = `keycap-${slot.id}`;
          mesh.position.set(slot.x, slot.y, slot.z);

          rootGroup.add(mesh);
          keycapMeshesRef.current.push({ mesh, slot });
        });

        loaded++;
        setLoadedCount(loaded);
        if (loaded >= totalStlFiles) {
          setIsLoading(false);
        }
      },
      undefined,
      (err) => {
        if (isDisposed) return;
        console.error(`Failed to load STL: ${KEYCAP_FILE}`, err);
        loaded++;
        setLoadedCount(loaded);
        if (loaded >= totalStlFiles) {
          setIsLoading(false);
        }
      },
    );

    // Animation render loop
    let reqId: number;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(reqId);
      resizeObserver.disconnect();
      container.removeEventListener('touchend', handleTouchEnd);
      controls.dispose();
      partMeshesRef.current.forEach((mesh) => {
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      });
      partMeshesRef.current.clear();
      keycapMeshesRef.current.forEach(({ mesh }) => {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      });
      keycapMeshesRef.current = [];
      if (keycapGeometryRef.current) {
        keycapGeometryRef.current.dispose();
        keycapGeometryRef.current = null;
      }
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) {
        grid.material.forEach((m) => m.dispose());
      } else {
        grid.material.dispose();
      }
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []); // Run once on mount

  // Update exploded translation vectors smoothly whenever explodeProgress changes
  useEffect(() => {
    partMeshesRef.current.forEach((mesh, id) => {
      const part = CASE_PARTS.find((p) => p.id === id);
      if (!part) return;

      const [baseX, baseY, baseZ] = part.baseOffset;
      const [expX, expY, expZ] = part.explodeDir;

      mesh.position.set(
        baseX + expX * explodeProgress,
        baseY + expY * explodeProgress,
        baseZ + expZ * explodeProgress,
      );
    });

    const [kExpX, kExpY, kExpZ] = KEYCAP_EXPLODE_DIR;
    keycapMeshesRef.current.forEach(({ mesh, slot }) => {
      mesh.position.set(
        slot.x + kExpX * explodeProgress,
        slot.y + kExpY * explodeProgress,
        slot.z + kExpZ * explodeProgress,
      );
    });
  }, [explodeProgress]);

  // Update materials, colors, wireframe, and solo part visibility
  useEffect(() => {
    partMeshesRef.current.forEach((mesh, id) => {
      const part = CASE_PARTS.find((p) => p.id === id);
      if (!part) return;

      const isVisible = !focusedPartId || focusedPartId === id;
      mesh.visible = isVisible;
      const mat = mesh.material as THREE.MeshStandardMaterial;

      mat.wireframe = isWireframe;

      if (part.colorType === 'diffuser') {
        const diffMat = mat as THREE.MeshPhysicalMaterial;
        diffMat.opacity = 0.88;
        diffMat.emissiveIntensity = isVisible ? 0.22 : 0.05;
      } else {
        let baseHex = caseColor;
        if (part.colorType === 'knob') baseHex = knobColor;
        if (part.colorType === 'accent') baseHex = accentColor;

        mat.color.set(baseHex);
        mat.transparent = false;
        mat.opacity = 1.0;
      }
      mat.needsUpdate = true;
    });

    const areKeycapsVisible =
      focusedPartId === 'keycaps' || (!focusedPartId && showKeycaps);
    keycapMeshesRef.current.forEach(({ mesh, slot }) => {
      mesh.visible = areKeycapsVisible;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.wireframe = isWireframe;
      mat.color.set(
        slot.isMode ? (modeKeyColor ?? accentColor) : (matrixKeyColor ?? knobColor),
      );
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.needsUpdate = true;
    });
  }, [
    caseColor,
    knobColor,
    accentColor,
    modeKeyColor,
    matrixKeyColor,
    focusedPartId,
    isWireframe,
    showKeycaps,
  ]);

  // View Presets with responsive framing
  const setCameraView = useCallback((preset: 'iso' | 'top' | 'front' | 'side') => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const container = containerRef.current;
    if (!camera || !controls) return;

    const isMobile = (container?.clientWidth || window.innerWidth) < 640;

    controls.target.set(0, 5, 0);
    if (preset === 'iso') {
      if (isMobile) {
        camera.position.set(130, 110, 155);
      } else {
        camera.position.set(110, 95, 130);
      }
    } else if (preset === 'top') {
      camera.position.set(0, isMobile ? 185 : 160, 0.1);
    } else if (preset === 'front') {
      camera.position.set(0, 15, isMobile ? 190 : 165);
    } else if (preset === 'side') {
      camera.position.set(isMobile ? 190 : 165, 20, 0);
    }
    controls.update();
  }, []);

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  return (
    <div className="three-viewer-wrapper">
      {/* Three.js canvas container */}
      <div ref={containerRef} className="three-viewer-canvas-host" style={{ touchAction: 'none' }} />

      {/* Loading overlay */}
      {isLoading && (
        <div className="three-viewer-loading-overlay">
          <div className="three-viewer-spinner" />
          <div className="three-viewer-loading-text">
            <span>Loading 3D Case Models...</span>
            <span style={{ fontSize: '11px', opacity: 0.7 }}>
              {loadedCount} / {totalStlFiles} STLs Ready
            </span>
          </div>
        </div>
      )}

      {/* Load error banner */}
      {loadError && (
        <div className="three-viewer-error-banner">
          <span>{loadError}</span>
        </div>
      )}

      {/* Top Floating Controls Overlay: Camera Presets & Fullscreen */}
      <div className="three-viewer-controls-overlay">
        <div className="three-viewer-preset-group">
          <button
            type="button"
            className="three-viewer-btn"
            onClick={() => setCameraView('iso')}
            title="Isometric 3D View"
          >
            <Compass size={13} />
            <span className="preset-label-desktop">Isometric</span>
            <span className="preset-label-mobile">Iso</span>
          </button>
          <button
            type="button"
            className="three-viewer-btn"
            onClick={() => setCameraView('top')}
            title="Top-Down Plan View"
          >
            <span>Top</span>
          </button>
          <button
            type="button"
            className="three-viewer-btn"
            onClick={() => setCameraView('front')}
            title="Front Typing Profile"
          >
            <span>Front</span>
          </button>
          <button
            type="button"
            className="three-viewer-btn"
            onClick={() => setCameraView('side')}
            title="Side Ergonomic Slope"
          >
            <span>Side</span>
          </button>
          <button
            type="button"
            className="three-viewer-btn icon-only"
            onClick={() => setCameraView('iso')}
            title="Reset Camera Orientation"
          >
            <RotateCw size={13} />
          </button>
        </div>

        {/* Fullscreen Expand/Collapse Button */}
        {onToggleFullscreen && (
          <div className="three-viewer-actions-group">
            <button
              type="button"
              className="three-viewer-action-pill"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Expand 3D View to Fullscreen'}
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              <span>{isFullscreen ? 'Exit' : 'Full'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Touch-Friendly Gesture Hint */}
      <div className="three-viewer-hint">
        {isTouchDevice ? (
          <>
            <span className="hint-desktop">Drag 1 finger to rotate • Pinch to zoom • Double-tap to reset</span>
            <span className="hint-mobile">Drag to rotate • Pinch to zoom</span>
          </>
        ) : (
          <span>Click + Drag to rotate • Scroll to zoom • Shift + Drag to pan</span>
        )}
      </div>
    </div>
  );
};

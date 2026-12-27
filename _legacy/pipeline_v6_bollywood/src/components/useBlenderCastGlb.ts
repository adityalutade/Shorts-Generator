import { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfCache = new Map<string, Promise<GLTF>>();

function loadCachedGltf(staticPath: string): Promise<GLTF> {
  const existing = gltfCache.get(staticPath);
  if (existing) return existing;
  const loader = new GLTFLoader();
  const url = staticFile(staticPath);
  const p = new Promise<GLTF>((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
  gltfCache.set(staticPath, p);
  return p;
}

/**
 * Loads a Blender-sculpted GLB from public/models/ with Remotion delayRender protection,
 * clones the scene graph for independent per-frame pose/blink manipulation,
 * and optimizes ANGLE/SwiftShader transparent materials.
 */
export function useBlenderCastGlb(
  staticPath: string,
  configure?: (root: THREE.Object3D) => void,
): THREE.Group | null {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [handle] = useState(() => delayRender(`Loading ${staticPath}`));

  useEffect(() => {
    let alive = true;
    loadCachedGltf(staticPath)
      .then((loaded) => {
        if (!alive) return;
        setGltf(loaded);
        continueRender(handle);
      })
      .catch((err) => {
        console.error(`Failed to load GLB ${staticPath}:`, err);
        continueRender(handle);
      });
    return () => {
      alive = false;
    };
  }, [staticPath, handle]);

  return useMemo(() => {
    if (!gltf) return null;
    const cloned = gltf.scene.clone(true) as THREE.Group;
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const nextMats = mats.map((m) => m.clone());
          mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
        }
      }
    });
    if (configure) configure(cloned);
    return cloned;
  }, [gltf, configure]);
}

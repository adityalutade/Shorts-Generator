import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Generates an interactive PMREM studio softbox environment map so glass,
 * brushed steel, leather, and citrus clearcoats get authentic Pixar-style
 * specular highlights and rim reflections inside ANGLE / Three.js.
 */
export const StudioEnv3D: React.FC<{ intensity?: number }> = ({ intensity = 1.0 }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.035);
    scene.environment = rt.texture;
    // @ts-ignore environmentIntensity exists in Three >=0.163
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);

  return null;
};

import * as THREE from 'three';

/**
 * Builds a high-contrast luxury monochrome studio softbox environment map via PMREM.
 * Metals derive nearly all their realism from the geometry of light cards they reflect:
 * crisp long white overhead strips + deep obsidian void walls produce unmistakable
 * liquid-chrome specular ribbons without neon tints or clutter.
 */
export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x020203);

  const addPanel = ({
    width,
    height,
    position,
    lookAt = [0, 0, 0],
    color = 0xffffff,
    intensity = 1,
    soft = false,
  }) => {
    const geo = new THREE.PlaneGeometry(width, height);
    let mat;

    if (soft) {
      // Feathered studio diffuser gradient card for silky rolloff highlights
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.55, 'rgba(240,242,248,0.88)');
      grad.addColorStop(0.84, 'rgba(195,200,212,0.28)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      mat = new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
        toneMapped: false,
      });
    } else {
      mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
        toneMapped: false,
      });
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // 1. Overhead long architectural blade softbox (signature chrome ribbon highlight)
  addPanel({
    width: 24,
    height: 2.8,
    position: [0, 12.5, 2.5],
    lookAt: [0, 0, 0],
    color: 0xffffff,
    intensity: 4.8,
  });

  // Secondary parallel hairline ceiling strip
  addPanel({
    width: 18,
    height: 0.75,
    position: [2.2, 11.5, -5.0],
    lookAt: [0, 0, 0],
    color: 0xf4f6fb,
    intensity: 3.4,
  });

  // 2. Hero left vertical key softbox (sculpts black chrome left edge)
  addPanel({
    width: 3.2,
    height: 15,
    position: [-12.5, 2.2, 6.2],
    lookAt: [0, 0, 0],
    color: 0xffffff,
    intensity: 4.2,
    soft: true,
  });

  // 3. Sharp right rim strip (separates silhouette from pitch-black background)
  addPanel({
    width: 1.6,
    height: 18,
    position: [13.2, 1.0, -3.6],
    lookAt: [0, 0, 0],
    color: 0xeef1f7,
    intensity: 4.4,
  });

  // 4. Broad cool-neutral low-intensity fill card (keeps dark chrome readable, not dead)
  addPanel({
    width: 13,
    height: 9,
    position: [11.5, -2.5, 9.5],
    lookAt: [0, 0, 0],
    color: 0xc8ceda,
    intensity: 0.95,
    soft: true,
  });

  // 5. Rear razor-thin crown backlight strip (halo contour along top shoulders)
  addPanel({
    width: 22,
    height: 1.2,
    position: [0, 6.8, -13.5],
    lookAt: [0, 0, 0],
    color: 0xffffff,
    intensity: 5.2,
  });

  // 6. Soft bottom bounce reflection (gives underside curves gentle studio grounding)
  addPanel({
    width: 18,
    height: 10,
    position: [0, -11.0, 2.0],
    lookAt: [0, 0, 0],
    color: 0xb0b6c2,
    intensity: 0.65,
    soft: true,
  });

  // 7. Diagonal accent blade for sweeping highlights on twisted flanks
  addPanel({
    width: 2.2,
    height: 14,
    position: [-7.5, 6.5, -10.5],
    lookAt: [0, 0, 0],
    color: 0xf6f8fc,
    intensity: 3.1,
  });

  // Slight front soft catchlight dot above camera axis
  addPanel({
    width: 6.5,
    height: 1.35,
    position: [0.5, 3.8, 13.5],
    lookAt: [0, 0, 0],
    color: 0xffffff,
    intensity: 2.6,
    soft: true,
  });

  const envRT = pmrem.fromScene(envScene, 0.025);
  pmrem.dispose();

  // Dispose temporary studio card resources
  envScene.traverse((child) => {
    if (child.isMesh) {
      child.geometry.dispose();
      if (child.material.map) child.material.map.dispose();
      child.material.dispose();
    }
  });

  return envRT;
}


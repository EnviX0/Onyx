"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WORLD_MAP_PATH } from "./world-map-path";
import styles from "./spinning-globe.module.css";

const ROUTES: [number, number, number, number][] = [
  [40, -74, 51, -0],
  [35, 139, 1, 103],
  [-33, 151, 25, 55],
];

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildMapTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 1000, canvas.height / 500);
  ctx.fillStyle = "#e8e8e8";
  const path = new Path2D(WORLD_MAP_PATH);
  ctx.fill(path);
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildArcCurve(from: THREE.Vector3, to: THREE.Vector3, radius: number): THREE.QuadraticBezierCurve3 {
  const mid = from.clone().add(to).multiplyScalar(0.5);
  mid.normalize().multiplyScalar(radius * 1.35);
  return new THREE.QuadraticBezierCurve3(from, mid, to);
}

export function SpinningGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const radius = 1;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.15, 3.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = 0.18;
    scene.add(globeGroup);

    const sphereGeo = new THREE.SphereGeometry(radius, 64, 64);
    const texture = buildMapTexture();
    const material = new THREE.MeshPhongMaterial({ map: texture, shininess: 4, specular: 0x222222 });
    const sphere = new THREE.Mesh(sphereGeo, material);
    globeGroup.add(sphere);

    const wireframe = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(radius * 1.001, 24, 16)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06 })
    );
    globeGroup.add(wireframe);

    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(0xffffff) } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.55 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);
          gl_FragColor = vec4(glowColor, clamp(intensity, 0.0, 1.0) * 0.18);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const glowMesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.06, 64, 64), glowMaterial);
    scene.add(glowMesh);

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-2.5, 1.5, 2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 0.3);
    rim.position.set(2, -1, -2);
    scene.add(rim);

    const planeMeshes: THREE.Mesh[] = [];
    const arcCurves: THREE.QuadraticBezierCurve3[] = [];
    const planeSpeeds: number[] = [];
    let planeProgress: number[] = [];

    ROUTES.forEach(([lat1, lon1, lat2, lon2], i) => {
      const from = latLonToVector3(lat1, lon1, radius);
      const to = latLonToVector3(lat2, lon2, radius);
      const curve = buildArcCurve(from, to, radius);
      arcCurves.push(curve);
      planeProgress.push([0.05, 0.4, 0.7][i]);
      planeSpeeds.push(0.06 + i * 0.015);

      const points = curve.getPoints(64);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      const line = new THREE.Line(lineGeo, lineMat);
      globeGroup.add(line);

      const planeGeo = new THREE.SphereGeometry(0.018, 12, 12);
      const planeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const plane = new THREE.Mesh(planeGeo, planeMat);
      globeGroup.add(plane);
      planeMeshes.push(plane);
    });

    function resize() {
      if (!container) return;
      const size = container.clientWidth;
      renderer.setSize(size, size);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let lastT = performance.now();

    function frame(t: number) {
      const dt = Math.min((t - lastT) / 1000, 0.05);
      lastT = t;
      if (!reduceMotion) {
        globeGroup.rotation.y += dt * 0.18;
        planeProgress = planeProgress.map((p, i) => {
          const next = p + dt * planeSpeeds[i];
          return next > 1 ? 0 : next;
        });
        planeMeshes.forEach((mesh, i) => {
          const pos = arcCurves[i].getPoint(planeProgress[i]);
          mesh.position.copy(pos);
        });
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      renderer.dispose();
      sphereGeo.dispose();
      material.dispose();
      texture.dispose();
      glowMesh.geometry.dispose();
      glowMaterial.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={containerRef} className={styles.scene} aria-hidden="true" />;
}

"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface GeoMarker {
  name: string;
  lat: number;
  lon: number;
}

const REGIONAL_MARKERS: GeoMarker[] = [
  { name: "Hindi (Delhi)", lat: 28.61, lon: 77.2 },
  { name: "Bhojpuri (Bihar/UP)", lat: 25.31, lon: 82.97 },
  { name: "Tamil (Chennai)", lat: 13.08, lon: 80.27 },
  { name: "Bengali (Kolkata)", lat: 22.57, lon: 88.36 },
  { name: "Telugu (Hyderabad)", lat: 17.38, lon: 78.48 },
  { name: "Marathi (Mumbai)", lat: 19.07, lon: 72.87 },
  { name: "Gujarati (Ahmedabad)", lat: 23.02, lon: 72.57 },
  { name: "Arabic (Riyadh)", lat: 24.71, lon: 46.67 },
  { name: "Swahili (Nairobi)", lat: -1.29, lon: 36.82 },
  { name: "Portuguese (Brazil)", lat: -23.55, lon: -46.63 },
  { name: "French (Paris)", lat: 48.85, lon: 2.35 },
  { name: "Mandarin (Shanghai)", lat: 31.23, lon: 121.47 },
];

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export function LanguageGlobe() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const prefersReducedMotion = mediaQuery.matches;

    // Dimensions
    const size = Math.min(container.clientWidth || 360, 400);

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    camera.position.z = 4.8;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Globe Group
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const radius = 1.6;

    // 1. Wireframe Sphere
    const sphereGeometry = new THREE.SphereGeometry(radius, 28, 28);
    const sphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x52b788,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    globeGroup.add(sphereMesh);

    // Inner core glow sphere
    const coreGeometry = new THREE.SphereGeometry(radius * 0.98, 24, 24);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0x0d1a0f,
      transparent: true,
      opacity: 0.85,
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    globeGroup.add(coreMesh);

    // 2. Glowing Dot Markers
    const dotMeshes: THREE.Mesh[] = [];
    const dotGeometry = new THREE.SphereGeometry(0.045, 12, 12);
    const dotMaterial = new THREE.MeshStandardMaterial({
      color: 0x52b788,
      emissive: 0x52b788,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    });

    const markerPositions: THREE.Vector3[] = [];

    REGIONAL_MARKERS.forEach((marker) => {
      const position = latLonToVector3(marker.lat, marker.lon, radius);
      markerPositions.push(position);

      const dotMesh = new THREE.Mesh(dotGeometry, dotMaterial.clone());
      dotMesh.position.copy(position);
      globeGroup.add(dotMesh);
      dotMeshes.push(dotMesh);
    });

    // 3. Arcs connecting central Delhi node to other regional markers
    const centralHubPos = markerPositions[0]; // Delhi
    const arcLines: THREE.Line[] = [];
    const pointsPerArc = 40;

    markerPositions.slice(1).forEach((targetPos) => {
      // Calculate elevated midpoint for bezier curve
      const midPoint = new THREE.Vector3()
        .addVectors(centralHubPos, targetPos)
        .multiplyScalar(0.5);
      const elevation = midPoint.length() + 0.35;
      midPoint.normalize().multiplyScalar(elevation);

      const curve = new THREE.QuadraticBezierCurve3(centralHubPos, midPoint, targetPos);
      const curvePoints = curve.getPoints(pointsPerArc);

      const arcGeometry = new THREE.BufferGeometry().setFromPoints(curvePoints);
      const arcMaterial = new THREE.LineBasicMaterial({
        color: 0xc9a84c,
        transparent: true,
        opacity: 0.6,
      });

      const line = new THREE.Line(arcGeometry, arcMaterial);
      globeGroup.add(line);
      arcLines.push(line);
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x52b788, 1.5);
    dirLight.position.set(3, 4, 3);
    scene.add(dirLight);

    // Initial globe orientation to highlight South Asia
    globeGroup.rotation.y = -1.2;
    globeGroup.rotation.x = 0.3;

    // Animation loop
    const clock = new THREE.Clock();
    let animationFrameId: number;

    const animate = () => {
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
        return;
      }

      const elapsed = clock.getElapsedTime();

      // Slow Y rotation
      globeGroup.rotation.y += 0.0035;

      // Pulse dots scale
      dotMeshes.forEach((mesh, index) => {
        const pulse = 1 + Math.sin(elapsed * 3 + index * 0.7) * 0.25;
        mesh.scale.set(pulse, pulse, pulse);
      });

      // Animated drawing effect on arcs
      const progress = (Math.sin(elapsed * 1.5) + 1) / 2;
      const drawCount = Math.floor(progress * pointsPerArc);
      arcLines.forEach((line) => {
        line.geometry.setDrawRange(0, Math.max(2, drawCount));
      });

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    // Resize handling
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const newWidth = Math.min(entry.contentRect.width || 360, 400);
        if (newWidth > 0) {
          renderer.setSize(newWidth, newWidth);
          if (prefersReducedMotion) {
            renderer.render(scene, camera);
          }
        }
      }
    });

    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sphereGeometry.dispose();
      sphereMaterial.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      dotGeometry.dispose();
      dotMaterial.dispose();
      arcLines.forEach((l) => {
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative flex items-center justify-center w-full max-w-[400px] h-[320px] sm:h-[400px] mx-auto">
      <div ref={mountRef} className="w-full h-full flex items-center justify-center" />
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap bg-emerald-950/70 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/20 text-xs text-emerald-200">
        🌐 50+ Vernacular Indian Dialects & Languages
      </div>
    </div>
  );
}

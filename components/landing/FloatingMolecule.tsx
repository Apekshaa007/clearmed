"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export function FloatingMolecule() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const prefersReducedMotion = mediaQuery.matches;

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 4.5;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const moleculeGroup = new THREE.Group();
    scene.add(moleculeGroup);

    // Atom materials
    const emeraldMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d6a4f,
      roughness: 0.2,
      metalness: 0.3,
    });
    const mintMaterial = new THREE.MeshStandardMaterial({
      color: 0x52b788,
      roughness: 0.2,
      metalness: 0.3,
    });
    const coralMaterial = new THREE.MeshStandardMaterial({
      color: 0xe07a5f,
      roughness: 0.3,
      metalness: 0.2,
    });
    const bondMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.1,
    });

    const sphereGeomLarge = new THREE.SphereGeometry(0.24, 20, 20);
    const sphereGeomSmall = new THREE.SphereGeometry(0.16, 16, 16);

    // Atoms layout: molecular structure of therapeutic compound
    const atomCoords: Array<{ pos: THREE.Vector3; mat: THREE.MeshStandardMaterial; isLarge: boolean }> = [
      { pos: new THREE.Vector3(0, 0, 0), mat: emeraldMaterial, isLarge: true },
      { pos: new THREE.Vector3(0.8, 0.6, 0.3), mat: mintMaterial, isLarge: false },
      { pos: new THREE.Vector3(-0.8, 0.5, -0.2), mat: mintMaterial, isLarge: false },
      { pos: new THREE.Vector3(0.5, -0.8, -0.4), mat: coralMaterial, isLarge: false },
      { pos: new THREE.Vector3(-0.6, -0.7, 0.5), mat: mintMaterial, isLarge: false },
      { pos: new THREE.Vector3(1.3, -0.1, 0.6), mat: emeraldMaterial, isLarge: false },
    ];

    atomCoords.forEach(({ pos, mat, isLarge }) => {
      const mesh = new THREE.Mesh(isLarge ? sphereGeomLarge : sphereGeomSmall, mat);
      mesh.position.copy(pos);
      moleculeGroup.add(mesh);
    });

    // Create chemical bonds (cylinders) between central atom and outer atoms
    atomCoords.slice(1).forEach(({ pos }) => {
      const origin = atomCoords[0].pos;
      const distance = origin.distanceTo(pos);
      const cylinderGeom = new THREE.CylinderGeometry(0.035, 0.035, distance, 12);

      const bond = new THREE.Mesh(cylinderGeom, bondMaterial);
      const midpoint = new THREE.Vector3().addVectors(origin, pos).multiplyScalar(0.5);
      bond.position.copy(midpoint);

      // Orient cylinder along vector
      bond.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3().subVectors(pos, origin).normalize()
      );

      moleculeGroup.add(bond);
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight.position.set(4, 5, 4);
    scene.add(dirLight);

    const clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
        return;
      }

      const elapsed = clock.getElapsedTime();
      moleculeGroup.rotation.y = elapsed * 0.5;
      moleculeGroup.rotation.x = Math.sin(elapsed * 0.4) * 0.3;
      moleculeGroup.position.y = Math.sin(elapsed * 1.8) * 0.1;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sphereGeomLarge.dispose();
      sphereGeomSmall.dispose();
      emeraldMaterial.dispose();
      mintMaterial.dispose();
      coralMaterial.dispose();
      bondMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full min-h-[220px] flex items-center justify-center pointer-events-none"
      aria-hidden="true"
    />
  );
}

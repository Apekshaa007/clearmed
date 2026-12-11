"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export function HeroScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect prefers-reduced-motion
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const prefersReducedMotion = mediaQuery.matches;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 2. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    directionalLight1.position.set(5, 8, 5);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0x52b788, 0.6);
    directionalLight2.position.set(-5, -4, -2);
    scene.add(directionalLight2);

    // 3. Floating Pill Capsule (half #52b788 green, half #ffffff white)
    const pillGroup = new THREE.Group();

    // Generate two-tone capsule texture via HTML Canvas
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Top half green
      ctx.fillStyle = "#52b788";
      ctx.fillRect(0, 0, 64, 128);
      // Bottom half white
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 128, 64, 128);
    }

    const pillTexture = new THREE.CanvasTexture(canvas);
    const pillGeometry = new THREE.CapsuleGeometry(0.65, 1.4, 24, 32);
    const pillMaterial = new THREE.MeshStandardMaterial({
      map: pillTexture,
      roughness: 0.25,
      metalness: 0.1,
    });

    const pillMesh = new THREE.Mesh(pillGeometry, pillMaterial);
    pillMesh.rotation.z = Math.PI / 4;
    pillMesh.rotation.x = Math.PI / 6;
    pillGroup.add(pillMesh);
    scene.add(pillGroup);

    // 4. Particle Field: 400 small sphere points scattered in 3D volume
    const particleCount = 400;
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 12;
      positions[i + 1] = (Math.random() - 0.5) * 10;
      positions[i + 2] = (Math.random() - 0.5) * 8;
    }

    const particlesGeometry = new THREE.BufferGeometry();
    particlesGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    const particlesMaterial = new THREE.PointsMaterial({
      color: 0x52b788,
      size: 0.05,
      transparent: true,
      opacity: 0.5,
    });

    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particles);

    // 5. Animation Loop
    const clock = new THREE.Clock();
    let animationFrameId: number;

    const render = () => {
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
        return;
      }

      const elapsedTime = clock.getElapsedTime();

      // Slow Y-axis rotation + levitation
      pillGroup.rotation.y = elapsedTime * 0.4;
      pillGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.15;

      // Subtle particle drift
      particles.rotation.y = elapsedTime * 0.05;
      particles.rotation.x = elapsedTime * 0.02;

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    // 6. Responsive Resize Handling
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
          if (prefersReducedMotion) {
            renderer.render(scene, camera);
          }
        }
      }
    });

    resizeObserver.observe(container);

    // 7. Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      pillGeometry.dispose();
      pillMaterial.dispose();
      pillTexture.dispose();
      particlesGeometry.dispose();
      particlesMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden"
      aria-hidden="true"
    />
  );
}

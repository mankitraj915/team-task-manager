"use client";

import React, { useRef, useEffect } from "react";
import * as THREE from "three";
import type { TaskItem } from "@/app/dashboard/tasks/page";

interface ProjectTimelineProps {
  tasks: TaskItem[];
}

export function ProjectTimeline({ tasks }: ProjectTimelineProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    
    const width = mountRef.current.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.OrthographicCamera(width / -2, width / 2, height / 2, height / -2, 1, 1000);
    camera.position.z = 10;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    mountRef.current.appendChild(renderer.domElement);

    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({ color: 0x6366f1, side: THREE.DoubleSide });
    
    const count = tasks.length;
    const mesh = new THREE.InstancedMesh(geometry, material, count);

    const dummy = new THREE.Object3D();
    const now = new Date().getTime();
    
    tasks.forEach((task, i) => {
      const start = task.createdAt ? new Date(task.createdAt).getTime() : now;
      const end = task.dueDate ? new Date(task.dueDate).getTime() : start + 86400000;
      
      const duration = Math.max(1, (end - start) / 86400000);
      const xPos = isNaN(start) ? 0 : ((start - now) / 86400000) * 20;
      const yPos = height / 2 - 30 - (i * 40);

      dummy.position.set(xPos + (duration * 10), yPos, 0);
      dummy.scale.set(duration * 20, 20, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);

    let isDragging = false;
    let previousPosition = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      previousPosition = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - previousPosition.x;
        const deltaY = e.clientY - previousPosition.y;
        camera.position.x -= deltaX / camera.zoom;
        camera.position.y += deltaY / camera.zoom;
        camera.updateProjectionMatrix();
        previousPosition = { x: e.clientX, y: e.clientY };
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const handleWheel = (e: WheelEvent) => {
      const zoomAmount = e.deltaY * 0.001;
      camera.zoom = Math.max(0.1, Math.min(5, camera.zoom - zoomAmount));
      camera.updateProjectionMatrix();
    };

    const domElement = renderer.domElement;
    domElement.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    domElement.addEventListener("wheel", handleWheel, { passive: true });

    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      domElement.removeEventListener("wheel", handleWheel);
      if (mountRef.current?.contains(domElement)) {
        mountRef.current.removeChild(domElement);
      }
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [tasks]);

  return <div ref={mountRef} className="w-full h-[400px] overflow-hidden rounded-xl border cursor-grab active:cursor-grabbing" />;
}

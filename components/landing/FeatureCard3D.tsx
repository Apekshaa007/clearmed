"use client";

import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface FeatureCard3DProps {
  icon: string;
  title: string;
  description: string;
  badge?: string;
  accentColor?: string;
  isHighlighted?: boolean;
}

export function FeatureCard3D({
  icon,
  title,
  description,
  badge,
  accentColor = "#2d6a4f",
  isHighlighted = false,
}: FeatureCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Mouse coordinate motion values relative to card center
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Springs for smooth physics
  const springConfig = { damping: 20, stiffness: 200, mass: 0.5 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // Rotate transformations
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const currentX = (event.clientX - rect.left) / width - 0.5;
    const currentY = (event.clientY - rect.top) / height - 0.5;

    mouseX.set(currentX);
    mouseY.set(currentY);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 800,
        rotateX: shouldReduceMotion ? 0 : rotateX,
        rotateY: shouldReduceMotion ? 0 : rotateY,
        transformStyle: "preserve-3d",
      }}
      className="h-full"
    >
      <Card
        className={`h-full relative overflow-hidden transition-all duration-300 ${
          isHighlighted
            ? "border-2 border-[#52b788] shadow-lg shadow-[#52b788]/10 bg-gradient-to-b from-emerald-50/60 to-white"
            : "hover:border-[#52b788]/40 hover:shadow-xl hover:shadow-emerald-900/5"
        }`}
        style={{
          boxShadow: isHighlighted
            ? "0 10px 30px -10px rgba(82, 183, 136, 0.2), inset 0 0 20px rgba(82, 183, 136, 0.05)"
            : undefined,
        }}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl shadow-sm"
              style={{
                backgroundColor: `${accentColor}18`,
                border: `1px solid ${accentColor}30`,
              }}
            >
              {icon}
            </span>
            {badge && (
              <Badge
                variant={isHighlighted ? "secondary" : "default"}
                className={isHighlighted ? "bg-[#52b788] text-white font-semibold" : ""}
              >
                {badge}
              </Badge>
            )}
          </div>
          <CardTitle className="text-xl font-bold tracking-tight text-emerald-950">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription className="text-sm leading-relaxed text-emerald-900/80">
            {description}
          </CardDescription>
        </CardContent>
      </Card>
    </motion.div>
  );
}

"use client";

import { motion } from "framer-motion";

interface ThreatGaugeProps {
  value: number; // 0 to 100
}

export default function ThreatGauge({ value }: ThreatGaugeProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  // SVG arc params
  const cx = 150;
  const cy = 140;
  const r = 110;
  const startAngle = -210;
  const endAngle = 30;
  const totalAngle = endAngle - startAngle; // 240 degrees
  const circumference = (totalAngle / 360) * 2 * Math.PI * r;
  const fillLength = (clampedValue / 100) * circumference;
  const dashOffset = circumference - fillLength;

  // Color based on value
  const getColor = (v: number) => {
    if (v < 30) return "#22c55e";
    if (v < 50) return "#f59e0b";
    if (v < 75) return "#f97316";
    return "#ef4444";
  };

  const color = getColor(clampedValue);

  // Convert angle to radians for SVG arc
  const polarToCartesian = (
    cxP: number,
    cyP: number,
    radius: number,
    angleDeg: number
  ) => {
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: Math.round((cxP + radius * Math.cos(angleRad)) * 10000) / 10000,
      y: Math.round((cyP + radius * Math.sin(angleRad)) * 10000) / 10000,
    };
  };

  const describeArc = (
    x: number,
    y: number,
    radius: number,
    sAngle: number,
    eAngle: number
  ) => {
    const start = polarToCartesian(x, y, radius, eAngle);
    const end = polarToCartesian(x, y, radius, sAngle);
    const largeArcFlag = eAngle - sAngle <= 180 ? "0" : "1";
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
  };

  const trackPath = describeArc(cx, cy, r, startAngle, endAngle);

  // Tick marks
  const ticks = [0, 25, 50, 75, 100];

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 300 200"
        className="w-full max-w-[300px]"
        style={{ overflow: "visible" }}
      >
        {/* Outer glow background */}
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="40%" stopColor="#f59e0b" />
            <stop offset="70%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>

        {/* Track */}
        <path
          d={trackPath}
          className="gauge-track"
          strokeWidth="14"
          strokeLinecap="round"
        />

        {/* Filled arc */}
        <motion.path
          d={trackPath}
          className="gauge-fill"
          strokeWidth="14"
          stroke={color}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          filter="url(#glow)"
        />

        {/* Tick labels */}
        {ticks.map((tick) => {
          const angle = startAngle + (tick / 100) * totalAngle;
          const labelPos = polarToCartesian(cx, cy, r + 22, angle);
          return (
            <text
              key={tick}
              x={labelPos.x}
              y={labelPos.y}
              fill="#64748b"
              fontSize="10"
              textAnchor="middle"
              dominantBaseline="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {tick}
            </text>
          );
        })}

        {/* Center value */}
        <motion.text
          x={cx}
          y={cy - 10}
          fill={color}
          fontSize="42"
          fontWeight="800"
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily="JetBrains Mono, monospace"
          filter="url(#glow)"
          key={clampedValue}
          initial={{ scale: 1.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {clampedValue}
        </motion.text>
        <text
          x={cx}
          y={cy + 20}
          fill="#64748b"
          fontSize="11"
          textAnchor="middle"
          dominantBaseline="middle"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="0.15em"
        >
          THREAT INDEX
        </text>
      </svg>
    </div>
  );
}

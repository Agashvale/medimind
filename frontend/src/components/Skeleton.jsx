import React from 'react'
import { motion } from 'framer-motion'

export default function Skeleton({ width = '100%', height = '20px', borderRadius = '8px', className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0.5 }}
      animate={{ opacity: [0.5, 0.8, 0.5] }}
      transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
      style={{
        width,
        height,
        borderRadius,
        background: 'linear-gradient(90deg, #F1F5F9 25%, #E2E8F0 50%, #F1F5F9 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.5s infinite linear',
      }}
      className={`skeleton-loader ${className}`}
    />
  )
}

export function CardSkeleton() {
  return (
    <div style={{ padding: '24px', background: '#FFF', borderRadius: '24px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        <Skeleton width="40px" height="40px" borderRadius="12px" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Skeleton width="40%" height="16px" />
          <Skeleton width="20%" height="10px" />
        </div>
      </div>
      <Skeleton width="100%" height="80px" />
      <div style={{ display: 'flex', gap: '12px' }}>
        <Skeleton width="30%" height="12px" />
        <Skeleton width="30%" height="12px" />
      </div>
    </div>
  )
}

export function ListSkeleton({ count = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px' }}>
          <Skeleton width="40px" height="40px" borderRadius="10px" />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <Skeleton width="60%" height="14px" />
            <Skeleton width="40%" height="10px" />
          </div>
        </div>
      ))}
    </div>
  )
}

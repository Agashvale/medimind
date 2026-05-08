import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Tooltip({ text, children }) {
  const [visible, setVisible] = useState(false)

  return (
    <span
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      <span style={{
        borderBottom: '1px dashed var(--blue-400)',
        cursor: 'help',
        color: 'inherit'
      }}>
        {children}
      </span>

      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: '8px',
              padding: '8px 12px',
              background: 'var(--navy-900)',
              color: '#FFF',
              fontSize: '11px',
              borderRadius: '6px',
              whiteSpace: 'normal',
              width: '200px',
              zIndex: 100,
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              pointerEvents: 'none'
            }}
          >
            {text}
            <div style={{
              position: 'absolute',
              top: '100%',
              left: '50%',
              marginLeft: '-5px',
              borderWidth: '5px',
              borderStyle: 'solid',
              borderColor: 'var(--navy-900) transparent transparent transparent'
            }} />
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  )
}

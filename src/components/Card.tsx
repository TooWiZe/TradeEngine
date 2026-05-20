import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

type CardProps = {
  children: ReactNode;
  className?: string;
  id?: string;
};

export default function Card({ children, className = '', id }: CardProps) {
  return (
    <motion.article
      id={id}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`glass-border rounded-lg p-5 transition duration-300 hover:border-white/20 hover:bg-white/[0.055] ${className}`}
    >
      {children}
    </motion.article>
  );
}

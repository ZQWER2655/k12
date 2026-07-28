/**
 * 懒加载图片组件（唯一真源）
 * - 加载完成前显示占位底色，加载后淡入（framer-motion）
 * - 统一 14px 圆角，避免贴边
 */
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'

export interface LazyImageProps {
  src: string
  alt: string
  className?: string
  imgClassName?: string
}

export default function LazyImage({ src, alt, className, imgClassName }: LazyImageProps) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={cn('relative overflow-hidden rounded-lg bg-surface', className)}>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-line/60" />}
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        initial={{ opacity: 0 }}
        animate={{ opacity: loaded ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={cn('h-full w-full object-cover', imgClassName)}
      />
    </div>
  )
}

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Play, Image as ImageIcon } from 'lucide-react';
import type { GalleryItem } from '../hooks/useGallery';
import { useLanguage } from '../contexts/LanguageContext';

interface GalleryGridProps {
  items: GalleryItem[];
  onItemClick: (item: GalleryItem, index: number) => void;
}

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return prefersReduced;
}

const CATEGORY_LABEL_KEYS: Record<string, string> = {
  bridal: 'gallery.filter_bridal',
  evening: 'gallery.filter_evening',
  jewelry: 'gallery.filter_jewelry',
  behind_scenes: 'gallery.filter_bts',
  client_stories: 'gallery.filter_clients',
};

function itemLabel(item: GalleryItem, t: (key: string) => string): string {
  return item.title || t(CATEGORY_LABEL_KEYS[item.category] || 'gallery.subtitle');
}

function GalleryVideoItem({ item, onClick, index }: { item: GalleryItem; onClick: () => void; index: number; key?: string }) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
          video.play().catch(() => {});
        } else {
          video.pause();
          video.currentTime = 0;
        }
      },
      { threshold: [0.3] }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="break-inside-avoid mb-4 relative group cursor-pointer overflow-hidden w-full text-start"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${t('gallery.open_item')}: ${itemLabel(item, t)}`}
    >
      <video
        ref={videoRef}
        src={item.media_url}
        poster={item.thumbnail_url || undefined}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-stone-900/0 group-hover:bg-stone-900/30 transition-colors duration-300" aria-hidden="true" />
      <div className="absolute bottom-3 left-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 group-focus-within:opacity-100 transition-opacity">
        <Play className="w-4 h-4 text-white fill-white" aria-hidden="true" />
        <span className="text-white text-micro tracking-widest uppercase font-bold">{itemLabel(item, t)}</span>
      </div>
    </motion.div>
  );
}

function GalleryPhotoItem({ item, onClick, index }: { item: GalleryItem; onClick: () => void; index: number; key?: string }) {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="break-inside-avoid mb-4 relative group cursor-pointer overflow-hidden w-full text-start"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${t('gallery.open_item')}: ${itemLabel(item, t)}`}
    >
      <img
        src={item.media_url}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-stone-900/0 group-hover:bg-stone-900/30 transition-colors duration-300" aria-hidden="true" />
      <div className="absolute bottom-3 left-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 group-focus:opacity-100 group-focus-within:opacity-100 transition-opacity">
        <ImageIcon className="w-4 h-4 text-white" aria-hidden="true" />
        <span className="text-white text-micro tracking-widest uppercase font-bold">{itemLabel(item, t)}</span>
      </div>
    </motion.div>
  );
}

export default function GalleryGrid({ items, onItemClick }: GalleryGridProps) {
  return (
    <div className="columns-1 md:columns-2 lg:columns-3 gap-4">
      {items.map((item, index) =>
        item.media_type === 'video' ? (
          <GalleryVideoItem
            key={item.id}
            item={item}
            onClick={() => onItemClick(item, index)}
            index={index}
          />
        ) : (
          <GalleryPhotoItem
            key={item.id}
            item={item}
            onClick={() => onItemClick(item, index)}
            index={index}
          />
        )
      )}
    </div>
  );
}

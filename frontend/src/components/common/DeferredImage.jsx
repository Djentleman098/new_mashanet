import React, { useEffect, useRef, useState } from 'react';

export function useNearViewport(margin = '150px', once = true) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current || !('IntersectionObserver' in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setNear(entry.isIntersecting);
      if (once && entry.isIntersecting) observer.disconnect();
    }, { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [margin, once]);
  return [ref, near];
}

// Do not hand a URL to the browser until the element is near the viewport.
export function DeferredImage({ src, srcSet, ...props }) {
  const [ref, near] = useNearViewport();
  return <img {...props} ref={ref} loading="lazy" decoding="async"
    src={near && src ? src : undefined} srcSet={near ? srcSet : undefined} />;
}

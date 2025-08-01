// Responsive utilities and mobile optimization helpers

// Breakpoint constants
export const breakpoints = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

// Device detection utilities
export const isMobile = () => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < breakpoints.md;
};

export const isTablet = () => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= breakpoints.md && window.innerWidth < breakpoints.lg;
};

export const isDesktop = () => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= breakpoints.lg;
};

// Responsive image handling
export const getResponsiveImageSrc = (
  src: string,
  options?: {
    width?: number;
    quality?: number;
    format?: 'webp' | 'jpg' | 'png';
  }
) => {
  if (!src) return '';
  
  // In a real app, this would integrate with your image CDN
  // For now, just return the original src
  return src;
};

// Touch detection
export const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    // @ts-ignore
    navigator.msMaxTouchPoints > 0
  );
};

// Responsive font sizes
export const getResponsiveFontSize = (baseSize: number) => {
  if (typeof window === 'undefined') return baseSize;
  
  const width = window.innerWidth;
  
  if (width < breakpoints.sm) {
    return baseSize * 0.875; // 14px for 16px base
  } else if (width < breakpoints.md) {
    return baseSize * 0.9375; // 15px for 16px base
  } else if (width < breakpoints.lg) {
    return baseSize;
  } else {
    return baseSize * 1.125; // 18px for 16px base
  }
};

// Grid helpers
export const getResponsiveGridCols = () => {
  if (typeof window === 'undefined') return 1;
  
  const width = window.innerWidth;
  
  if (width < breakpoints.sm) {
    return 1;
  } else if (width < breakpoints.md) {
    return 2;
  } else if (width < breakpoints.lg) {
    return 3;
  } else {
    return 4;
  }
};

// Mobile-specific optimizations
export const optimizeForMobile = () => {
  if (typeof window === 'undefined') return;
  
  // Add viewport meta tag if not present
  if (!document.querySelector('meta[name="viewport"]')) {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
    document.head.appendChild(meta);
  }
  
  // Add touch-action to prevent double-tap zoom
  document.body.style.touchAction = 'manipulation';
  
  // Prevent elastic scrolling on iOS
  document.body.style.overscrollBehavior = 'none';
};

// Performance optimizations for mobile
export const enableMobilePerformanceOptimizations = () => {
  if (typeof window === 'undefined') return;
  
  // Reduce motion for users who prefer it
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.style.setProperty('--transition-duration', '0.01ms');
    document.documentElement.style.setProperty('--animation-duration', '0.01ms');
  }
  
  // Enable hardware acceleration
  document.body.style.transform = 'translateZ(0)';
  document.body.style.backfaceVisibility = 'hidden';
  
  // Optimize images for mobile
  const images = document.querySelectorAll('img');
  images.forEach((img) => {
    img.loading = 'lazy';
    img.decoding = 'async';
  });
};

// Responsive event listeners
export const addResponsiveListener = (callback: () => void) => {
  if (typeof window === 'undefined') return;
  
  let timeoutId: NodeJS.Timeout;
  
  const handleResize = () => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(callback, 150); // Debounce
  };
  
  window.addEventListener('resize', handleResize);
  
  // Return cleanup function
  return () => {
    window.removeEventListener('resize', handleResize);
    clearTimeout(timeoutId);
  };
};

// Keyboard navigation improvements for mobile
export const improveMobileKeyboardNavigation = () => {
  if (typeof window === 'undefined') return;
  
  // Add proper keyboard event handling
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const target = e.target as HTMLElement;
      if (target.matches('button, [role="button"], a, [role="link"]')) {
        e.preventDefault();
        target.click();
      }
    }
  });
  
  // Improve focus styles for mobile
  const style = document.createElement('style');
  style.textContent = `
    @media (hover: none) {
      *:focus {
        outline: 2px solid #3b82f6;
        outline-offset: 2px;
      }
    }
  `;
  document.head.appendChild(style);
};

// Initialize all mobile optimizations
export const initializeMobileOptimizations = () => {
  if (typeof window === 'undefined') return;
  
  optimizeForMobile();
  enableMobilePerformanceOptimizations();
  improveMobileKeyboardNavigation();
  
  // Add mobile-specific classes to body
  if (isMobile()) {
    document.body.classList.add('mobile-device');
  }
  
  if (isTouchDevice()) {
    document.body.classList.add('touch-device');
  }
};
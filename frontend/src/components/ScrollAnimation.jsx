import { useEffect, useRef, useState } from 'react';

/**
 * Hook pour détecter quand un élément devient visible au scroll
 * Déclenche des animations avec IntersectionObserver
 */
export function useScrollAnimation(options = {}) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observerOptions = {
      threshold: 0.1,  // Déclencher quand 10% de l'élément est visible
      rootMargin: '0px 0px -50px 0px',  // Déclencher 50px avant la vue
      ...options,
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        // Optionnel: arrêter l'observation après animation
        // observer.unobserve(entry.target);
      }
    }, observerOptions);

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) {
        observer.unobserve(ref.current);
      }
    };
  }, [options]);

  return { ref, isVisible };
}

/**
 * Hook pour parallax effect au scroll
 */
export function useParallax(speed = 0.5) {
  const ref = useRef(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        const elementY = rect.top;
        const screenY = window.innerHeight;

        // Calculer le parallax basé sur la position de l'élément
        if (elementY < screenY) {
          const move = (screenY - elementY) * speed * 0.01;
          setOffset(move);
        }
      }
    };

    // Debounce le scroll handler pour performance
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(handleScroll);
        ticking = true;
        setTimeout(() => {
          ticking = false;
        }, 16); // ~60fps
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [speed]);

  return { ref, offset };
}

/**
 * Composant wrapper pour animations scroll facilement
 */
export function ScrollAnimated({
  children,
  animation = 'fadeInUp',
  delay = 0,
  className = '',
  style = {},
}) {
  const { ref, isVisible } = useScrollAnimation();

  return (
    <div
      ref={ref}
      style={{
        animation: isVisible ? `${animation} 0.8s ease-out ${delay}s both` : 'none',
        ...style,
      }}
      className={className}
    >
      {children}
    </div>
  );
}

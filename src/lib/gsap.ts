import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

// Single registration point. GSAP's full plugin suite (ScrollTrigger,
// SplitText, Flip, …) is free for commercial use since Webflow acquired
// GreenSock in 2025, so these ship from the public npm package.
gsap.registerPlugin(ScrollTrigger, SplitText);

// Couture timing: slow, weighted, never snappy. Mirrors EASE_COUTURE in
// src/lib/motion.ts (cubic-bezier(0.22, 1, 0.36, 1) ≈ power3.out here).
gsap.defaults({ duration: 0.8, ease: 'power3.out' });

export { gsap, ScrollTrigger, SplitText };

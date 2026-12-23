"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { AsciiSea } from "../components/ascii-sea";

export const HeroSection = () => {
    const reduced = useReducedMotion();
    return <section id="hero" className="hero">
        <AsciiSea />
        <motion.div className="hero-copy" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8, ease: [0.22, 1, 0.36, 1] }}>
            <h1>Thoughtful<br />code for the<br /><em>real world.</em></h1>
            <p className="hero-description">Hello, I’m Antonii. I build reliable backend systems and considered web experiences — from the first idea to the final detail.</p>
            <div className="hero-actions"><Link href="/projects" className="button-primary">EXPLORE MY WORK <span>↗</span></Link><Link href="#about" className="button-text">A LITTLE ABOUT ME <span>↓</span></Link></div>
        </motion.div>
    </section>;
};

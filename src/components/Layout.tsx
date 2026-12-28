import React from 'react';
import type { IntroPhase } from '../lib/motion';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  children: React.ReactNode;
  introPhase?: IntroPhase;
  logoDocked?: boolean;
}

const Layout = ({ children, introPhase = 'idle', logoDocked = true }: LayoutProps) => {
  return (
    <div className="layout">
      <Navbar introPhase={introPhase} logoDocked={logoDocked} />
      <main className="main-content">
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default Layout;

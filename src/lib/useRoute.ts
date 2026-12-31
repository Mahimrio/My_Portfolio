import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { getEntryTop } from '../handnote/address';
import { loadCaseStudyPage } from './caseStudies';
import { settleEntrances } from './motion';
import { getProjectSlugFromPath, navigate, NAVIGATE_EVENT, tidyAddress } from './projectRoutes';
import { findProjectCard, runRouteTransition, waitFor, waitForImages } from './routeTransition';
import { getSectionTop, jumpTo, markHomeEntry } from './scrollControl';

export interface Route {
  page: 'home' | 'project' | 'admin';
  slug: string | null;
  /** True until the first page change. Only the first homepage visit shows the loader. */
  isFirst: boolean;
}

/** How long a click may wait for the case study code before the page changes without an animation. */
const LOAD_PATIENCE = 400;

function readRoute(isFirst: boolean): Route {
  tidyAddress();
  const { hash, pathname } = window.location;
  if (hash === '#/admin' || hash.startsWith('#/admin?')) {
    return { page: 'admin', slug: null, isFirst };
  }
  const slug = getProjectSlugFromPath(pathname);
  return { page: slug ? 'project' : 'home', slug, isFirst };
}

const isOnScreen = (element: HTMLElement): boolean => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight;
};

/** Brings a project card into view when it is not already, both down the page and along a swipe row. */
function showCard(card: HTMLElement): void {
  const row = card.closest<HTMLElement>('.swipe-row');
  const wrapper = row ? Array.from(row.children).find((child) => child.contains(card)) : null;
  if (row && wrapper instanceof HTMLElement) {
    const first = row.children[0] as HTMLElement;
    row.scrollTo({ left: wrapper.offsetLeft - first.offsetLeft, behavior: 'instant' });
  }

  const box = card.getBoundingClientRect();
  const visible = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
  if (visible < box.height * 0.35) {
    jumpTo(box.top + window.scrollY - Math.max(100, (window.innerHeight - box.height) / 2));
  }
}

/**
 * The page the address bar points at, and the animated moves between them.
 * Going back to the homepage restores the place the visitor left.
 */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => readRoute(true));
  const routeRef = useRef(route);
  const homeScrollRef = useRef<number | null>(null);
  /** The project whose link was used far from its card, such as in Research. Back must not go to the card. */
  const linkedSlugRef = useRef<string | null>(null);
  const wantsHomeScrollRef = useRef(false);

  useEffect(() => {
    const commit = (next: Route) => flushSync(() => setRoute(next));

    const openProject = async (from: Route, to: Route) => {
      if (from.page === 'home') {
        homeScrollRef.current = window.scrollY;
        const card = to.slug ? findProjectCard(to.slug) : null;
        linkedSlugRef.current = card && isOnScreen(card) ? null : to.slug;
      }

      const loading = loadCaseStudyPage().then(() => 'ready' as const, () => 'failed' as const);
      const patience = new Promise<'late'>((resolve) => setTimeout(() => resolve('late'), LOAD_PATIENCE));
      const code = await Promise.race([loading, patience]);
      if (routeRef.current !== to) return;

      if (code === 'failed') {
        // Usually the site was updated while this tab was open. Loading it again finds the new files.
        window.location.reload();
        return;
      }
      if (code === 'late') {
        // A placeholder shows until the code arrives. Safari crashes when that happens during a transition.
        commit(to);
        jumpTo(getEntryTop());
        return;
      }

      await runRouteTransition({
        kind: from.page === 'home' ? 'open' : 'fade',
        slug: to.slug,
        update: async () => {
          commit(to);
          const title = await waitFor(
            () => document.querySelector<HTMLElement>('.case-study-title'),
            LOAD_PATIENCE
          );
          jumpTo(getEntryTop());
          title?.focus({ preventScroll: true });
          await waitForImages(document.querySelectorAll<HTMLImageElement>('.case-study-browser-img'), 300);
        },
      });
    };

    const openHome = async (from: Route, to: Route) => {
      // A marked entry was a homepage before, so this is the Back button and not a link to a section.
      const restores = wantsHomeScrollRef.current || window.history.state?.isHome === true;
      wantsHomeScrollRef.current = false;
      const sectionId = window.location.hash.slice(1);

      await runRouteTransition({
        kind: restores ? 'close' : 'fade',
        slug: from.slug,
        update: async () => {
          commit(to);
          const card = restores && from.slug && from.slug !== linkedSlugRef.current ? findProjectCard(from.slug) : null;
          settleEntrances(() => {
            ScrollTrigger.refresh();
            const target = document.getElementById(sectionId);
            if (restores && homeScrollRef.current !== null) jumpTo(homeScrollRef.current);
            else jumpTo(target ? getSectionTop(target) : 0);
            if (card) showCard(card);
            ScrollTrigger.update();
          });
          card?.querySelector<HTMLElement>('.project-overview-cta')?.focus({ preventScroll: true });

          const banners = Array.from(
            document.querySelectorAll<HTMLImageElement>('.project-card-banner-img')
          ).filter((image) => {
            const box = image.getBoundingClientRect();
            return box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
          });
          await waitForImages(banners, 300);
        },
      });
      markHomeEntry();
    };

    // On Back and Forward the browser scrolls for the page it returns to while the old one is still
    // showing. This puts the old page back in place before anyone sees it move.
    let leavingScroll: number | null = null;
    const stayInPlace = () => {
      if (leavingScroll === null) return;
      jumpTo(leavingScroll);
      leavingScroll = null;
    };
    const onPopState = () => {
      const to = readRoute(false);
      if (to.page === routeRef.current.page && to.slug === routeRef.current.slug) return;
      leavingScroll = window.scrollY;
      // The browser reports a changed path only through popstate, so this cannot wait for hashchange.
      requestAnimationFrame(() => {
        stayInPlace();
        const now = readRoute(false);
        if (now.page !== routeRef.current.page || now.slug !== routeRef.current.slug) onAddressChange();
      });
    };

    /** Project links have real addresses. A plain click changes the page here instead of loading it again. */
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || link.target || link.origin !== window.location.origin) return;
      // On a project page, `#about` and `#/admin` have the project's path too, but lead elsewhere.
      // The handnote is a part of that page.
      const isHandnote = link.hash.startsWith('#/handnote');
      if ((link.hash && !isHandnote) || !getProjectSlugFromPath(link.pathname)) return;
      if (isHandnote && link.pathname === window.location.pathname) return;
      e.preventDefault();
      if (link.pathname !== window.location.pathname) navigate(link.pathname + link.hash);
    };

    const onAddressChange = () => {
      stayInPlace();
      const from = routeRef.current;
      const to = readRoute(false);
      routeRef.current = to;

      if (from.page === to.page && from.slug === to.slug) {
        if (to.page !== 'home') return;
        setRoute(to);
        markHomeEntry();
        const sectionId = window.location.hash.slice(1);
        window.setTimeout(() => {
          if (sectionId) document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
          ScrollTrigger.refresh();
        }, 80);
      } else if (from.page === 'admin' || to.page === 'admin') {
        commit(to);
        requestAnimationFrame(() => ScrollTrigger.refresh());
      } else if (to.page === 'project') {
        void openProject(from, to);
      } else {
        void openHome(from, to);
      }
    };

    if (routeRef.current.page === 'home') markHomeEntry();
    window.addEventListener('hashchange', onAddressChange);
    window.addEventListener(NAVIGATE_EVENT, onAddressChange);
    window.addEventListener('popstate', onPopState);
    // Cards stop their links' clicks from bubbling, so this has to listen on the way down.
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('hashchange', onAddressChange);
      window.removeEventListener(NAVIGATE_EVENT, onAddressChange);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  /** Returns from a case study to the place on the homepage where it was opened. */
  const backToProjects = useCallback(() => {
    wantsHomeScrollRef.current = true;
    window.location.hash = '#projects';
  }, []);

  return { route, backToProjects };
}

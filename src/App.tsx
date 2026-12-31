import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { FirebaseProvider } from './components/firebase/FirebaseProvider';
import { SignalProvider } from './components/signal/SignalContext';
import { HamsterProvider } from './components/hamster/HamsterContext';
import { ArcadeProvider } from './components/arcade/ArcadeContext';
import { MetrivoxArcade } from './components/arcade/MetrivoxArcade';
import { ReactionProvider } from './components/reactions/ReactionProvider';
import { RouteReactionWatcher } from './components/reactions/RouteReactionWatcher';
import { DiscoveryProvider } from './components/easter-eggs/DiscoveryProvider';
import { SiteLayout } from './components/layout/SiteLayout';
import { ScrollToTop } from './components/shared/ScrollToTop';
import { Home } from './pages/Home';
import { Universe } from './pages/Universe';
import { Studio } from './pages/Studio';
import { Projects } from './pages/Projects';
import { ProjectDetail } from './pages/ProjectDetail';
import { Signal } from './pages/Signal';
import { Journal } from './pages/Journal';
import { Contact } from './pages/Contact';
import { ControlCenter } from './pages/ControlCenter';
import { DevRoom } from './pages/DevRoom';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FirebaseProvider>
        <SignalProvider>
          <HamsterProvider>
            <ArcadeProvider>
              <BrowserRouter>
                <ReactionProvider>
                  <DiscoveryProvider>
                    <ScrollToTop />
                    <RouteReactionWatcher />
                    <MetrivoxArcade />
                    <Routes>
                      <Route element={<SiteLayout />}>
                        <Route index element={<Home />} />
                        <Route path="universe" element={<Universe />} />
                        <Route path="projects" element={<Projects />} />
                        <Route path="projects/:slug" element={<ProjectDetail />} />
                        <Route path="signal" element={<Signal />} />
                        <Route path="studio" element={<Studio />} />
                        <Route path="journal" element={<Journal />} />
                        <Route path="contact" element={<Contact />} />
                        <Route path="control" element={<ControlCenter />} />
                        <Route path="dev-room" element={<DevRoom />} />
                        <Route path="*" element={<NotFound />} />
                      </Route>
                    </Routes>
                  </DiscoveryProvider>
                </ReactionProvider>
              </BrowserRouter>
            </ArcadeProvider>
          </HamsterProvider>
        </SignalProvider>
      </FirebaseProvider>
    </MotionConfig>
  );
}

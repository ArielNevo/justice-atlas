import { useCallback, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import Gate from './components/Gate';
import Layout from './components/Layout';
import { forgetCode } from './lib/crypto';
import { DataProvider } from './lib/data';
import { PerspectiveProvider } from './lib/perspective';
import type { Atlas } from './lib/types';
import Home from './pages/Home';
import Overview from './pages/Overview';
import Units from './pages/Units';
import UnitProfile from './pages/UnitProfile';
import Topics from './pages/Topics';
import TopicProfile from './pages/TopicProfile';
import Journeys from './pages/Journeys';
import JourneyPage from './pages/JourneyPage';
import Populations from './pages/Populations';
import Activity from './pages/Activity';
import Time from './pages/Time';
import Value from './pages/Value';
import Space from './pages/Space';
import Search from './pages/Search';
import Data from './pages/Data';
import NotFound from './pages/NotFound';
import Rights from './pages/Rights';
import People from './pages/People';
import DataAI from './pages/DataAI';
import Person from './pages/Person';
import Insights from './pages/Insights';

function Guarded({ children }: { children: React.ReactNode }) {
  const loc = useLocation();
  return <ErrorBoundary resetKey={loc.pathname + loc.search}>{children}</ErrorBoundary>;
}

export default function App() {
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const onUnlock = useCallback((a: Atlas) => setAtlas(a), []);
  const lock = useCallback(() => {
    forgetCode();
    setAtlas(null);
    window.location.hash = '';
  }, []);

  if (!atlas) return <Gate onUnlock={onUnlock} />;

  return (
    <DataProvider atlas={atlas}>
      <PerspectiveProvider>
      <HashRouter>
        <Layout onLock={lock}>
          <Guarded>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/overview" element={<Overview />} />
            <Route path="/units" element={<Units />} />
            <Route path="/unit/:id" element={<UnitProfile />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/topic/:id" element={<TopicProfile />} />
            <Route path="/journeys" element={<Journeys />} />
            <Route path="/journey/:id" element={<JourneyPage />} />
            <Route path="/populations" element={<Populations />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/time" element={<Time />} />
            <Route path="/value" element={<Value />} />
            <Route path="/space" element={<Space />} />
            <Route path="/search" element={<Search />} />
            <Route path="/data" element={<Data />} />
            <Route path="/rights" element={<Rights />} />
            <Route path="/people" element={<People />} />
            <Route path="/person/:n" element={<Person />} />
            <Route path="/data-ai" element={<DataAI />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Guarded>
        </Layout>
      </HashRouter>
      </PerspectiveProvider>
    </DataProvider>
  );
}

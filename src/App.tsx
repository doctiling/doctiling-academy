import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { LessonPage } from "./pages/LessonPage";
import { NotFound } from "./pages/NotFound";
import { PathwayPage } from "./pages/PathwayPage";
import { ProgressProvider } from "./progress";
import { metaFor } from "./seo";

function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = metaFor(pathname).title;
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <ProgressProvider>
      <RouteEffects />
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rutas/:id" element={<PathwayPage />} />
          <Route path="/lecciones/:id" element={<LessonPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </ProgressProvider>
  );
}

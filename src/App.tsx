import { useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import { Route, Routes, useLocation } from "react-router";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { LessonPage } from "./pages/LessonPage";
import { NotFound } from "./pages/NotFound";
import { PathwayPage } from "./pages/PathwayPage";
import { ExamPage } from "./pages/ExamPage";
import { LegalPage } from "./pages/LegalPage";
import { MyCertificates } from "./pages/MyCertificates";
import { AuthProvider } from "./auth";
import { SignInDialog } from "./components/SignInDialog";
import { SaveErrorToast } from "./components/SaveErrorToast";
import { ProgressProvider } from "./progress";
import { getLegal, legalDocs } from "./legal";
import { metaFor } from "./seo";

function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = metaFor(pathname).title;
    if (!hash) window.scrollTo(0, 0);
    // In-app links to a section (footer «Cookies»): the router changes the page but does not scroll to the anchor.
    else if (getLegal(pathname)) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <AuthProvider>
      <ProgressProvider>
        <RouteEffects />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/rutas/:id" element={<PathwayPage />} />
            <Route path="/rutas/:id/examen" element={<ExamPage />} />
            <Route path="/mis-certificados" element={<MyCertificates />} />
            <Route path="/lecciones/:id" element={<LessonPage />} />
            {legalDocs.map((d) => <Route key={d.path} path={d.path} element={<LegalPage doc={d} />} />)}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
        <SignInDialog />
        <SaveErrorToast />
        <Analytics />
      </ProgressProvider>
    </AuthProvider>
  );
}

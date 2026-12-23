import { Suspense, lazy, useLayoutEffect } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import SiteLayout from "./components/SiteLayout.jsx";

const Home = lazy(() => import("./pages/home/HomePage.jsx"));
const About = lazy(() => import("./pages/about/AboutPage.jsx"));
const Team = lazy(() => import("./pages/team/TeamPage.jsx"));
const Events = lazy(() => import("./pages/events/EventsPage.jsx"));
const Projects = lazy(() => import("./pages/projects/ProjectsPage.jsx"));
const Contact = lazy(() => import("./pages/contact/ContactPage.jsx"));
const Admin = lazy(() => import("./pages/admin/Admin.jsx"));

/** New pages open at the top. Back and Forward keep the browser's position. */
function ScrollToTop() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== "POP") window.scrollTo(0, 0);
  }, [pathname, type]);
  return null;
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <ScrollToTop />
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="/missions" element={<Navigate to="/projects" replace />} />
        {/* Home brings its own header and footer. */}
        <Route path="/" element={<Home />} />
        <Route element={<SiteLayout />}>
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/team" element={<Team />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/contact" element={<Contact />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

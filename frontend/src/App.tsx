import { Navigate, Route, Routes } from "react-router-dom";
import { ChatLayout, LandingPageLayout, LoginPageLayout } from "./layout/_layout";
import { preferredLocale } from "./i18n/locales";
import LocaleBoundary from "./i18n/LocaleBoundary";
import Chatbot from "./pages/Chatbot";
import LoginPage from "./pages/LoginPage";
import ErrorPage from "./pages/ErrorPage";
import Docs from "./pages/Docs";
import Landing from "./pages/Landing";
import About from "./pages/About";
import Legal from "./pages/Legal";

function RootRedirect() {
  return <Navigate replace to={`/${preferredLocale()}/`} />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/:locale" element={<LocaleBoundary />}>
        <Route element={<LandingPageLayout />}>
          <Route index element={<Landing />} />
          <Route path="features" element={<Landing />} />
          <Route path="how-it-works" element={<Landing />} />
          <Route path="benchmarks" element={<Landing />} />
          <Route path="models" element={<Landing />} />
          <Route path="self-host" element={<Landing />} />
          <Route path="faq" element={<Landing />} />
          <Route path="docs" element={<Docs />} />
          <Route path="docs/:slug" element={<Docs />} />
          <Route path="about" element={<About />} />
          <Route path="privacy" element={<Legal />} />
          <Route path="terms" element={<Legal />} />
          <Route path="error" element={<ErrorPage />} />
        </Route>

        <Route element={<ChatLayout />}>
          <Route path="chat" element={<Chatbot />} />
        </Route>

        <Route element={<LoginPageLayout />}>
          <Route path="login" element={<LoginPage />} />
        </Route>

        <Route path="*" element={<ErrorPage />} />
      </Route>
    </Routes>
  );
}

export default App;

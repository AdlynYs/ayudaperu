import { Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Layout, ScrollToTop } from "@/components/Layout";
import { PageLoader } from "@/components/States";
import About from "@/pages/About";
import { ForgotPassword, Login, Register, ResetPassword } from "@/pages/Auth";
import Causes from "@/pages/Causes";
import Contact from "@/pages/Contact";
import EventDetail from "@/pages/EventDetail";
import Events from "@/pages/Events";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import Profile from "@/pages/Profile";


export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="eventos" element={<Events />} />
            <Route path="eventos/:slug" element={<EventDetail />} />
            <Route path="causas" element={<Causes />} />
            <Route path="sobre-nosotros" element={<About />} />
            <Route path="contacto" element={<Contact />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="login" element={<Login />} />
          <Route path="registro" element={<Register />} />
          <Route path="recuperar-contrasena" element={<ForgotPassword />} />
          <Route path="restablecer-contrasena" element={<ResetPassword />} />
        </Routes>
      </Suspense>
    </>
  );
}

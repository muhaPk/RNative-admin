import { BrowserRouter as Router, Routes, Route } from "react-router";
import SignIn from "./pages/AuthPages/SignIn";
import NotFound from "./pages/OtherPage/NotFound";
import AppLayout from "./layout/AppLayout";
import { ScrollToTop } from "./components/common/ScrollToTop";
import Home from "./pages/Dashboard/Home";
import { ProtectedRoute, AuthRoute } from "./components/auth/ProtectedRoute";
import AdminUsers from "./pages/Admin/Users";
import Chat from "./pages/Admin/Chat";

export default function App() {
  return (
    <>
      <Router>
        <ScrollToTop />
        <Routes>
          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route path="/" element={<Home />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/chat" element={<Chat />} />
          </Route>

          <Route path="/signin" element={<AuthRoute><SignIn /></AuthRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </>
  );
}

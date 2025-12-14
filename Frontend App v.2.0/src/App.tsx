import { AppRouter } from "./Router";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";

export default function App() {
  const handleLogin = () => {};
  const handleLogout = () => {};
  const handleNavigate = () => {};
  return (
    <AuthProvider>
      <CartProvider>
        <AppRouter  />
      </CartProvider>
    </AuthProvider>
  );
}
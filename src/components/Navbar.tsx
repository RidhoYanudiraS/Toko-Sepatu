import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, Menu, X } from "lucide-react";
import { Button } from "./ui/button";
import { useAuth } from "../hooks/use-auth";
import { useCart } from "../hooks/use-cart";
import { useToast } from "@/hooks/use-toast";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const { totalItems, isLoaded } = useCart();
  const { toast } = useToast();
  const location = useLocation();
  const [cartCount, setCartCount] = useState(0);

  // Update cart count when totalItems changes
  useEffect(() => {
    setCartCount(totalItems);
  }, [totalItems]);

  // Listen for cart updates
  useEffect(() => {
    const handleCartUpdate = () => {
      // Force component to re-read cart data
      setCartCount(prev => prev); // Trigger re-render
    };

    window.addEventListener('cartUpdated', handleCartUpdate);
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, []);

  // Handle sign out
  const handleSignOut = async () => {
    try {
      await signOut();
      toast({
        title: "Logout Successful",
        description: "You have been logged out successfully.",
      });
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Logout Error",
        description: "An error occurred while trying to log out.",
        variant: "destructive",
      });
    }
  };

  // Function to determine if link is active
  const isActive = (path: string) => {
    return location.pathname === path ? "text-yellow-500" : "text-gray-700";
  };

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center space-x-3">
              <img
                src="https://res.cloudinary.com/dc32zhlzl/image/upload/v1759807742/ChatGPT_Image_Oct_2_2025_01_49_43_PM_vceumk.png"
                alt="EliteStep Logo"
                className="h-12 w-12 object-contain hover:scale-105 transition-transform duration-200"
              />
              <span className="text-3xl font-bold text-gray-900">
                EliteStep
              </span>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className={`px-3 py-2 text-sm font-medium ${isActive("/")}`}
            >
              Home
            </Link>
            <Link
              to="/products"
              className={`px-3 py-2 text-sm font-medium ${isActive("/products")}`}
            >
              Products
            </Link>
            {profile?.role === "admin" && (
              <Link
                to="/admin"
                className={`px-3 py-2 text-sm font-medium ${isActive("/admin")}`}
              >
                Admin Panel
              </Link>
            )}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center space-x-4">
            <Link to="/cart" className="relative p-2">
              <ShoppingCart className="h-6 w-6 text-gray-700" />
              {isLoaded && cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-700">
                  Hi, {profile?.full_name}
                </span>
                <Link to="/profile">
                  <Button variant="outline" size="sm">
                    Profile
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  Logout
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Register</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-700 hover:text-gray-900 focus:outline-none focus:text-gray-900"
            >
              {isOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t">
              <Link
                to="/"
                className={`block px-3 py-2 text-base font-medium ${isActive("/")}`}
              >
                Home
              </Link>
              <Link
                to="/products"
                className={`block px-3 py-2 text-base font-medium ${isActive("/products")}`}
              >
                Products
              </Link>
              <Link
                to="/categories"
                className={`block px-3 py-2 text-base font-medium ${isActive("/categories")}`}
              >
                Categories
              </Link>
              {profile?.role === "admin" && (
                <Link
                  to="/admin"
                  className={`block px-3 py-2 text-base font-medium ${isActive("/admin")}`}
                >
                  Admin Panel
                </Link>
              )}
              <Link
                to="/cart"
                className="block px-3 py-2 text-base font-medium text-gray-700 hover:text-gray-900"
              >
                Cart {isLoaded ? `(${cartCount})` : ""}
              </Link>
              {user ? (
                <div className="px-3 py-2">
                  <p className="text-sm text-gray-700 mb-2">
                    Hi, {profile?.full_name}
                  </p>
                  <Link to="/profile">
                    <Button variant="outline" size="sm">
                      Profile
                    </Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={handleSignOut}>
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="px-3 py-2 space-y-2">
                  <Link to="/login">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full bg-transparent"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button size="sm" className="w-full">
                      Register
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
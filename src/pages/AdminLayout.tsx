import { Link, useLocation } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import AdminDashboard from "./AdminDashboard";
import ProductManagement from "./ProductManagement";
import CategoryManagement from "./CategoryManagement";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function AdminLayout() {
  const location = useLocation();
  const currentTab = location.hash.replace("#", "") || "dashboard";

  return (
    <ProtectedRoute requireAdmin>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Admin Panel
            </h1>
            <p className="text-gray-600">Manage your shoe store</p>
          </div>

          <Tabs value={currentTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-8">
              <TabsTrigger value="dashboard" asChild>
                <Link to="/admin#dashboard">Dashboard</Link>
              </TabsTrigger>
              <TabsTrigger value="products" asChild>
                <Link to="/admin#products">Products</Link>
              </TabsTrigger>
              <TabsTrigger value="categories" asChild>
                <Link to="/admin#categories">Categories</Link>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard">
              <AdminDashboard />
            </TabsContent>

            <TabsContent value="products">
              {/* <ProductManagement /> */}
              <ProductManagement />
            </TabsContent>

            <TabsContent value="categories">
              {/* <CategoryManagement /> */}
              <CategoryManagement />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </ProtectedRoute>
  );
}

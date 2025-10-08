import { useState, useEffect } from "react";
import { supabase, type Product, type Category } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Edit, Trash2, Search, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ImageUpload from "@/components/ImageUpload";

interface ProductWithImageData extends Product {
  cloudinary_public_id?: string;
}

export default function ProductManagement() {
  const [products, setProducts] = useState<ProductWithImageData[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<ProductWithImageData | null>(null);

  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    brand: "",
    category_id: "",
    price: "",
    discount_price: "",
    sku: "",
    color: "",
    material: "",
    gender: "",
    is_featured: false,
    is_active: true,
    image_url: "",
    cloudinary_public_id: "",
  });

  const [sizes, setSizes] = useState<{ size: string; stock: number }[]>([
    { size: "38", stock: 0 },
    { size: "39", stock: 0 },
    { size: "40", stock: 0 },
    { size: "41", stock: 0 },
    { size: "42", stock: 0 },
    { size: "43", stock: 0 },
    { size: "44", stock: 0 },
  ]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [searchTerm, selectedCategory]);

  const fetchData = async () => {
    try {
      const [productsData, categoriesData] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("categories")
          .select("*")
          .eq("is_active", true)
          .order("name"),
      ]);

      setProducts(productsData.data || []);
      setCategories(categoriesData.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      let query = supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (selectedCategory && selectedCategory !== "all") {
        query = query.eq("category_id", selectedCategory);
      }

      if (searchTerm) {
        query = query.or(
          `name.ilike.%${searchTerm}%,brand.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`
        );
      }

      const { data } = await query;
      setProducts(data || []);
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      brand: "",
      category_id: "",
      price: "",
      discount_price: "",
      sku: "",
      color: "",
      material: "",
      gender: "",
      is_featured: false,
      is_active: true,
      image_url: "",
      cloudinary_public_id: "",
    });
    setSizes([
      { size: "38", stock: 0 },
      { size: "39", stock: 0 },
      { size: "40", stock: 0 },
      { size: "41", stock: 0 },
      { size: "42", stock: 0 },
      { size: "43", stock: 0 },
      { size: "44", stock: 0 },
    ]);
    setEditingProduct(null);
  };

  const handleEdit = async (product: ProductWithImageData) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || "",
      brand: product.brand,
      category_id: product.category_id || "",
      price: product.price.toString(),
      discount_price: product.discount_price?.toString() || "",
      sku: product.sku,
      color: product.color || "",
      material: product.material || "",
      gender: product.gender || "",
      is_featured: product.is_featured,
      is_active: product.is_active,
      image_url: product.image_url || "",
      cloudinary_public_id: product.cloudinary_public_id || "",
    });

    // Fetch product sizes
    try {
      const { data: sizesData } = await supabase
        .from("product_sizes")
        .select("*")
        .eq("product_id", product.id);

      const sizesMap = new Map(sizesData?.map((s) => [s.size, s.stock]) || []);
      setSizes([
        { size: "38", stock: sizesMap.get("38") || 0 },
        { size: "39", stock: sizesMap.get("39") || 0 },
        { size: "40", stock: sizesMap.get("40") || 0 },
        { size: "41", stock: sizesMap.get("41") || 0 },
        { size: "42", stock: sizesMap.get("42") || 0 },
        { size: "43", stock: sizesMap.get("43") || 0 },
        { size: "44", stock: sizesMap.get("44") || 0 },
      ]);
    } catch (error) {
      console.error("Error fetching product sizes:", error);
    }

    setIsDialogOpen(true);
  };

  const handleImageUpload = (url: string, publicId?: string) => {
    setFormData({
      ...formData,
      image_url: url,
      cloudinary_public_id: publicId || "",
    });
  };

  const handleImageRemove = () => {
    setFormData({
      ...formData,
      image_url: "",
      cloudinary_public_id: "",
    });
  };

  const generateSKU = () => {
    const brand = formData.brand
      .toUpperCase()
      .replace(/\s+/g, "")
      .substring(0, 4);
    const name = formData.name
      .toUpperCase()
      .replace(/\s+/g, "")
      .substring(0, 4);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `${brand}-${name}-${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Product name is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.brand.trim()) {
      toast({
        title: "Error",
        description: "Brand name is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.price || Number.parseFloat(formData.price) <= 0) {
      toast({
        title: "Error",
        description: "Price must be a positive number",
        variant: "destructive",
      });
      return;
    }

    if (!formData.sku.trim()) {
      toast({
        title: "Error",
        description: "SKU is required",
        variant: "destructive",
      });
      return;
    }

    try {
      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        brand: formData.brand.trim(),
        category_id: formData.category_id || null,
        price: Number.parseFloat(formData.price),
        discount_price: formData.discount_price
          ? Number.parseFloat(formData.discount_price)
          : null,
        sku: formData.sku.trim(),
        color: formData.color.trim() || null,
        material: formData.material.trim() || null,
        gender: formData.gender || null,
        is_featured: formData.is_featured,
        is_active: formData.is_active,
        image_url: formData.image_url || null,
        cloudinary_public_id: formData.cloudinary_public_id || null,
      };

      let productId: string;

      if (editingProduct) {
        // Update existing product
        const { error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingProduct.id);

        if (error) throw error;
        productId = editingProduct.id;
        toast({
          title: "Product Updated",
          description: "Product updated successfully!",
        });
      } else {
        // Create new product
        const { data, error } = await supabase
          .from("products")
          .insert(productData)
          .select()
          .single();

        if (error) throw error;
        productId = data.id;
        toast({
          title: "Product Created",
          description: "Product created successfully!",
        });
      }

      // Update product sizes
      await supabase.from("product_sizes").delete().eq("product_id", productId);

      const sizesToInsert = sizes
        .filter((size) => size.stock > 0)
        .map((size) => ({
          product_id: productId,
          size: size.size,
          stock: size.stock,
        }));

      if (sizesToInsert.length > 0) {
        const { error: sizesError } = await supabase
          .from("product_sizes")
          .insert(sizesToInsert);
        if (sizesError) throw sizesError;
      }

      setIsDialogOpen(false);
      resetForm();
      fetchProducts();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      console.error("Error saving product:", error);
      if (error.code === "23505") {
        toast({
          title: "SKU Already Exists",
          description: "Please use a different SKU for this product.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description:
            error.message || "An error occurred while saving the product.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDelete = async (product: ProductWithImageData) => {
    if (!confirm(`Are you sure you want to delete "${product.name}"?`)) return;

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      if (error) throw error;

      toast({
        title: "Product Deleted",
        description: "Product deleted successfully!",
      });
      fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
      toast({
        title: "Error",
        description: "An error occurred while deleting the product.",
        variant: "destructive",
      });
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Product Management
            </h1>
            <p className="text-gray-600">
              Manage your shoe inventory with Cloudinary image storage
            </p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Image Upload Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Image
                  </label>
                  <ImageUpload
                    value={formData.image_url}
                    onChange={handleImageUpload}
                    onRemove={handleImageRemove}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Name *
                    </label>
                    <Input
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Enter product name"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Brand *
                    </label>
                    <Input
                      value={formData.brand}
                      onChange={(e) =>
                        setFormData({ ...formData, brand: e.target.value })
                      }
                      placeholder="Enter brand name"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      SKU *
                    </label>
                    <div className="flex gap-2">
                      <Input
                        value={formData.sku}
                        onChange={(e) =>
                          setFormData({ ...formData, sku: e.target.value })
                        }
                        placeholder="Enter SKU"
                        required
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setFormData({ ...formData, sku: generateSKU() })
                        }
                      >
                        Generate
                      </Button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category
                    </label>
                    <Select
                      value={formData.category_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, category_id: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Category</SelectItem>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price (IDR) *
                    </label>
                    <Input
                      type="number"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({ ...formData, price: e.target.value })
                      }
                      placeholder="Enter price"
                      min="0"
                      step="1000"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Discount Price (IDR)
                    </label>
                    <Input
                      type="number"
                      value={formData.discount_price}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          discount_price: e.target.value,
                        })
                      }
                      placeholder="Enter discount price"
                      min="0"
                      step="1000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Color
                    </label>
                    <Input
                      value={formData.color}
                      onChange={(e) =>
                        setFormData({ ...formData, color: e.target.value })
                      }
                      placeholder="Enter color"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Material
                    </label>
                    <Input
                      value={formData.material}
                      onChange={(e) =>
                        setFormData({ ...formData, material: e.target.value })
                      }
                      placeholder="Enter material"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gender
                    </label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) =>
                        setFormData({ ...formData, gender: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Not Specified</SelectItem>
                        <SelectItem value="men">Men</SelectItem>
                        <SelectItem value="women">Women</SelectItem>
                        <SelectItem value="unisex">Unisex</SelectItem>
                        <SelectItem value="kids">Kids</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Enter product description"
                    rows={3}
                  />
                </div>

                {/* Sizes and Stock */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Sizes & Stock
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {sizes.map((size, index) => (
                      <div key={size.size} className="flex items-center gap-2">
                        <label className="text-sm font-medium w-12">
                          Size {size.size}:
                        </label>
                        <Input
                          type="number"
                          min="0"
                          value={size.stock}
                          onChange={(e) => {
                            const newSizes = [...sizes];
                            newSizes[index].stock =
                              Number.parseInt(e.target.value) || 0;
                            setSizes(newSizes);
                          }}
                          className="w-20"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Switches */}
                <div className="flex gap-6">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="featured"
                      checked={formData.is_featured}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_featured: checked })
                      }
                    />
                    <label htmlFor="featured" className="text-sm font-medium">
                      Featured Product
                    </label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, is_active: checked })
                      }
                    />
                    <label htmlFor="active" className="text-sm font-medium">
                      Active
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingProduct ? "Update Product" : "Create Product"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="text-sm text-gray-600 flex items-center">
                Total: {products.length} products
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Products Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <img
                            src={
                              product.image_url ||
                              "/placeholder.svg?height=50&width=50"
                            }
                            alt={product.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {product.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {product.brand} • SKU: {product.sku}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {categories.find((c) => c.id === product.category_id)
                          ?.name || "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {product.discount_price ? (
                            <>
                              <span className="text-red-600 font-medium">
                                {formatPrice(product.discount_price)}
                              </span>
                              <br />
                              <span className="text-gray-500 line-through text-xs">
                                {formatPrice(product.price)}
                              </span>
                            </>
                          ) : (
                            <span className="font-medium">
                              {formatPrice(product.price)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <Badge
                            variant={
                              product.is_active ? "default" : "secondary"
                            }
                          >
                            {product.is_active ? "Active" : "Inactive"}
                          </Badge>
                          {product.is_featured && (
                            <Badge variant="outline">Featured</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <a
                              href={`/products/${product.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Eye className="h-4 w-4" />
                            </a>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(product)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(product)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

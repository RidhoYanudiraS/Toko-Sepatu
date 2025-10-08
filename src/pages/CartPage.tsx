"use client";

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Minus, Plus, Trash2, ShoppingBag, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CartPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    totalPrice,
    totalOriginalPrice,
    totalSavings,
  } = useCart();

  const { toast } = useToast();

  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    phone: "",
    address: "",
    notes: "",
  });

  // Auto-fill customer info from logged-in user profile
  useEffect(() => {
    if (profile) {
      setCustomerInfo((prev) => ({
        ...prev,
        name: profile.full_name || "",
        phone: profile.phone || "",
      }));
    }
  }, [profile]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const generateWhatsAppMessage = () => {
    // Validation
    if (!customerInfo.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter your full name",
        variant: "destructive",
      });
      return;
    }

    if (!customerInfo.phone.trim()) {
      toast({
        title: "Error",
        description: "Please enter your phone number",
        variant: "destructive",
      });
      return;
    }

    // Validate phone number format (basic Indonesian phone number validation)
    const phoneRegex = /^(\+62|62|0)[0-9]{9,13}$/;
    if (!phoneRegex.test(customerInfo.phone.replace(/\s+/g, ""))) {
      toast({
        title: "Error",
        description: "Please enter a valid phone number",
        variant: "destructive",
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: "Error",
        description: "Your cart is empty. Please add items to your cart.",
        variant: "destructive",
      });
      return;
    }

    try {
      let message = `*PESANAN SEPATU - EliteStep*\n\n`;
      message += `*Data Pelanggan:*\n`;
      message += `Nama: ${customerInfo.name.trim()}\n`;
      message += `No. HP: ${customerInfo.phone.trim()}\n`;

      if (customerInfo.address.trim()) {
        message += `Alamat: ${customerInfo.address.trim()}\n`;
      }

      message += `\n*Detail Pesanan:*\n`;

      items.forEach((item, index) => {
        const price = item.product.discount_price || item.product.price;
        const itemTotal = price * item.quantity;

        message += `${index + 1}. ${item.product.name}\n`;
        message += `   Brand: ${item.product.brand}\n`;
        message += `   Size: ${item.size}\n`;
        message += `   Qty: ${item.quantity}\n`;
        message += `   Harga: ${formatPrice(price)}\n`;
        message += `   Subtotal: ${formatPrice(itemTotal)}\n\n`;
      });

      // Add totals
      if (totalSavings > 0) {
        message += `*Ringkasan:*\n`;
        message += `Subtotal: ${formatPrice(totalOriginalPrice)}\n`;
        message += `Hemat: ${formatPrice(totalSavings)}\n`;
        message += `*Total: ${formatPrice(totalPrice)}*\n\n`;
      } else {
        message += `*Total: ${formatPrice(totalPrice)}*\n\n`;
      }

      if (customerInfo.notes.trim()) {
        message += `*Catatan:*\n${customerInfo.notes.trim()}\n\n`;
      }

      message += `Mohon konfirmasi ketersediaan stok dan detail pembayaran.\n`;
      message += `Terima kasih telah berbelanja di EliteStep! 👟`;

      const encodedMessage = encodeURIComponent(message);
      const whatsappNumber = "6281333758971"; // Ganti dengan nomor WhatsApp toko
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;

      // Open WhatsApp
      window.open(whatsappUrl, "_blank");

      // Clear cart and form after successful order
      clearCart();
      setCustomerInfo({
        name: "",
        phone: "",
        address: "",
        notes: "",
      });

      toast({
        title: "Order Placed",
        description: "Your order has been sent via WhatsApp!",
      });

      // Redirect to home page after a short delay
      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (error) {
      console.error("Error generating WhatsApp message:", error);
      toast({
        title: "Error",
        description: "An error occurred while generating the order message.",
        variant: "destructive",
      });
    }
  };

  const handleLoginRedirect = () => {
    navigate("/login", { state: { from: { pathname: "/cart" } } });
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-16">
            <ShoppingBag className="mx-auto h-24 w-24 text-gray-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Your cart is empty
            </h2>
            <p className="text-gray-600 mb-8">
              Start shopping to add items to your cart
            </p>
            <Button onClick={() => navigate("/products")}>
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Cart Items ({items.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item) => {
                  const price =
                    item.product.discount_price || item.product.price;
                  return (
                    <div
                      key={`${item.product.id}-${item.size}`}
                      className="flex items-center gap-4 p-4 border rounded-lg"
                    >
                      <img
                        src={
                          item.product.image_url ||
                          "/placeholder.svg?height=100&width=100"
                        }
                        alt={item.product.name}
                        className="w-20 h-20 object-cover rounded"
                      />

                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">
                          {item.product.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {item.product.brand}
                        </p>
                        <p className="text-sm text-gray-600">
                          Size: {item.size}
                        </p>
                        <p className="font-semibold text-gray-900">
                          {formatPrice(price)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.size,
                              item.quantity - 1
                            )
                          }
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            updateQuantity(
                              item.product.id,
                              item.size,
                              item.quantity + 1
                            )
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="text-right">
                        <p className="font-semibold">
                          {formatPrice(price * item.quantity)}
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(item.product.id, item.size)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Order Summary & Customer Info */}
          <div className="space-y-6">
            {/* User Status Info */}
            {user && profile && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 text-blue-700">
                    <User className="h-4 w-4" />
                    <span className="text-sm font-medium">
                      Logged in as: {profile.full_name}
                    </span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">
                    Your information has been auto-filled below
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Customer Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <CardTitle>Customer Information</CardTitle>
                  {!user && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLoginRedirect}
                    >
                      Login to auto-fill
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <Input
                    value={customerInfo.name}
                    onChange={(e) =>
                      setCustomerInfo({ ...customerInfo, name: e.target.value })
                    }
                    placeholder={
                      user
                        ? "Auto-filled from your profile"
                        : "Enter your full name"
                    }
                    required
                  />
                  {profile && profile.full_name && (
                    <p className="text-xs text-green-600 mt-1">
                      ✓ Auto-filled from your profile
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <Input
                    value={customerInfo.phone}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        phone: e.target.value,
                      })
                    }
                    placeholder={
                      user ? "Auto-filled from your profile" : "08xxxxxxxxxx"
                    }
                    required
                  />
                  {profile && profile.phone && (
                    <p className="text-xs text-green-600 mt-1">
                      ✓ Auto-filled from your profile
                    </p>
                  )}
                  {profile && !profile.phone && (
                    <p className="text-xs text-orange-600 mt-1">
                      ⚠ No phone number in your profile. Please enter manually.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <Textarea
                    value={customerInfo.address}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        address: e.target.value,
                      })
                    }
                    placeholder="Enter your address"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes (Optional)
                  </label>
                  <Textarea
                    value={customerInfo.notes}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Any special requests or notes"
                    rows={2}
                  />
                </div>

                {!user && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm text-yellow-800">
                      💡 <strong>Tip:</strong> Login to your account to
                      auto-fill your information and make checkout faster!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {totalSavings > 0 && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span>Subtotal</span>
                        <span>{formatPrice(totalOriginalPrice)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-green-600">
                        <span>You Save</span>
                        <span>-{formatPrice(totalSavings)}</span>
                      </div>
                      <hr />
                    </>
                  )}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatPrice(totalPrice)}</span>
                  </div>
                </div>

                <Button
                  onClick={generateWhatsAppMessage}
                  className="w-full bg-green-600 hover:bg-green-700"
                  size="lg"
                >
                  Order via WhatsApp
                </Button>

                <p className="text-xs text-gray-500 text-center">
                  You will be redirected to WhatsApp to complete your order
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

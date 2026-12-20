import React, { useState } from "react";
import { X, Plus, Minus, Hash } from "lucide-react";
import { Order, DownPayment } from "../../types";
import { calculateOrderTotal } from "../../utils/calculations";

interface EditOrderModalProps {
  order: Order;
  onUpdate: (order: Order) => Promise<void>;
  onClose: () => void;
  userType: "agency" | "worker";
}

const EditOrderModal: React.FC<EditOrderModalProps> = ({
  order,
  onUpdate,
  onClose,
  userType,
}) => {
  const [formData, setFormData] = useState({
    orderDate: order.orderDate,
    deadline: order.deadline,
    customerName: order.customerName,
    orderType: order.orderType,
    status: order.status,
    validationStatus: order.validationStatus,
  });

  const [downPayments, setDownPayments] = useState<DownPayment[]>(
    order.downPayments
  );
  const [loading, setLoading] = useState(false);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const addDownPayment = () => {
    const newDP: DownPayment = {
      id: Date.now().toString(),
      amount: 0,
      label: `DP ${downPayments.length + 1}`,
      date: "",
      time: "",
    };
    setDownPayments([...downPayments, newDP]);
  };

  const removeDownPayment = (id: string) => {
    if (downPayments.length > 1) {
      setDownPayments(downPayments.filter((dp) => dp.id !== id));
    }
  };

  const updateDownPayment = (
    id: string,
    field: "amount" | "date" | "time",
    value: number | string
  ) => {
    setDownPayments((prev) =>
      prev.map((dp) => {
        if (dp.id === id) {
          return { ...dp, [field]: value };
        }
        return dp;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.orderDate ||
      !formData.deadline ||
      !formData.customerName ||
      !formData.orderType
    ) {
      alert("Please fill in all required fields");
      return;
    }

    const missingDP = downPayments.find((dp) => !dp.date || !dp.time);
    if (missingDP) {
      alert("Tanggal dan jam wajib diisi untuk setiap DP, termasuk DP tambahan");
      return;
    }

    const totalDPAmount = downPayments.reduce(
      (sum, dp) => sum + (dp.amount || 0),
      0
    );
    if (totalDPAmount <= 0) {
      alert("Please enter valid down payment amounts");
      return;
    }

    setLoading(true);
    try {
      const updatedOrder = {
        ...order,
        ...formData,
        downPayments,
        totalAmount: 0,
      };

      updatedOrder.totalAmount = calculateOrderTotal(updatedOrder);
      await onUpdate(updatedOrder);
      onClose();
    } catch (error) {
      console.error("Error updating order:", error);
      alert("Failed to update order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Edit Order</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-gray-700 dark:text-gray-200" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Order ID Display */}
          <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <Hash className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                Order ID:
              </span>
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                #{order.orderId}
              </span>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                Order Date *
              </label>
              <input
                type="date"
                name="orderDate"
                value={formData.orderDate}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                Deadline *
              </label>
              <input
                type="date"
                name="deadline"
                value={formData.deadline}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
              Customer Name *
            </label>
            <input
              type="text"
              name="customerName"
              value={formData.customerName}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400"
              placeholder="Enter customer name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
              Order Type *
            </label>
            <input
              type="text"
              name="orderType"
              value={formData.orderType}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400"
              placeholder="e.g., Logo Design, Video Editing, Website"
              required
            />
          </div>

          {/* Down Payments */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                Down Payments
              </label>
              <button
                type="button"
                onClick={addDownPayment}
                className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-900/60 transition-colors text-sm"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add DP
              </button>
            </div>

            {downPayments.map((dp, index) => (
              <div
                key={dp.id}
                className="flex items-center gap-4 mb-3 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
              >
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200 min-w-[40px]">
                  {dp.label}
                </span>

                <div className="flex-1">
                  <input
                    type="number"
                    placeholder="Amount (Rp)"
                    value={dp.amount || ""}
                    onChange={(e) =>
                      updateDownPayment(
                        dp.id,
                        "amount",
                        parseInt(e.target.value) || 0
                      )
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400"
                  />
                </div>

                <div className="w-36">
                  <input
                    type="date"
                    required
                    value={dp.date || ""}
                    onChange={(e) =>
                      updateDownPayment(dp.id, "date", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:text-gray-100"
                    title="DP date"
                  />
                </div>

                <div className="w-28">
                  <input
                    type="time"
                    required
                    value={dp.time || ""}
                    onChange={(e) =>
                      updateDownPayment(dp.id, "time", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:text-gray-100"
                    title="DP time"
                  />
                </div>

                {downPayments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeDownPayment(dp.id)}
                    className="p-2 text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/40 rounded-lg transition-colors"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
              Status
            </label>
            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
            >
              <option value="Proses">Proses</option>
              <option value="Success">Success</option>
            </select>
          </div>

          {userType === "agency" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                Validation Status
              </label>
              <select
                name="validationStatus"
                value={formData.validationStatus}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-gray-100"
              >
                <option value="Pending">Pending</option>
                <option value="Valid">Valid</option>
                <option value="Non Valid">Non Valid</option>
              </select>
            </div>
          )}

          {userType === "worker" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                Validation Status
              </label>
              <div className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {formData.validationStatus}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Only admin can change validation status
              </p>
            </div>
          )}

          <div className="flex justify-end gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditOrderModal;

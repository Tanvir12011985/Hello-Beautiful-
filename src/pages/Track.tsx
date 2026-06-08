import { useState, useEffect, FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getOrderById } from '../firebase/services';
import { Order } from '../types';
import { Search, Loader2, Package, Check, ClipboardList, Truck, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function Track() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orderQuery, setOrderQuery] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [errorText, setErrorText] = useState('');

  const urlOrderId = searchParams.get('id') || '';

  useEffect(() => {
    if (urlOrderId) {
      setOrderQuery(urlOrderId);
      trackOrderById(urlOrderId);
    }
  }, [urlOrderId]);

  async function trackOrderById(id: string) {
    if (!id.trim()) return;
    try {
      setLoading(true);
      setErrorText('');
      setAttempted(true);
      
      const foundOrder = await getOrderById(id.trim().toUpperCase());
      setOrder(foundOrder);
      if (!foundOrder) {
        setErrorText(`No active order matching ID: "${id.toUpperCase()}" was found.`);
      }
    } catch (err) {
      console.error(err);
      setErrorText('Failed to pull order status records from Firestore database.');
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (orderQuery.trim()) {
      setSearchParams({ id: orderQuery.trim().toUpperCase() });
    }
  };

  // Status index mapping
  const statusStages = [
    { label: "Order Confirmed", icon: <ClipboardList className="w-5 h-5" />, desc: "Billing verification & warehouse entry success." },
    { label: "Packing Done", icon: <Package className="w-5 h-5" />, desc: "Skin protection bubblewrap and boxes sealed." },
    { label: "Hand over to Courier Agent", icon: <Truck className="w-5 h-5" />, desc: "Handover complete. Path transport in transit." },
    { label: "Delivery Done", icon: <CheckCircle className="w-5 h-5" />, desc: "Arrived at destination address successfully." }
  ];

  const getActiveStatusIndex = (statusStr: Order['status']) => {
    switch (statusStr) {
      case "Order Confirmed": return 0;
      case "Packing Done": return 1;
      case "Hand over to Courier Agent": return 2;
      case "Delivery Done": return 3;
      default: return 0;
    }
  };

  const currentStatusIndex = order ? getActiveStatusIndex(order.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 min-h-screen">
      
      {/* Title */}
      <div className="text-center mb-10">
        <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#C8A97E]">Sync Delivery</span>
        <h1 className="font-serif text-3xl font-light italic text-gray-900 tracking-tight mt-1">Real-Time Tracker</h1>
        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto font-light">Monitor your premium skincare orders from checkout to doorsteps.</p>
      </div>

      {/* Tracker Search Input Form */}
      <div className="max-w-xl mx-auto mb-12">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Enter your Order ID (e.g. HB-DF3A2C)"
              value={orderQuery}
              onChange={(e) => setOrderQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-[#E5E5E5] rounded-none text-xs tracking-wider uppercase focus:outline-hidden focus:ring-0 focus:border-black font-sans"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-4 top-3.5" />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-black hover:bg-[#C8A97E] text-white font-bold text-[10px] tracking-widest uppercase rounded-none transition-all cursor-pointer"
          >
            Track Status
          </button>
        </form>
      </div>

      {/* Display States contents */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-8 h-8 text-[#C8A97E] animate-spin" />
          <p className="text-[11px] text-gray-400 font-medium font-sans uppercase tracking-wider">Syncing tracking streams...</p>
        </div>
      ) : order ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#FDFBF9] border border-[#F0EBE3] p-6 sm:p-10 rounded-none shadow-none max-w-3xl mx-auto"
        >
          {/* Top Invoice Metadata Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#F0EBE3] pb-6 mb-8 gap-4">
            <div>
              <p className="text-[9px] text-[#C8A97E] uppercase tracking-[0.2em] font-bold">Active Order Identifier</p>
              <h2 className="font-mono text-base font-bold text-black">{order.id}</h2>
            </div>
            <div className="sm:text-right">
              <p className="text-[9px] text-[#C8A97E] uppercase tracking-[0.2em] font-bold">Current State Indicator</p>
              <span className="inline-block px-3 py-1 bg-black text-white text-[9px] uppercase tracking-wider font-bold rounded-none mt-1">
                {order.status}
              </span>
            </div>
          </div>

          {/* Stepper Stepper Graph lines panel */}
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-8 mb-10">
            {/* Horizontal progress bar for desktop */}
            <div className="absolute hidden md:block left-[4%] right-[4%] top-[20px] h-0.5 bg-[#E5E5E5] -z-1">
              <div 
                className="h-full bg-black transition-all duration-500" 
                style={{ width: `${(currentStatusIndex / 3) * 100}%` }}
              />
            </div>

            {statusStages.map((stage, idx) => {
              const isCompleted = idx <= currentStatusIndex;
              const isActive = idx === currentStatusIndex;
              
              return (
                <div key={idx} className="flex md:flex-col items-center gap-4 md:text-center flex-1 relative">
                  {/* Circle bubble icon status */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
                    isCompleted 
                      ? 'bg-black border-black text-white' 
                      : 'bg-white border-[#E5E5E5] text-gray-400'
                  } ${isActive ? 'ring-4 ring-[#C8A97E]/30 scale-105 z-10' : ''}`}>
                    {isCompleted && idx < currentStatusIndex ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      stage.icon
                    )}
                  </div>

                  {/* Node descriptions */}
                  <div>
                    <h3 className={`text-[10px] uppercase tracking-wider font-bold font-sans ${isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                      {stage.label}
                    </h3>
                    <p className="text-[10px] text-gray-400 max-w-[130px] hidden md:block mx-auto mt-1 font-light">
                      {stage.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Details items card preview */}
          <div className="bg-[#FAF8F5] border border-[#F0EBE3] p-5 mt-6 font-sans">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8A97E] mb-3">Shipment Particulars</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold text-gray-600">
              <p><span className="text-[#C8A97E] mr-1">Recipient Name:</span> {order.customerName}</p>
              <p><span className="text-[#C8A97E] mr-1">Contact Telephone:</span> {order.mobileNumber}</p>
              <p className="sm:col-span-2"><span className="text-[#C8A97E] mr-1">Fulfillment Address:</span> {order.address}</p>
            </div>

            <div className="mt-4 pt-4 border-t border-[#F0EBE3]">
              <h5 className="text-[9px] font-bold text-[#C8A97E] uppercase tracking-[0.25em] mb-2">Cart Cargo List:</h5>
              <div className="space-y-1.5 text-xs">
                {order.items.map((it, i) => (
                  <div key={i} className="flex justify-between text-gray-700">
                    <span>{it.name} <span className="text-[#C8A97E] font-bold ml-1">×{it.quantity}</span></span>
                    <span className="font-bold text-black">{it.price * it.quantity} TK</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-dashed border-[#F0EBE3] flex justify-between font-bold text-black text-sm">
                <span>Total Charge (Inc. Shipping)</span>
                <span>{order.totalAmount} TK</span>
              </div>
            </div>
          </div>
        </motion.div>
      ) : attempted && errorText ? (
        <div className="max-w-md mx-auto text-center border border-red-500/20 bg-[#FFF5F5] p-8 rounded-none">
          <p className="text-xs text-red-600 font-bold uppercase tracking-wider">{errorText}</p>
          <p className="text-[11px] text-gray-400 mt-2 leading-relaxed font-light">
            Please make sure that the identifier matches the generated order format (e.g. HB-XYZABC). Slip numbers are saved instantly upon submitting shipping details.
          </p>
        </div>
      ) : (
        /* Initial Guide layout advice box */
        <div className="max-w-md mx-auto text-center py-10">
          <div className="p-3 bg-white border border-[#F0EBE3] text-[#C8A97E] w-fit mx-auto mb-4 rounded-none">
            <Package className="w-8 h-8 stroke-1" />
          </div>
          <h3 className="font-serif italic text-gray-700 text-base font-light">Ready to Track order statuses?</h3>
          <p className="text-xs text-gray-400 mt-2 max-w-sm mx-auto leading-relaxed font-light">
            Check your checkout slip to locate your generated alphanumeric order number. Enter it above to view courier delivery updates and processing progress!
          </p>
        </div>
      )}
    </div>
  );
}

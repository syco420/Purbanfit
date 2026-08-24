import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, Sparkles } from "lucide-react";

interface MagicNotificationProps {
  show: boolean;
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}

const MagicNotification: React.FC<MagicNotificationProps> = ({ show, message, type = "success", onClose }) => {
  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative bg-white rounded-[2.5rem] p-8 shadow-[0_30px_100px_rgba(0,0,0,0.2)] border border-slate-100 flex flex-col items-center text-center max-w-sm w-full overflow-hidden"
          >
            {/* Decorative Sparkles */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className="absolute -top-10 -right-10 w-32 h-32 bg-gold/5 rounded-full blur-3xl"
            />
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              className="absolute -bottom-10 -left-10 w-32 h-32 bg-gold/5 rounded-full blur-3xl"
            />

            <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-6 ${type === 'success' ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
              {type === 'success' ? (
                <CheckCircle2 className="w-10 h-10" />
              ) : (
                <XCircle className="w-10 h-10" />
              )}
            </div>

            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-gold" />
              <h3 className="text-xl font-black uppercase tracking-tighter italic">
                {type === 'success' ? "Thank You!" : "Error!"}
              </h3>
              <Sparkles className="w-4 h-4 text-gold" />
            </div>

            <p className="text-slate-500 text-sm font-bold leading-relaxed mb-8">
              {message}
            </p>

            <button
              onClick={onClose}
              className="w-full bg-black text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-all active:scale-95 shadow-xl shadow-black/10"
            >
              Continue Journey
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default MagicNotification;

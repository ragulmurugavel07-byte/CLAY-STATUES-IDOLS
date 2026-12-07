import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { AnimatePresence, motion } from 'framer-motion';

const icons = {
  success: <CheckCircle size={18} className="text-green-600" />,
  error: <AlertCircle size={18} className="text-red-600" />,
  info: <Info size={18} className="text-clay-600" />,
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-earth-100 bg-white px-4 py-3 shadow-card-hover"
          >
            {icons[t.type]}
            <p className="flex-1 text-sm font-semibold text-earth-900">{t.message}</p>
            <button onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-earth-400 hover:text-earth-700">
              <X size={15} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

import { motion } from "framer-motion";

export default function StatCard({ icon, title, value, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      whileHover={{ scale: 1.02, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
      className="p-5 rounded-xl border border-gray-100 bg-white flex items-center space-x-4 transition-all"
    >
      <div className={`p-3 rounded-full ${color} bg-opacity-20 flex items-center justify-center`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </motion.div>
  );
}

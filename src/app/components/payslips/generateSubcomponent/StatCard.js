import { motion } from "framer-motion";

export default function StatCard({ icon, title, value }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      whileHover={{
        scale: 1.03,
        boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
      }}
      className="p-5 rounded-xl border border-gray-100 bg-white flex items-center space-x-4 transition-all"
    >
      {/* Icon Badge */}
      <div
        className="
          w-12 h-12 rounded-xl 
          bg-gradient-to-br from-indigo-600 to-purple-600 
          flex items-center justify-center shadow-md
        "
      >
        {/* Force visibility: white icon */}
        {icon && (
          <div className="text-white h-5 w-5 flex items-center justify-center">
            {icon}
          </div>
        )}
      </div>

      {/* Text */}
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </motion.div>
  );
}

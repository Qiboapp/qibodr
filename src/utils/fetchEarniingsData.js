import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getAggregateFromServer,
  sum,
  count,
} from "firebase/firestore";
import { db } from "../../FirebaseConfig";

// --- Helpers ---
const getDateRange = (period) => {
  const now = new Date();
  let startDate, endDate;

  switch (period) {
    case "today":
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      endDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999
      );
      break;
    case "month":
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0,
        23,
        59,
        59,
        999
      );
      break;
    default:
      return { startDate: null, endDate: null };
  }

  return { startDate, endDate };
};

// --- Queries ---
const getWalletStats = async (userId, period) => {
  const { startDate, endDate } = getDateRange(period);

  // Base query: only completed credit transactions
  let baseQuery = query(
    collection(db, "walletTransactions"),
    where("userId", "==", userId),
    where("status", "==", "completed"),
    where("type", "==", "credit")
  );

  if (startDate && endDate) {
    baseQuery = query(
      baseQuery,
      where("timestamp", ">=", startDate),
      where("timestamp", "<=", endDate)
    );
  }

  // Aggregation for sum + count
  const agg = await getAggregateFromServer(baseQuery, {
    earnings: sum("amount"),
    transactions: count(),
  });

  return {
    earnings: agg.data().earnings || 0,
    transactions: agg.data().transactions || 0,
  };
};

const getTotalEarnings = async (userId) => {
  const baseQuery = query(
    collection(db, "walletTransactions"),
    where("userId", "==", userId),
    where("status", "==", "completed"),
    where("type", "==", "credit")
  );

  const agg = await getAggregateFromServer(baseQuery, {
    totalEarnings: sum("amount"),
    totalTransactions: count(),
  });

  return {
    totalEarnings: agg.data().totalEarnings || 0,
    totalTransactions: agg.data().totalTransactions || 0,
  };
};

const getRecentTransactions = async (userId) => {
  const q = query(
    collection(db, "walletTransactions"),
    where("userId", "==", userId),
    orderBy("timestamp", "desc"),
    limit(10)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

const getConsultationStats = async (userId, period) => {
  const { startDate, endDate } = getDateRange(period);

  let baseQuery = query(
    collection(db, "consultations"),
    where("doctorId", "==", userId),
    where("status", "==", "completed")
  );

  if (startDate && endDate) {
    baseQuery = query(
      baseQuery,
      where("endedAt", ">=", startDate),
      where("endedAt", "<=", endDate)
    );
  }

  const agg = await getAggregateFromServer(baseQuery, {
    consultations: count(),
  });

  return { consultations: agg.data().consultations || 0 };
};

const getTotalConsultations = async (userId) => {
  const baseQuery = query(
    collection(db, "consultations"),
    where("doctorId", "==", userId),
    where("status", "==", "completed")
  );

  const agg = await getAggregateFromServer(baseQuery, {
    totalConsultations: count(),
  });

  return { totalConsultations: agg.data().totalConsultations || 0 };
};

// --- Main function ---
export const fetchEarningsData = async (userId, period) => {
  try {
    const [
      walletStats,
      totalWallet,
      recentTx,
      consultationStats,
      totalConsults,
    ] = await Promise.all([
      getWalletStats(userId, period),
      getTotalEarnings(userId),
      getRecentTransactions(userId),
      getConsultationStats(userId, period),
      getTotalConsultations(userId),
    ]);

    return {
      walletStats, // current period earnings + count
      totalWallet, // total earnings + transactions
      recentTx, // last 10 transactions
      consultationStats, // current period consultations
      totalConsults, // total consultations
    };
  } catch (error) {
    console.error("Error fetching earnings data:", error);
    return null;
  }
};

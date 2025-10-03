// src/app/dashboard/page.tsx
"use client";

export const dynamic = "force-dynamic";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, getDocs, query, where } from "firebase/firestore";
import { toast } from "react-hot-toast";
import { Bar, Pie } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import {
  CalendarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ClockIcon,
  CurrencyDollarIcon,
  PlusCircleIcon,
} from "@heroicons/react/24/outline";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface Transaction {
  id: string;
  userId: string;
  type: "income" | "expense";
  value: number;
  category: string;
  description: string;
  date: string;
  status?: "pending" | "paid";
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currencyData, setCurrencyData] = useState({
    usd: 5.12,
    ibov: { value: 125420, change: 1.2 },
  });
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        toast.error("Faça login para acessar seu espaço.");
        router.push("/auth/login");
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!user) return;

    const fetchTransactions = async () => {
      try {
        const q = query(collection(db, "transactions"), where("userId", "==", user.uid));
        const querySnapshot = await getDocs(q);
        const transactionsData: Transaction[] = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<Transaction, "id">),
        }));
        setTransactions(transactionsData);
      } catch (error) {
        console.error("Erro ao buscar transações:", error);
        toast.error("Erro ao carregar seus dados.");
      }
    };

    fetchTransactions();
  }, [user]);

  useEffect(() => {
    setCurrencyData({
      usd: 5.12,
      ibov: { value: 125420, change: 1.2 },
    });
  }, []);

  const balanceData = transactions.reduce(
    (acc, transaction) => {
      if (transaction.type === "income") {
        acc.income += transaction.value;
      } else {
        acc.expenses += transaction.value;
      }
      return acc;
    },
    { income: 0, expenses: 0 }
  );
  const balance = balanceData.income - balanceData.expenses;

  const expenseByCategory: Record<string, number> = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.value;
    });

  const now = new Date();
  const monthlyData: Record<string, { income: number; expense: number }> = {};
  for (let i = 3; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
    monthlyData[monthKey] = { income: 0, expense: 0 };
  }

  transactions.forEach((t) => {
    const date = new Date(t.date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    if (monthlyData[monthKey]) {
      if (t.type === "income") {
        monthlyData[monthKey].income += t.value;
      } else {
        monthlyData[monthKey].expense += t.value;
      }
    }
  });

  const barChartData = {
    labels: Object.keys(monthlyData).map((key) => {
      const [year, month] = key.split("-");
      return new Date(parseInt(year), parseInt(month) - 1).toLocaleString("pt-BR", {
        month: "short",
      });
    }),
    datasets: [
      {
        label: "Entradas",
        data: Object.values(monthlyData).map((d) => d.income),
        backgroundColor: "rgba(72, 187, 120, 0.6)", // menta suave
      },
      {
        label: "Saídas",
        data: Object.values(monthlyData).map((d) => d.expense),
        backgroundColor: "rgba(244, 114, 182, 0.6)", // rosa suave
      },
    ],
  };

  const pieChartData = {
    labels: Object.keys(expenseByCategory),
    datasets: [
      {
        data: Object.values(expenseByCategory),
        backgroundColor: [
          "#F472B6", // rosa
          "#48BB78", // menta
          "#A78BFA", // lavanda
          "#FBBF24", // amarelo pastel
          "#60A5FA", // azul pastel
          "#F87171", // coral suave
          "#34D399", // verde água
        ],
        borderWidth: 2,
      },
    ],
  };

  const today = new Date();
  const nextWeek = new Date();
  nextWeek.setDate(today.getDate() + 7);

  const upcomingBills = transactions
    .filter(
      (t) =>
        t.type === "expense" &&
        t.status === "pending" &&
        new Date(t.date) >= today &&
        new Date(t.date) <= nextWeek
    )
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rose-50 via-lavender-50 to-teal-50">
        <p className="text-lg text-gray-700">Preparando seu espaço...</p>
      </div>
    );
  }

  if (!user) return null;

  const displayName = user.displayName || user.email?.split("@")[0] || "Amigo(a)";

  const handleLogout = async () => {
    await auth.signOut();
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-teal-50">
      {/* Header suave */}
      <header className="py-6 px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Olá, <span className="text-teal-600">{displayName}</span> </h1>
          <p className="text-gray-600 mt-1">Seu bolso está respirando com calma hoje.</p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-rose-200 hover:bg-rose-300 text-rose-800 px-5 py-2 rounded-full font-medium transition"
        >
          Sair da conta
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* Cards de Resumo - Nova disposição e palavras */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          <div className="bg-white/80 backdrop-blur rounded-2xl p-5 border border-teal-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Entradas este mês</p>
                <p className="text-2xl font-bold text-teal-600 mt-1">
                  R$ {balanceData.income.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <ArrowUpIcon className="w-7 h-7 text-teal-400" />
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-5 border border-rose-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Saídas este mês</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  R$ {balanceData.expenses.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <ArrowDownIcon className="w-7 h-7 text-rose-400" />
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-5 border border-lavender-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Saldo atual</p>
                <p
                  className={`text-2xl font-bold mt-1 ${
                    balance >= 0 ? "text-teal-600" : "text-amber-600"
                  }`}
                >
                  R$ {balance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <CurrencyDollarIcon className="w-7 h-7 text-lavender-500" />
            </div>
          </div>
        </div>

        {/* Gráficos - lado a lado em telas grandes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 border border-rose-100 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Seu fluxo financeiro (últimos 4 meses)</h2>
            {Object.values(monthlyData).some((d) => d.income > 0 || d.expense > 0) ? (
              <Bar
                data={barChartData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: "top" as const },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: { color: "#6b7280" },
                    },
                    x: {
                      ticks: { color: "#6b7280" },
                    },
                  },
                }}
              />
            ) : (
              <p className="text-gray-500 text-center py-8">Ainda não há movimentações</p>
            )}
          </div>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 border border-teal-100 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Para onde foi seu dinheiro?</h2>
            {Object.keys(expenseByCategory).length > 0 ? (
              <Pie
                data={pieChartData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: "top" as const },
                  },
                }}
              />
            ) : (
              <p className="text-gray-500 text-center py-8">Nenhuma despesa registrada</p>
            )}
          </div>
        </div>

        {/* Alertas + Transações Recentes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 border border-rose-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <CalendarIcon className="w-5 h-5 text-rose-500" />
              <h2 className="text-lg font-semibold text-gray-800">Contas chegando</h2>
            </div>
            {upcomingBills.length > 0 ? (
              <div className="space-y-3">
                {upcomingBills.map((bill) => (
                  <div
                    key={bill.id}
                    className="flex justify-between items-center p-3 bg-rose-50 rounded-xl"
                  >
                    <div>
                      <h3 className="font-medium text-gray-800">{bill.description}</h3>
                      <p className="text-xs text-gray-600">
                        {bill.category} • {new Date(bill.date).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-rose-700">
                      R$ {bill.value.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">Nada vence nos próximos 7 dias. Respira aliviado(a)!</p>
            )}
          </div>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 border border-teal-100 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <ClockIcon className="w-5 h-5 text-teal-500" />
              <h2 className="text-lg font-semibold text-gray-800">Últimas movimentações</h2>
            </div>
            {recentTransactions.length > 0 ? (
              <div className="space-y-3">
                {recentTransactions.map((t) => (
                  <div
                    key={t.id}
                    className="flex justify-between items-center p-3 rounded-xl hover:bg-gray-50 transition"
                  >
                    <div>
                      <h3 className="font-medium text-gray-800">{t.description}</h3>
                      <p className="text-xs text-gray-600">
                        {t.category} • {new Date(t.date).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-semibold ${
                        t.type === "income" ? "text-teal-700" : "text-rose-700"
                      }`}
                    >
                      {t.type === "income" ? "+" : "–"} R$ {t.value.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">Nenhuma transação recente</p>
            )}
          </div>
        </div>

        {/* Botão centralizado e suave */}
        <div className="mt-10 text-center">
          <a
            href="/dashboard/transactions/add/"
            className="inline-flex items-center gap-2 bg-teal-400 hover:bg-teal-500 text-white font-medium py-2.5 px-6 rounded-full shadow-sm transition transform hover:scale-105"
          >
            <PlusCircleIcon className="w-5 h-5" />
            Registrar nova movimentação
          </a>
        </div>
      </main>
    </div>
  );
}
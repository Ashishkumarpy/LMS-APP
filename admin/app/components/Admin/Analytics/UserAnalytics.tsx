import { styles } from "@/app/styles/style";
import { useGetUsersAnalyticsQuery } from "@/redux/features/analytics/analyticsApi";
import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Loader from "../../Loader/Loader";

type Props = {
  isDashboard?: boolean;
};

const UserAnalytics = ({ isDashboard }: Props) => {
  const { data, isLoading } = useGetUsersAnalyticsQuery({});

  const analyticsData: { name: string; count: number }[] = [];

  data?.users?.last12Months?.forEach((item: any) => {
    analyticsData.push({ name: item.month, count: item.count });
  });

  return (
    <>
      {isLoading ? (
        <Loader />
      ) : (
        <div className={isDashboard ? "" : "p-6"}>
          <div className="bg-white dark:bg-[#111C43] rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold font-Poppins text-slate-900 dark:text-white">
                  User Growth
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  New learner registrations over the last 12 months
                </p>
              </div>
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                12M Trend
              </span>
            </div>

            <div className={`w-full ${isDashboard ? "h-[270px]" : "h-[420px]"}`}>
              <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analyticsData}
                margin={{
                  top: 10,
                  right: 16,
                  left: -12,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient id="userGrowthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Users"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#userGrowthFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UserAnalytics;

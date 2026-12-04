import React, { FC, useMemo } from "react";
import Link from "next/link";
import UserAnalytics from "../Analytics/UserAnalytics";
import OrdersAnalytics from "../Analytics/OrdersAnalytics";
import AllInvoices from "../Order/AllInvoices";
import {
  useGetOrdersAnalyticsQuery,
  useGetUsersAnalyticsQuery,
} from "@/redux/features/analytics/analyticsApi";
import { useGetAllOrdersQuery } from "@/redux/features/orders/ordersApi";
import { useGetAllUsersQuery } from "@/redux/features/user/userApi";
import { useGetAllCoursesQuery } from "@/redux/features/courses/coursesApi";
import {
  AiOutlineDollar,
  AiOutlineShoppingCart,
  AiOutlineBook,
  AiOutlineArrowUp,
  AiOutlineArrowDown,
  AiOutlinePlus,
  AiOutlineTeam,
  AiOutlineLayout,
} from "react-icons/ai";
import { PiUsersFourLight } from "react-icons/pi";

type Props = {
  open?: boolean;
};

type KpiCardProps = {
  title: string;
  value: string | number;
  subtitle: string;
  trendPercent?: number | null;
  icon: React.ReactNode;
  accentClass: string;
};

const KpiCard: FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  trendPercent,
  icon,
  accentClass,
}) => {
  const hasTrend = typeof trendPercent === "number" && Number.isFinite(trendPercent);
  const isPositive = (trendPercent ?? 0) >= 0;

  return (
    <div className="bg-white dark:bg-[#111C43] rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <h3 className="text-2xl font-bold font-Poppins text-slate-900 dark:text-white mt-2">
            {value}
          </h3>
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accentClass}`}
        >
          {icon}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {subtitle}
        </span>
        {hasTrend && (
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
              isPositive
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
            }`}
          >
            {isPositive ? (
              <AiOutlineArrowUp size={12} />
            ) : (
              <AiOutlineArrowDown size={12} />
            )}
            {Math.abs(trendPercent!).toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  );
};

const computeMoM = (months?: { count: number }[]) => {
  if (!months || months.length < 2) {
    return { current: months?.[months.length - 1]?.count ?? 0, percent: null };
  }
  const prev = months[months.length - 2]?.count ?? 0;
  const current = months[months.length - 1]?.count ?? 0;
  if (prev === 0) {
    return { current, percent: current > 0 ? 100 : 0 };
  }
  return { current, percent: ((current - prev) / prev) * 100 };
};

const DashboardWidgets: FC<Props> = () => {
  const { data: usersAnalytics } = useGetUsersAnalyticsQuery({});
  const { data: ordersAnalytics } = useGetOrdersAnalyticsQuery({});
  const { data: usersData } = useGetAllUsersQuery({});
  const { data: ordersData } = useGetAllOrdersQuery({});
  const { data: coursesData } = useGetAllCoursesQuery({});

  const usersMoM = useMemo(
    () => computeMoM(usersAnalytics?.users?.last12Months),
    [usersAnalytics]
  );
  const ordersMoM = useMemo(
    () => computeMoM(ordersAnalytics?.orders?.last12Months),
    [ordersAnalytics]
  );

  const metrics = useMemo(() => {
    const courses: any[] = coursesData?.courses ?? [];
    const orders: any[] = ordersData?.orders ?? [];
    const users: any[] = usersData?.users ?? [];

    const coursePriceMap = new Map<string, number>();
    let totalEnrollments = 0;
    for (const c of courses) {
      coursePriceMap.set(c._id, Number(c.price) || 0);
      totalEnrollments += Number(c.purchased) || 0;
    }

    const totalRevenue = orders.reduce((sum, order) => {
      return sum + (coursePriceMap.get(order.courseId) ?? 0);
    }, 0);

    const topCourses = [...courses]
      .sort((a, b) => (b.purchased || 0) - (a.purchased || 0))
      .slice(0, 4);

    return {
      totalRevenue,
      totalOrders: orders.length,
      totalUsers: users.length,
      totalCourses: courses.length,
      totalEnrollments,
      topCourses,
    };
  }, [coursesData, ordersData, usersData]);

  return (
    <div className="p-6 space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          title="Total Revenue"
          value={`$${metrics.totalRevenue.toLocaleString()}`}
          subtitle={`${metrics.totalOrders} completed orders`}
          trendPercent={ordersMoM.percent}
          icon={<AiOutlineDollar size={22} />}
          accentClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
        />
        <KpiCard
          title="Monthly Orders"
          value={ordersMoM.current}
          subtitle={`${metrics.totalOrders} total lifetime orders`}
          trendPercent={ordersMoM.percent}
          icon={<AiOutlineShoppingCart size={20} />}
          accentClass="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
        />
        <KpiCard
          title="Active Learners"
          value={metrics.totalUsers}
          subtitle={`+${usersMoM.current} joined this month`}
          trendPercent={usersMoM.percent}
          icon={<PiUsersFourLight size={22} />}
          accentClass="bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400"
        />
        <KpiCard
          title="Published Courses"
          value={metrics.totalCourses}
          subtitle={`${metrics.totalEnrollments} total enrollments`}
          icon={<AiOutlineBook size={20} />}
          accentClass="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <UserAnalytics isDashboard={true} />
        </div>
        <div className="xl:col-span-5">
          <OrdersAnalytics isDashboard={true} />
        </div>
      </div>

      {/* Operations & Insights Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white dark:bg-[#111C43] rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold font-Poppins text-slate-900 dark:text-white">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest student course enrollments
              </p>
            </div>
            <Link
              href="/admin/invoices"
              className="text-xs font-medium text-indigo-600 dark:text-emerald-400 hover:underline"
            >
              View all
            </Link>
          </div>
          <AllInvoices isDashboard={true} />
        </div>

        <div className="xl:col-span-5 space-y-6">
          {/* Top Performing Courses */}
          <div className="bg-white dark:bg-[#111C43] rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold font-Poppins text-slate-900 dark:text-white">
                  Top Courses
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by total enrollments
                </p>
              </div>
              <Link
                href="/admin/courses"
                className="text-xs font-medium text-indigo-600 dark:text-emerald-400 hover:underline"
              >
                Manage
              </Link>
            </div>

            {metrics.topCourses.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No courses published yet.{" "}
                <Link
                  href="/admin/create-course"
                  className="text-indigo-600 dark:text-emerald-400 font-medium hover:underline"
                >
                  Create your first course
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {metrics.topCourses.map((course: any) => (
                  <div
                    key={course._id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center font-semibold text-sm shrink-0 overflow-hidden">
                        {course?.thumbnail?.url ? (
                          <img
                            src={course.thumbnail.url}
                            alt={course.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (course.name?.[0] || "C").toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {course.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {course.purchased || 0} students • ★{" "}
                          {Number(course.ratings || 0).toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-slate-900 dark:text-emerald-400 shrink-0">
                      ${course.price || 0}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white dark:bg-[#111C43] rounded-xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
            <h2 className="text-base font-semibold font-Poppins text-slate-900 dark:text-white mb-3">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/admin/create-course"
                className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition-colors"
              >
                <AiOutlinePlus className="text-indigo-600 dark:text-indigo-400" size={18} />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Create Course
                </span>
              </Link>
              <Link
                href="/admin/users"
                className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition-colors"
              >
                <PiUsersFourLight className="text-sky-600 dark:text-sky-400" size={18} />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Manage Users
                </span>
              </Link>
              <Link
                href="/admin/team"
                className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition-colors"
              >
                <AiOutlineTeam className="text-emerald-600 dark:text-emerald-400" size={18} />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Admin Team
                </span>
              </Link>
              <Link
                href="/admin/hero"
                className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition-colors"
              >
                <AiOutlineLayout className="text-amber-600 dark:text-amber-400" size={18} />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Customize Hero
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardWidgets;

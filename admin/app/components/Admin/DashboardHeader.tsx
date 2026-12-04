"use client";
import { ThemeSwitcher } from "@/app/utils/ThemeSwitcher";
import {
  useGetAllNotificationsQuery,
  useUpdateNotificationStatusMutation,
} from "@/redux/features/notifications/notificationsApi";
import Link from "next/link";
import React, { FC, useEffect, useRef, useState } from "react";
import { IoMdNotificationsOutline } from "react-icons/io";
import { AiOutlineMenu, AiOutlinePlus } from "react-icons/ai";
import socketIO from "socket.io-client";
import { format } from "timeago.js";

const ENDPOINT = process.env.NEXT_PUBLIC_SOCKET_SERVER_URI || "";
const socketId = socketIO(ENDPOINT, { transports: ["websocket"] });

type Props = {
  open?: boolean;
  setOpen?: any;
  isDashboard?: boolean;
  title?: string;
  subtitle?: string;
  onMenuClick?: () => void;
};

const DashboardHeader: FC<Props> = ({
  open,
  setOpen,
  isDashboard,
  title,
  subtitle,
  onMenuClick,
}) => {
  const { data, refetch } = useGetAllNotificationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [updateNotificationStatus, { isSuccess }] =
    useUpdateNotificationStatusMutation();
  const [notifications, setNotifications] = useState<any>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [audio] = useState<any>(
    typeof window !== "undefined"
      ? new Audio(
          "https://res.cloudinary.com/dkg6jv4l0/video/upload/v1716750964/notification_jvwqd0.mp3"
        )
      : null
  );

  const playNotificationSound = () => {
    audio?.play?.().catch(() => {});
  };

  useEffect(() => {
    if (data?.notifications) {
      setNotifications(
        data.notifications.filter((item: any) => item.status === "unread")
      );
    }
    if (isSuccess) {
      refetch();
    }
  }, [data, isSuccess, refetch]);

  useEffect(() => {
    const handleNewNotification = () => {
      refetch();
      playNotificationSound();
    };
    socketId.on("newNotification", handleNewNotification);
    return () => {
      socketId.off("newNotification", handleNewNotification);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        open &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen?.(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, setOpen]);

  const handleNotificationStatusChange = async (id: string) => {
    await updateNotificationStatus(id);
  };

  const resolvedTitle = title || (isDashboard ? "Product Overview" : "Admin Workspace");
  const resolvedSubtitle =
    subtitle ||
    (isDashboard
      ? "Real-time learners, revenue, and course performance"
      : "Manage your Academy platform");

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0b1437]/85 backdrop-blur-md px-5 sm:px-6 h-[65px] flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            aria-label="Open navigation"
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111C43] text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
          >
            <AiOutlineMenu size={18} />
          </button>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base sm:text-lg font-semibold font-Poppins text-slate-900 dark:text-white tracking-tight truncate">
              {resolvedTitle}
            </h1>
            {isDashboard && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            )}
          </div>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
            {resolvedSubtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0" ref={dropdownRef}>
        <Link
          href="/admin/create-course"
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
        >
          <AiOutlinePlus size={14} />
          New Course
        </Link>

        <ThemeSwitcher />

        <div className="relative">
          <button
            type="button"
            aria-label="Toggle notifications"
            onClick={() => setOpen?.(!open)}
            className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111C43] hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
          >
            <IoMdNotificationsOutline className="text-xl dark:text-white text-slate-700" />
            {notifications?.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 rounded-full min-w-[18px] h-[18px] px-1 text-[11px] font-semibold flex items-center justify-center text-white shadow">
                {notifications.length}
              </span>
            )}
          </button>

          {open && (
            <div className="w-[340px] sm:w-[360px] max-h-[420px] overflow-y-auto border border-slate-200 dark:border-slate-700/80 dark:bg-[#111C43] bg-white shadow-2xl absolute right-0 top-12 z-50 rounded-xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700/80 sticky top-0 bg-white dark:bg-[#111C43]">
                <h5 className="text-sm font-semibold font-Poppins text-slate-900 dark:text-white">
                  Notifications
                </h5>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {notifications?.length || 0} unread
                </span>
              </div>

              {notifications?.length === 0 ? (
                <div className="py-10 px-4 text-center text-sm text-slate-500 dark:text-slate-400">
                  You&apos;re all caught up. No unread notifications.
                </div>
              ) : (
                notifications.map((item: any, index: number) => (
                  <div
                    className="p-3.5 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    key={item._id || index}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <button
                        type="button"
                        className="text-xs font-medium text-indigo-600 dark:text-emerald-400 hover:underline shrink-0"
                        onClick={() => handleNotificationStatusChange(item._id)}
                      >
                        Mark read
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                      {format(item.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;

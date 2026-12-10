"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LogIn, LogOut, Search, ShieldCheck } from "lucide-react";
import { PillButton } from "@/components/ui";
import { useAlgorithmToast } from "@/context/AlgorithmToastContext";
import { useAuth } from "@/context/AuthContext";
import { useListings } from "@/context/ListingsContext";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { wishlistIds } = useListings();
  const { pushNotice } = useAlgorithmToast();

  if (pathname === "/login") return null;

  const isAdmin = user?.role === "admin";
  const navLinks = isAdmin
    ? [
        { href: "/admin", label: "Admin Dashboard" },
        { href: "/", label: "Explore" },
      ]
    : [
        { href: "/", label: "Explore" },
        { href: "/favorites", label: "Favorites" },
      ];

  const focusSearch = () => {
    const input = document.getElementById("main-search-input");
    if (input) {
      input.focus();
      input.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      router.push(isAdmin ? "/admin" : "/");
    }
  };

  const handleNavClick = (href: string) => {
    if (href === "/favorites" && !user) {
      pushNotice(
        "Sign in required",
        "Please sign in to view your saved favorites.",
        "error"
      );
      router.push("/login?reason=favorites");
      return;
    }
    router.push(href);
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-hairline/70 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={focusSearch}
            aria-label="Focus search"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white shadow-sm transition-all duration-200 hover:scale-105 hover:bg-coral hover:shadow-[0_4px_14px_rgba(255,56,92,0.3)] active:scale-95"
          >
            <Search className="h-4 w-4" />
          </button>

          <Link
            href={isAdmin ? "/admin" : "/"}
            className="text-lg font-extrabold tracking-tight text-ink transition-opacity hover:opacity-80"
          >
            ParisStay<span className="text-coral">.</span>
          </Link>

          <nav className="ml-2 hidden items-center gap-1.5 md:flex">
            {navLinks.map((item) => (
              <PillButton
                key={item.href}
                label={item.label}
                active={pathname === item.href}
                variant="red"
                onClick={() => handleNavClick(item.href)}
                className="py-1.5"
              />
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!isAdmin && (
            <button
              type="button"
              onClick={() => handleNavClick("/favorites")}
              className="group inline-flex items-center gap-2 rounded-full border border-hairline bg-white py-1 pl-3.5 pr-1.5 text-xs font-bold text-ink shadow-[0_1px_6px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-coral/40 hover:shadow-md"
              title="View saved favorites"
            >
              <span className="inline-flex items-center gap-1.5">
                <Heart
                  className={`h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110 ${
                    wishlistIds.length > 0
                      ? "fill-coral text-coral"
                      : "text-muted group-hover:text-coral"
                  }`}
                />
                <span className="hidden sm:inline">Favorites</span>
              </span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-extrabold text-white transition-colors group-hover:bg-coral">
                {wishlistIds.length}
              </span>
            </button>
          )}

          {user ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-white py-1 pl-3 pr-1.5 text-xs">
              {isAdmin && <ShieldCheck className="h-3.5 w-3.5 text-coral" />}
              <span className="font-bold text-ink">{user.username}</span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-well text-muted transition-colors hover:bg-coral hover:text-white"
              >
                <LogOut className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-coral px-4 py-1.5 text-xs font-bold text-white shadow-[0_4px_12px_rgba(255,56,92,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-coral-dark active:scale-95"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>

      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-2.5 md:hidden">
        {navLinks.map((item) => (
          <PillButton
            key={item.href}
            label={item.label}
            active={pathname === item.href}
            variant="red"
            onClick={() => handleNavClick(item.href)}
            className="py-1 text-[11px]"
          />
        ))}
      </div>
    </header>
  );
}

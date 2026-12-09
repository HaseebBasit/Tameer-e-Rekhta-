"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { X, Heart, ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  navLinks: { name: string; href: string }[];
}

export const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  navLinks,
}) => {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  // Controls the slide-in transition: starts false, flips to true one frame
  // after the drawer mounts so the CSS transition actually animates.
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const raf = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setEntered(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div style={{ position: "fixed", inset: 0, zIndex: 9999 }}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.25)",
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
          zIndex: 9999,
          opacity: entered ? 1 : 0,
          transition: "opacity 280ms ease",
        }}
      />

      {/* Drawer Panel */}
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: "85vw",
          maxWidth: "320px",
          height: "100dvh",
          maxHeight: "100dvh",
          background: "#ffffff",
          boxShadow: "-10px 0 30px rgba(0,0,0,0.2)",
          borderTopLeftRadius: "20px",
          borderBottomLeftRadius: "20px",
          overflow: "hidden",
          zIndex: 10000,
          display: "flex",
          flexDirection: "column",
          transform: entered ? "translateX(0)" : "translateX(100%)",
          transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-brand-mint/50 border border-brand-emerald/20 flex items-center justify-center p-0.5">
              <Image
                src="/images/logo-mark.png"
                alt="Ta'meer-e-Rekhta"
                width={32}
                height={32}
                className="object-contain p-0.5"
              />
            </div>
            <div>
              <span className="font-heading font-bold text-brand-pitch text-sm block">
                Ta&apos;meer-e-Rekhta
              </span>
              <span className="urdu-text text-xs text-brand-green leading-none block">
                تعمیرِ ریختہ
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-emerald"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Management Portal quick access — always visible at the top of the drawer */}
        <div className="px-5 pt-4 flex-shrink-0">
          <Link
            href="/portal/login"
            onClick={onClose}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-white bg-gradient-to-r from-[#8E1240] to-[#17243A] shadow-md hover:shadow-lg transition-shadow"
          >
            <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <LockKeyhole className="w-4 h-4 text-[#F0DDB0]" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold leading-tight">Management Portal</span>
              <span className="block text-[11px] text-white/70 leading-tight">Team member login</span>
            </span>
            <ArrowRight className="w-4 h-4 opacity-80" />
          </Link>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto p-5 space-y-1" style={{ flex: "1 1 auto", minHeight: 0 }}>
          {navLinks.map((link, i) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-brand-mint text-brand-dark font-semibold shadow-xs"
                    : "text-gray-700 hover:bg-gray-50 hover:text-brand-dark"
                }`}
                style={{
                  opacity: entered ? 1 : 0,
                  transform: entered ? "translateX(0)" : "translateX(12px)",
                  transition: `opacity 260ms ease ${60 + i * 35}ms, transform 260ms ease ${60 + i * 35}ms`,
                }}
              >
                <span>{link.name}</span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-emerald" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Drawer Footer Actions */}
        <div
          className="p-5 border-t border-gray-100 space-y-3 bg-gray-50/50 flex-shrink-0"
          style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        >
          <Button
            href="/volunteer"
            variant="primary"
            size="md"
            className="w-full justify-center"
            icon={<Heart className="w-4 h-4" />}
            iconPosition="left"
            onClick={onClose}
          >
            Join Us
          </Button>

          <Button
            href="/donate"
            variant="secondary"
            size="md"
            className="w-full justify-center text-xs"
            icon={<ArrowRight className="w-3.5 h-3.5" />}
            onClick={onClose}
          >
            Support Our Mission
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
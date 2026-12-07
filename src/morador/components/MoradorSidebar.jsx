
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Home,
  Barcode,
  UsersRound,
  Package,
  Megaphone,
  CalendarDays,
  ShieldCheck,
  Settings,
  LogOut,
} from "lucide-react";

import useAuth from "@/auth/AuthContext";
import logoMorador from "@/assets/logo-morada-morador.png";

/* =========================================================
   MENU DO MORADOR
========================================================= */

const items = [
  {
    path: "/morador",
    label: "Início",
    icon: Home,
    end: true,
  },
  {
    path: "/morador/boletos",
    label: "Boletos",
    icon: Barcode,
  },
  {
    path: "/morador/visitantes",
    label: "Visitantes",
    icon: UsersRound,
  },
  {
    path: "/morador/entregas",
    label: "Entregas",
    icon: Package,
  },
  {
    path: "/morador/comunicados",
    label: "Comunicados",
    icon: Megaphone,
  },
  {
    path: "/morador/reservas",
    label: "Reservas",
    icon: CalendarDays,
  },
  {
    path: "/morador/seguranca",
    label: "Segurança",
    icon: ShieldCheck,
  },
  {
    path: "/morador/configuracoes",
    label: "Configurações",
    icon: Settings,
  },
];

/* =========================================================
   SIDEBAR DO MORADOR
========================================================= */

export default function Sidebar() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  /* =======================================================
     SAIR DA PLATAFORMA
  ======================================================= */

  function handleLogout() {
    logout();

    navigate("/login", {
      replace: true,
    });
  }

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <aside
      className="
        fixed
        left-5
        top-5
        bottom-5
        z-40
        hidden
        w-64
        flex-col
        overflow-hidden
        rounded-[28px]
        border
        border-[#E8E1D7]
        bg-[#FBF8F2]
        shadow-[0_10px_35px_rgba(66,65,48,0.08)]
        lg:flex
      "
    >
      {/* =====================================================
          LOGO
      ===================================================== */}

      <div
        className="
          relative
          flex
          shrink-0
          justify-center
          px-2
          pt-5
          pb-7
        "
      >
        <img
          src={logoMorador}
          alt="Morada Oficial - Morador"
          className="
            w-full
            max-w-[250px]
            object-contain
          "
        />
      </div>

      {/* =====================================================
          MENU PRINCIPAL
      ===================================================== */}

      <nav
        aria-label="Menu principal do Morador"
        className="
          relative
          flex-1
          space-y-2
          overflow-y-auto
          px-4
          pb-4
        "
      >
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                isActive
                  ? `
                    flex
                    min-h-[50px]
                    items-center
                    gap-4
                    rounded-xl
                    bg-[#71896F]
                    px-4
                    py-3
                    text-[14px]
                    font-semibold
                    text-white
                    shadow-[0_5px_14px_rgba(89,119,88,0.13)]
                    transition-colors
                    duration-200
                  `
                  : `
                    flex
                    min-h-[50px]
                    items-center
                    gap-4
                    rounded-xl
                    px-4
                    py-3
                    text-[14px]
                    font-medium
                    text-[#505B50]
                    transition-colors
                    duration-200
                    hover:bg-[#EEF0E8]
                    hover:text-[#526D53]
                  `
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`
                      h-[22px]
                      w-[22px]
                      shrink-0
                      ${
                        isActive
                          ? "text-white"
                          : "text-[#71846F]"
                      }
                    `}
                    strokeWidth={1.8}
                  />

                  <span>
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* =====================================================
          SAIR
      ===================================================== */}

      <div
        className="
          relative
          shrink-0
          border-t
          border-[#E8E1D7]
          px-4
          py-4
        "
      >
        <button
          type="button"
          onClick={handleLogout}
          className="
            flex
            min-h-[48px]
            w-full
            items-center
            gap-4
            rounded-xl
            px-4
            py-3
            text-left
            text-[14px]
            font-medium
            text-[#505B50]
            transition-colors
            duration-200
            hover:bg-[#F0EBE3]
            hover:text-[#A56A3B]
          "
        >
          <LogOut
            className="
              h-[20px]
              w-[20px]
              shrink-0
              text-[#788477]
            "
            strokeWidth={1.8}
          />

          <span>
            Sair
          </span>
        </button>
      </div>
    </aside>
  );
}

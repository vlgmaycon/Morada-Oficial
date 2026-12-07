
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Home,
  Building2,
  Headset,
  Settings,
  LogOut,
  UserRound,
  UsersRound,
} from "lucide-react";

import useAuth from "@/auth/AuthContext";
import logoApp from "@/assets/logo-morada-superadmin.png";

/* =========================================================
   MENU DO SUPER ADMIN
========================================================= */

const items = [
  {
    path: "/minha-area",
    label: "Início",
    icon: Home,
    end: true,
    notificationKey: "inicio",
  },
  {
    path: "/minha-area/condominios",
    label: "Condomínios",
    icon: Building2,
    notificationKey: "condominios",
  },
  {
    path: "/minha-area/admin",
    label: "Admin",
    icon: UserRound,
    notificationKey: "admin",
  },
  {
    path: "/minha-area/morador",
    label: "Morador",
    icon: UsersRound,
    notificationKey: "morador",
  },
  {
    path: "/minha-area/chamados",
    label: "Chamados",
    icon: Headset,
    notificationKey: "chamados",
  },
  {
    path: "/minha-area/configuracoes",
    label: "Configurações",
    icon: Settings,
    notificationKey: "configuracoes",
  },
];

/* =========================================================
   SIDEBAR DO SUPER ADMIN
========================================================= */

export default function MinhaAreaSidebar({
  notificationCounts = {},
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  /* =======================================================
     SAIR DA PLATAFORMA
  ======================================================= */

  async function handleLogout() {
    await logout();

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
        shadow-[0_10px_35px_rgba(66,65,48,0.10)]
        lg:flex
      "
    >
      {/* LOGO */}

      <div
        className="
          flex
          shrink-0
          items-center
          justify-center
          px-3
          pt-6
          pb-7
        "
      >
        <img
          src={logoApp}
          alt="Morada Oficial - Super Admin"
          className="
            block
            w-full
            max-w-[235px]
            object-contain
          "
        />
      </div>

      {/* MENU PRINCIPAL */}

      <nav
        aria-label="Menu principal do Super Admin"
        className="
          flex
          min-h-0
          flex-1
          flex-col
          gap-2.5
          overflow-y-auto
          px-3.5
          pb-5
        "
      >
        {items.map((item) => {
          const Icon = item.icon;

          const valor = Number(
            notificationCounts?.[item.notificationKey] || 0
          );

          const count = Number.isFinite(valor)
            ? Math.max(0, valor)
            : 0;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `
                  group
                  flex
                  min-h-[58px]
                  shrink-0
                  items-center
                  gap-3.5
                  rounded-[15px]
                  px-4
                  py-3
                  transition-all
                  duration-200
                  ${
                    isActive
                      ? `
                        bg-[#71896F]
                        text-white
                        shadow-[0_6px_16px_rgba(89,119,88,0.18)]
                      `
                      : `
                        bg-transparent
                        text-[#505B50]
                        hover:bg-[#EEF0E8]
                        hover:text-[#526D53]
                      `
                  }
                `
              }
            >
              {({ isActive }) => (
                <>
                  {/* ÍCONE ORIGINAL */}

                  <Icon
                    className={`
                      h-[26px]
                      w-[26px]
                      shrink-0
                      transition-colors
                      duration-200
                      ${
                        isActive
                          ? "text-white"
                          : "text-[#71846F] group-hover:text-[#526D53]"
                      }
                    `}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  {/* NOME DO MENU */}

                  <span
                    className="
                      min-w-0
                      flex-1
                      text-[14.5px]
                      font-semibold
                      tracking-[0.1px]
                    "
                  >
                    {item.label}
                  </span>

                  {/* CONTADOR DE NOTIFICAÇÕES */}

                  {count > 0 && (
                    <span
                      aria-label={`${count} notificações não lidas`}
                      title={`${count} notificações não lidas`}
                      className="
                        flex
                        h-[25px]
                        min-w-[25px]
                        shrink-0
                        items-center
                        justify-center
                        rounded-full
                        bg-[#E98536]
                        px-1.5
                        text-[12px]
                        font-bold
                        leading-none
                        text-white
                        shadow-[0_2px_6px_rgba(217,130,59,0.25)]
                      "
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* RODAPÉ / SAIR */}

      <div
        className="
          shrink-0
          border-t
          border-[#E8E1D7]
          px-3.5
          py-4
        "
      >
        <button
          type="button"
          onClick={handleLogout}
          className="
            group
            flex
            min-h-[56px]
            w-full
            items-center
            gap-3.5
            rounded-[15px]
            px-4
            py-3
            text-left
            text-[14.5px]
            font-semibold
            text-[#505B50]
            transition-all
            duration-200
            hover:bg-[#F0EBE3]
            hover:text-[#A56A3B]
          "
        >
          <LogOut
            className="
              h-[26px]
              w-[26px]
              shrink-0
              text-[#788477]
              transition-colors
              duration-200
              group-hover:text-[#A56A3B]
            "
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
}

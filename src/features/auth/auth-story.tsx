import { Heart, Bell, MapPin } from "lucide-react";
export function AuthStory() {
  return (
    <aside className="auth-story">
      <div>
        <h2>Tu cuenta</h2>
      </div>
      <div className="auth-story-art" aria-hidden="true">
        <svg viewBox="0 0 400 180" fill="none">
          <path
            d="M-20 160 90 60 180 135 270 20 430 150M-20 185 90 85 180 160 270 45 430 175"
            stroke="#537760"
            strokeWidth="1"
            opacity=".35"
          />
          <path
            d="M30 125H110Q140 125 140 95V65Q140 40 170 40H235Q265 40 265 70V100Q265 130 295 130H370"
            stroke="#9ebd7f"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M70 155V100Q70 78 95 78H190Q215 78 215 108V155"
            stroke="#719882"
            strokeWidth="3"
            strokeDasharray="5 7"
          />
          <circle
            cx="70"
            cy="125"
            r="9"
            fill="#123f34"
            stroke="#d8f280"
            strokeWidth="4"
          />
          <circle
            cx="192"
            cy="40"
            r="9"
            fill="#d8f280"
            stroke="#123f34"
            strokeWidth="4"
          />
          <circle
            cx="330"
            cy="130"
            r="9"
            fill="#123f34"
            stroke="#d8f280"
            strokeWidth="4"
          />
          <text
            x="30"
            y="155"
            fill="#d1dfc2"
            fontSize="13"
            fontFamily="Segoe UI, sans-serif"
          >
            San Pedro
          </text>
          <text
            x="155"
            y="19"
            fill="#d1dfc2"
            fontSize="13"
            fontFamily="Segoe UI, sans-serif"
          >
            Plaza de Armas
          </text>
          <text
            x="298"
            y="160"
            fill="#d1dfc2"
            fontSize="13"
            fontFamily="Segoe UI, sans-serif"
          >
            Wanchaq
          </text>
        </svg>
      </div>
      <div>
        <div className="auth-benefits">
          <span>
            <Heart size={16} />
            Líneas y paradas favoritas
          </span>
          <span>
            <Bell size={16} />
            Avisos del viaje
          </span>
          <span>
            <MapPin size={16} />
            Consulta de rutas
          </span>
        </div>
      </div>
    </aside>
  );
}

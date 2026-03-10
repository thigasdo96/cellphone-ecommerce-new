import { MapView } from "@/components/Map";
import { MapPin, Phone, Clock, Mail } from "lucide-react";

export default function Mapa() {
  return (
    <div className="min-h-screen py-8">
      <div className="container">
        {/* Header */}
        <div className="mb-8">
          <h1
            className="text-3xl md:text-4xl font-black mb-2"
            style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
          >
            NOSSA LOJA
          </h1>
          <div
            className="h-0.5 w-20 rounded mb-4"
            style={{ background: "var(--brand-green)", boxShadow: "0 0 8px rgba(0,255,0,0.5)" }}
          />
          <p style={{ color: "rgba(255,255,255,0.55)", fontSize: "0.9rem" }}>
            Venha nos visitar! Estamos prontos para atendê-lo.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Map */}
          <div className="lg:col-span-2">
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                border: "1px solid rgba(0,255,0,0.25)",
                boxShadow: "0 0 20px rgba(0,255,0,0.05)",
                height: 450,
              }}
            >
              <MapView
                onMapReady={(map) => {
                  // Center on São Paulo, Brazil
                  const storeLocation = { lat: -23.5505, lng: -46.6333 };
                  map.setCenter(storeLocation);
                  map.setZoom(15);

                  // Add marker
                  const marker = new google.maps.Marker({
                    position: storeLocation,
                    map,
                    title: "ALLCELL - Loja de Celulares",
                    icon: {
                      path: google.maps.SymbolPath.CIRCLE,
                      scale: 12,
                      fillColor: "#00ff00",
                      fillOpacity: 1,
                      strokeColor: "#000",
                      strokeWeight: 2,
                    },
                  });

                  // Info window
                  const infoWindow = new google.maps.InfoWindow({
                    content: `
                      <div style="background:#1a0033;color:#fff;padding:12px;border-radius:8px;border:1px solid rgba(0,255,0,0.3);font-family:Inter,sans-serif;min-width:180px">
                        <p style="font-weight:700;color:#00ff00;margin:0 0 4px">ALLCELL</p>
                        <p style="font-size:12px;color:rgba(255,255,255,0.7);margin:0">Av. Paulista, 1000 - São Paulo</p>
                        <p style="font-size:12px;color:rgba(255,255,255,0.5);margin:4px 0 0">(11) 9999-9999</p>
                      </div>
                    `,
                  });

                  marker.addListener("click", () => {
                    infoWindow.open(map, marker);
                  });

                  // Open info window by default
                  infoWindow.open(map, marker);
                }}
              />
            </div>
          </div>

          {/* Store Info */}
          <div className="space-y-4">
            {[
              {
                icon: <MapPin size={20} />,
                title: "Endereço",
                content: "Av. Paulista, 1000\nBela Vista, São Paulo - SP\nCEP: 01310-100",
              },
              {
                icon: <Phone size={20} />,
                title: "Telefone",
                content: "(11) 9999-9999\n(11) 3333-3333",
              },
              {
                icon: <Mail size={20} />,
                title: "E-mail",
                content: "contato@allcell.com.br\nsuporte@allcell.com.br",
              },
              {
                icon: <Clock size={20} />,
                title: "Horário de Funcionamento",
                content:
                  "Segunda a Sexta: 9h às 18h\nSábado: 9h às 14h\nDomingo: Fechado",
              },
            ].map((info, i) => (
              <div
                key={i}
                className="p-5 rounded-2xl"
                style={{
                  background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
                  border: "1px solid rgba(0,255,0,0.15)",
                }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="flex items-center justify-center w-9 h-9 rounded-xl"
                    style={{
                      background: "rgba(0,255,0,0.1)",
                      border: "1px solid rgba(0,255,0,0.3)",
                      color: "var(--brand-green)",
                    }}
                  >
                    {info.icon}
                  </div>
                  <h3 className="font-bold text-sm text-white">{info.title}</h3>
                </div>
                <p
                  className="text-sm leading-relaxed whitespace-pre-line"
                  style={{ color: "rgba(255,255,255,0.6)" }}
                >
                  {info.content}
                </p>
              </div>
            ))}

            {/* Directions Button */}
            <a
              href="https://maps.google.com/?q=Av.+Paulista,+1000,+São+Paulo"
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center py-3 rounded-xl font-bold text-sm btn-neon"
            >
              Abrir no Google Maps →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

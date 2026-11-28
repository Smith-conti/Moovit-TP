"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isReferenceId, LocalFavoriteButton } from "./local-favorites";
type Props = { kind: "line" | "stop"; targetId: string; saved?: boolean };
export function FavoriteButton(props: Props) {
  return isReferenceId(props.targetId) ? <LocalFavoriteButton targetId={props.targetId} /> : <RemoteFavoriteButton {...props} />;
}
function RemoteFavoriteButton({
  kind,
  targetId,
  saved = false,
}: {
  kind: "line" | "stop";
  targetId: string;
  saved?: boolean;
}) {
  const [active, setActive] = useState(saved),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const router = useRouter();
  return (
    <div className="mt-4">
      <Button
        variant="outline"
        aria-pressed={active}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const response = await fetch("/api/favorites", {
              method: active ? "DELETE" : "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ kind, targetId }),
            });
            if (response.status === 401) {
              router.push("/login");
              return;
            }
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            setActive(!active);
            router.refresh();
          } catch (error) {
            setError(
              error instanceof Error ? error.message : "No se pudo guardar.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <Heart
          size={16}
          className="mr-2"
          fill={active ? "currentColor" : "none"}
        />
        {busy ? "Guardando…" : active ? "Quitar favorito" : "Guardar favorito"}
      </Button>
      {error && (
        <p role="alert" className="error text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

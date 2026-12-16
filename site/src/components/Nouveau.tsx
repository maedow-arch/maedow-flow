/**
 * Le marqueur d'une nouveauté : le mot en petites capitales, cerné de vert.
 * Il reprend la couleur des liens et de l'entrée active (`fd-primary`), sur la
 * surface où il se pose : aucune couleur de texte nouvelle à mesurer.
 */
export function Nouveau({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-[3px] border border-fd-primary/50 px-1.5 py-px font-sans text-[10px] leading-4 font-semibold tracking-wide whitespace-nowrap text-fd-primary uppercase ${className}`}
    >
      Nouveau
    </span>
  );
}

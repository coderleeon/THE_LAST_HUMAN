export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-pop bg-gold px-6 py-3 text-sm"
    >
      Print / save certificate
    </button>
  );
}

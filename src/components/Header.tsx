export default function Header() {
  return (
    <header className="mb-8 flex flex-col items-center justify-between gap-4 border-b border-[var(--ru-color-border)] pb-5 sm:flex-row">
      <div className="text-center sm:text-left">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ru-color-text)] sm:text-[28px]">
          TWOSEVENCALL
        </h1>
      </div>
    </header>
  );
}

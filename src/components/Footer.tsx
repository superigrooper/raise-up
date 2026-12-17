export default function Footer() {
  return (
    <footer
      data-testid="app-footer"
      className="mt-12 select-none text-center text-xs font-medium tracking-wide text-[var(--ru-color-text-subtle)]"
    >
      <span>TWOSEVENCALL</span>
      <span className="mx-2" aria-hidden="true">
        ·
      </span>
      <span>v {process.env.NEXT_PUBLIC_APP_VERSION}</span>
    </footer>
  );
}

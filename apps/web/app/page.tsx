import Timer from "../components/Timer";

export default function HomePage() {
  return (
    <main className="page">
      <header className="topbar">
        <h1>
          Cube<span>Timer</span>
        </h1>
        <p>2x2&ndash;7x7 speedcubing timer</p>
      </header>

      <Timer />

      <footer className="footer">
        Monitored by HealOps &middot; MVP foundation
      </footer>
    </main>
  );
}

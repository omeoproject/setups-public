export default function App() {
  const v = window.app?.versions ?? {};
  return (
    <main className="card">
      <div className="eyebrow">Desktop app</div>
      <h1>{{title}}</h1>
      <p>Hello. Edit <code>src/renderer/src/App.jsx</code> to start.</p>
      <p className="muted">Electron {v.electron} · Chrome {v.chrome} · Node {v.node}</p>
    </main>
  );
}

export default function LoadingScreen({ label = 'Loading dashboard…' }) {
  return (
    <div className="loading-screen">
      <div className="brand-mark small"><span>B</span></div>
      <div className="spinner" />
      <p>{label}</p>
    </div>
  );
}

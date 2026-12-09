import "./StatCard.css";

function StatCard({ icon: Icon, label, value, detail, tone = "green" }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <span className="stat-icon"><Icon size={20} /></span>
      <div className="stat-copy">
        <strong>{value}</strong>
        <span>{label}</span>
        {detail && <small>{detail}</small>}
      </div>
    </article>
  );
}

export default StatCard;

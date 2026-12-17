export default function LinksLoading() {
  return (
    <>
      <div className="page-head">
        <div className="page-title" style={{ gap: 10 }}>
          <div className="skel" style={{ width: 120, height: 28 }} />
          <div className="skel" style={{ width: 220, height: 14 }} />
        </div>
      </div>
      <div className="card new-link">
        <div className="new-link-row">
          <div className="skel" style={{ flex: "3 1 260px", height: 38 }} />
          <div className="skel" style={{ flex: "2 1 180px", height: 38 }} />
          <div className="skel" style={{ flex: "1 1 150px", height: 38 }} />
          <div className="skel" style={{ width: 110, height: 38 }} />
        </div>
      </div>
      <section className="panel" style={{ marginTop: "var(--sp-4)" }}>
        <div className="panel-head">
          <div className="skel" style={{ width: 160, height: 26, borderRadius: 999 }} />
          <div className="skel" style={{ width: 70, height: 12 }} />
        </div>
        <div className="panel-body" style={{ display: "grid", gap: 14 }}>
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="skel" style={{ width: "100%", height: 40 }} />
          ))}
        </div>
      </section>
    </>
  );
}

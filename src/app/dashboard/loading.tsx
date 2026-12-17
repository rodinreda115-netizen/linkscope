export default function DashboardLoading() {
  return (
    <>
      <div className="page-head">
        <div className="page-title" style={{ gap: 10 }}>
          <div className="skel" style={{ width: 220, height: 28 }} />
          <div className="skel" style={{ width: 300, height: 14 }} />
        </div>
      </div>
      <div className="stat-grid">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="stat-card" style={{ gap: 8 }}>
            <div className="skel" style={{ width: 80, height: 11 }} />
            <div className="skel" style={{ width: 60, height: 30 }} />
            <div className="skel" style={{ width: 120, height: 11 }} />
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <div className="panel">
          <div className="panel-head">
            <div className="skel" style={{ width: 90, height: 16 }} />
          </div>
          <div className="panel-body">
            <div className="skel" style={{ width: "100%", height: 150 }} />
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <div className="skel" style={{ width: 110, height: 16 }} />
          </div>
          <div className="panel-body" style={{ display: "grid", gap: 12 }}>
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="skel" style={{ width: "100%", height: 34 }} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

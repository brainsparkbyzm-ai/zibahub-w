export default function Loading() {
  return (
    <div className="shell page zh-loading-page" aria-label="Loading page">
      <div className="zh-card" aria-hidden="true">
        <div className="zh-skeleton" style={{ width: "34%", height: 12 }} />
        <div className="zh-skeleton" style={{ width: "68%", height: 34, marginTop: 18 }} />
        <div className="zh-skeleton" style={{ width: "92%", marginTop: 14 }} />
        <div className="zh-skeleton" style={{ width: "78%", marginTop: 8 }} />
        <div className="zh-preview-grid" style={{ marginTop: 28 }}>
          {[0, 1, 2].map((item) => <div className="zh-card" key={item}><div className="zh-skeleton" style={{ height: 18, width: "70%" }} /><div className="zh-skeleton" style={{ height: 12, marginTop: 16 }} /><div className="zh-skeleton" style={{ height: 12, width: "82%", marginTop: 8 }} /></div>)}
        </div>
      </div>
    </div>
  );
}

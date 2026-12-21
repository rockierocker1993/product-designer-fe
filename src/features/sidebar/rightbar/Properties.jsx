import DefaultProperties from "./DefaultProperties";

export default function Properties({ children }) {
  return (
    <div className="rightbar-container-content">
      <div className="section-body">
        <DefaultProperties />
        {children && <div className="rightbar-section rightbar-specific-properties">{children}</div>}
      </div>
    </div>
  );
}

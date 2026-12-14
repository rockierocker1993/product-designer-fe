import DefaultProperties from "./DefaultProperties";

export default function Properties({ children }) {
  return (
    <div className="rightbar-container-content">
      <div className="section-body">
        <DefaultProperties />
        <div className="horizontal-line mt-2" />
        {children}
      </div>
    </div>
  );
}
